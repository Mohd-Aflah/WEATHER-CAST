/**
 * Lightweight astronomy helpers (no dependencies).
 *
 * Sun & Moon formulas follow the well-known low-precision algorithms from
 * "Astronomy Answers" (as popularised by SunCalc). Planet positions use JPL's
 * approximate Keplerian elements (valid 1800–2050), accurate to well under a
 * degree — plenty for "is it up tonight and where should I look".
 */

const PI = Math.PI;
const rad = PI / 180;
const DAY_MS = 86_400_000;
const J1970 = 2440588;
const J2000 = 2451545;
const OBLIQUITY = rad * 23.4397;

const toJulian = (ms: number) => ms / DAY_MS - 0.5 + J1970;
const fromJulian = (j: number) => (j + 0.5 - J1970) * DAY_MS;
const toDays = (ms: number) => toJulian(ms) - J2000;

const rightAscension = (l: number, b: number) =>
  Math.atan2(Math.sin(l) * Math.cos(OBLIQUITY) - Math.tan(b) * Math.sin(OBLIQUITY), Math.cos(l));
const declination = (l: number, b: number) =>
  Math.asin(Math.sin(b) * Math.cos(OBLIQUITY) + Math.cos(b) * Math.sin(OBLIQUITY) * Math.sin(l));
const azimuth = (H: number, phi: number, dec: number) =>
  Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
const altitude = (H: number, phi: number, dec: number) =>
  Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
const siderealTime = (d: number, lw: number) => rad * (280.16 + 360.9856235 * d) - lw;

// ───────────────────────── Sun ─────────────────────────

const solarMeanAnomaly = (d: number) => rad * (357.5291 + 0.98560028 * d);
function eclipticLongitude(M: number) {
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  return M + C + rad * 102.9372 + PI;
}
function sunCoords(d: number) {
  const L = eclipticLongitude(solarMeanAnomaly(d));
  return { dec: declination(L, 0), ra: rightAscension(L, 0) };
}

/** Sun altitude above the horizon in degrees. */
export function sunAltitude(ms: number, lat: number, lon: number) {
  const lw = rad * -lon;
  const d = toDays(ms);
  const c = sunCoords(d);
  return altitude(siderealTime(d, lw) - c.ra, rad * lat, c.dec) / rad;
}

const J0 = 0.0009;
const julianCycle = (d: number, lw: number) => Math.round(d - J0 - lw / (2 * PI));
const approxTransit = (Ht: number, lw: number, n: number) => J0 + (Ht + lw) / (2 * PI) + n;
const solarTransitJ = (ds: number, M: number, L: number) =>
  J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
const hourAngle = (h: number, phi: number, dec: number) =>
  Math.acos((Math.sin(h) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));

export interface SunEvents {
  /** Civil dawn (sun at −6°) — morning blue hour. */
  dawn: number | null;
  /** Sun at +6° in the morning — end of morning golden hour. */
  goldenEnd: number | null;
  /** Sun at +6° in the evening — start of evening golden hour. */
  goldenStart: number | null;
  /** Civil dusk (sun at −6°) — evening blue hour. */
  dusk: number | null;
  /** Solar noon. */
  noon: number;
}

/** Twilight / golden-hour times (unix seconds) for the solar day nearest to `ms`. */
export function getSunEvents(ms: number, lat: number, lon: number): SunEvents {
  const lw = rad * -lon;
  const phi = rad * lat;
  const d = toDays(ms);
  const n = julianCycle(d, lw);
  const ds = approxTransit(0, lw, n);
  const M = solarMeanAnomaly(ds);
  const L = eclipticLongitude(M);
  const dec = declination(L, 0);
  const Jnoon = solarTransitJ(ds, M, L);

  const pair = (deg: number): [number | null, number | null] => {
    const w = hourAngle(deg * rad, phi, dec);
    if (Number.isNaN(w)) return [null, null]; // never reaches this altitude (polar day/night)
    const Jset = solarTransitJ(approxTransit(w, lw, n), M, L);
    const Jrise = Jnoon - (Jset - Jnoon);
    return [fromJulian(Jrise) / 1000, fromJulian(Jset) / 1000];
  };

  const [dawn, dusk] = pair(-6);
  const [goldenEnd, goldenStart] = pair(6);
  return { dawn, goldenEnd, goldenStart, dusk, noon: fromJulian(Jnoon) / 1000 };
}

/**
 * OpenWeatherMap reports sunrise/sunset as 0 where the sun doesn't cross the horizon that day.
 * Returns which kind of day it is, or null on a normal day.
 */
export function polarState(sunrise: number, sunset: number, ms: number, lat: number, lon: number): 'day' | 'night' | null {
  if (sunrise > 0 && sunset > sunrise) return null;
  return sunAltitude(getSunEvents(ms, lat, lon).noon * 1000, lat, lon) > 0 ? 'day' : 'night';
}

/**
 * Rough clear-sky UV index estimate from solar elevation, attenuated by cloud cover.
 * OpenWeatherMap's free tier has no UV data, so this is labelled as an estimate in the UI.
 */
export function estimateUVIndex(ms: number, lat: number, lon: number, cloudPct: number) {
  const alt = sunAltitude(ms, lat, lon);
  if (alt <= 0) return 0;
  const clear = 12.5 * Math.pow(Math.sin(alt * rad), 2.42);
  const cloudFactor = 1 - 0.75 * Math.pow(cloudPct / 100, 3.4);
  return Math.max(0, Math.round(clear * cloudFactor));
}

// ───────────────────────── Moon ─────────────────────────

function moonCoords(d: number) {
  const L = rad * (218.316 + 13.176396 * d);
  const M = rad * (134.963 + 13.064993 * d);
  const F = rad * (93.272 + 13.22935 * d);
  const l = L + rad * 6.289 * Math.sin(M);
  const b = rad * 5.128 * Math.sin(F);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist: 385001 - 20905 * Math.cos(M) };
}

function moonAltitude(ms: number, lat: number, lon: number) {
  const lw = rad * -lon;
  const d = toDays(ms);
  const c = moonCoords(d);
  let h = altitude(siderealTime(d, lw) - c.ra, rad * lat, c.dec);
  if (h > 0) h += 0.0002967 / Math.tan(h + 0.00312536 / (h + 0.08901179)); // refraction
  return h;
}

const PHASE_NAMES = [
  'New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
  'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent',
];

export interface MoonInfo {
  /** 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter. */
  phase: number;
  /** Illuminated fraction, 0–100. */
  illumination: number;
  name: string;
}

export function getMoonInfo(ms: number): MoonInfo {
  const d = toDays(ms);
  const s = sunCoords(d);
  const m = moonCoords(d);
  const sdist = 149598000;
  const phi = Math.acos(
    Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra),
  );
  const inc = Math.atan2(sdist * Math.sin(phi), m.dist - sdist * Math.cos(phi));
  const angle = Math.atan2(
    Math.cos(s.dec) * Math.sin(s.ra - m.ra),
    Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra),
  );
  const phase = 0.5 + (0.5 * inc * (angle < 0 ? -1 : 1)) / PI;
  return {
    phase,
    illumination: Math.round(((1 + Math.cos(inc)) / 2) * 100),
    name: PHASE_NAMES[Math.round(phase * 8) % 8],
  };
}

/**
 * Moonrise / moonset (unix seconds) during the 24h starting at `startMs`.
 * Either may be null — the Moon doesn't rise or set every calendar day.
 */
export function getMoonTimes(startMs: number, lat: number, lon: number) {
  const hc = 0.133 * rad;
  const at = (h: number) => moonAltitude(startMs + h * 3_600_000, lat, lon) - hc;
  let h0 = at(0);
  let rise: number | null = null;
  let set: number | null = null;

  for (let i = 1; i <= 24; i += 2) {
    const h1 = at(i);
    const h2 = at(i + 1);
    const a = (h0 + h2) / 2 - h1;
    const b = (h2 - h0) / 2;
    const xe = -b / (2 * a);
    const ye = (a * xe + b) * xe + h1;
    const disc = b * b - 4 * a * h1;
    let roots = 0;
    let x1 = 0;
    let x2 = 0;

    if (disc >= 0) {
      const dx = Math.sqrt(disc) / (Math.abs(a) * 2);
      x1 = xe - dx;
      x2 = xe + dx;
      if (Math.abs(x1) <= 1) roots++;
      if (Math.abs(x2) <= 1) roots++;
      if (x1 < -1) x1 = x2;
    }

    if (roots === 1) {
      if (h0 < 0) rise ??= i + x1;
      else set ??= i + x1;
    } else if (roots === 2) {
      rise ??= i + (ye < 0 ? x2 : x1);
      set ??= i + (ye < 0 ? x1 : x2);
    }

    if (rise !== null && set !== null) break;
    h0 = h2;
  }

  const toTs = (h: number | null) => (h === null ? null : (startMs + h * 3_600_000) / 1000);
  return { rise: toTs(rise), set: toTs(set) };
}

// ───────────────────────── Planets ─────────────────────────

type Elements = [number, number][]; // [value at J2000, rate per century] for a, e, I, L, ϖ, Ω

const ELEMENTS: Record<string, Elements> = {
  Earth: [[1.00000261, 0.00000562], [0.01671123, -0.00004392], [-0.00001531, -0.01294668], [100.46457166, 35999.37244981], [102.93768193, 0.32327364], [0, 0]],
  Mercury: [[0.38709927, 0.00000037], [0.20563593, 0.00001906], [7.00497902, -0.00594749], [252.2503235, 149472.67411175], [77.45779628, 0.16047689], [48.33076593, -0.12534081]],
  Venus: [[0.72333566, 0.0000039], [0.00677672, -0.00004107], [3.39467605, -0.0007889], [181.9790995, 58517.81538729], [131.60246718, 0.00268329], [76.67984255, -0.27769418]],
  Mars: [[1.52371034, 0.00001847], [0.0933941, 0.00007882], [1.84969142, -0.00813131], [-4.55343205, 19140.30268499], [-23.94362959, 0.44441088], [49.55953891, -0.29257343]],
  Jupiter: [[5.202887, -0.00011607], [0.04838624, -0.00013253], [1.30439695, -0.00183714], [34.39644051, 3034.74612775], [14.72847983, 0.21252668], [100.47390909, 0.20469106]],
  Saturn: [[9.53667594, -0.0012506], [0.05386179, -0.00050991], [2.48599187, 0.00193609], [49.95424423, 1222.49362201], [92.59887831, -0.41897216], [113.66242448, -0.28867794]],
};

function heliocentric(name: string, T: number): [number, number, number] {
  const [a, e, I, L, wBar, node] = ELEMENTS[name].map(([v, r]) => v + r * T);
  const w = (wBar - node) * rad;
  const O = node * rad;
  const inc = I * rad;
  let M = ((L - wBar) % 360) * rad;
  if (M > PI) M -= 2 * PI;
  if (M < -PI) M += 2 * PI;

  let E = M + e * Math.sin(M);
  for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));

  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(inc), sI = Math.sin(inc);
  return [
    (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    sw * sI * xp + cw * sI * yp,
  ];
}

function planetHorizontal(name: string, ms: number, lat: number, lon: number) {
  const d = toDays(ms);
  const T = d / 36525;
  const earth = heliocentric('Earth', T);
  const p = heliocentric(name, T);
  const [x, y, z] = [p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]];

  // Elongation: angle between the planet and the Sun as seen from Earth
  const dot = -(x * earth[0] + y * earth[1] + z * earth[2]);
  const elongation = Math.acos(dot / (Math.hypot(x, y, z) * Math.hypot(...earth))) / rad;

  const eps = rad * 23.43928;
  const ye = y * Math.cos(eps) - z * Math.sin(eps);
  const ze = y * Math.sin(eps) + z * Math.cos(eps);
  const ra = Math.atan2(ye, x);
  const dec = Math.atan2(ze, Math.hypot(x, ye));
  const H = siderealTime(d, rad * -lon) - ra;
  const phi = rad * lat;
  return {
    altitude: altitude(H, phi, dec) / rad,
    // suncalc-style azimuth is measured from south; convert to compass bearing
    bearing: ((azimuth(H, phi, dec) / rad + 180) % 360 + 360) % 360,
    elongation,
  };
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const compass = (deg: number) => COMPASS[Math.round(deg / 45) % 8];

export interface PlanetVisibility {
  name: string;
  visible: boolean;
  /** Unix seconds of best viewing (highest altitude in darkness). */
  bestTime: number | null;
  altitude: number;
  direction: string;
  note: string;
}

export const PLANET_NAMES = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] as const;

/**
 * Checks each naked-eye planet across tonight's dark hours (sun below −6°)
 * and reports whether, when and where it clears 10° above the horizon.
 */
export function getPlanetVisibility(ms: number, lat: number, lon: number): PlanetVisibility[] {
  const STEP = 20 * 60_000;
  // Find the start of darkness: now if already dark, otherwise the next time the sun drops below −6°
  let start = ms;
  for (let i = 0; i < 72 && sunAltitude(start, lat, lon) > -6; i++) start += STEP;
  const samples: number[] = [];
  for (let t = start; t < start + 14 * 3_600_000 && sunAltitude(t, lat, lon) <= -6; t += STEP) {
    samples.push(t);
  }

  return PLANET_NAMES.map(name => {
    let best = { altitude: -90, bearing: 0, t: 0, elongation: 0 };
    for (const t of samples) {
      const pos = planetHorizontal(name, t, lat, lon);
      if (pos.altitude > best.altitude) best = { ...pos, t };
    }
    if (!samples.length) {
      const pos = planetHorizontal(name, ms, lat, lon);
      return { name, visible: false, bestTime: null, altitude: pos.altitude, direction: compass(pos.bearing), note: 'No dark sky tonight' };
    }

    const minElongation = name === 'Mercury' || name === 'Venus' ? 10 : 15;
    const visible = best.altitude >= 10 && best.elongation >= minElongation;
    const note = best.elongation < minElongation
      ? 'Too close to the Sun'
      : best.altitude < 0
        ? 'Below horizon tonight'
        : best.altitude < 10
          ? `Only ${Math.round(best.altitude)}° up — hard to see`
        : `${Math.round(best.altitude)}° high in the ${compass(best.bearing)}`;
    return { name, visible, bestTime: best.t / 1000, altitude: best.altitude, direction: compass(best.bearing), note };
  });
}
