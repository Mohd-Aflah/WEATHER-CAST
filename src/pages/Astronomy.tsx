import { useMemo } from 'react';
import { useNow } from '@/hooks/use-now';
import { useWeatherStore } from '@/lib/store';
import { GlassCard } from '@/components/GlassCard';
import { NoWeatherData, PageTitle, Reveal, SectionTitle } from '@/components/PageState';
import { formatCityTime } from '@/lib/weather-api';
import { estimateUVIndex, getMoonInfo, getMoonTimes, getPlanetVisibility, getSunEvents, polarState } from '@/lib/astro';

const STARS = [
  ['top-10 left-[10%]', '3s', '0s'], ['top-20 left-[30%]', '4s', '1s'], ['top-[15%] left-[60%]', '5s', '2s'],
  ['top-[30%] left-[80%]', '3.5s', '0.5s'], ['top-[60%] left-[40%]', '4.5s', '1.5s'],
  ['top-[40%] left-[90%]', '2.5s', '2.5s'], ['top-[70%] left-[15%]', '6s', '0.2s'],
];

function StarryBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-0 dark:opacity-40">
      {STARS.map(([pos, dur, delay]) => (
        <div
          key={pos}
          className={`absolute ${pos} w-1 h-1 bg-white rounded-full shadow-[0_0_8px_#fff] animate-pulse`}
          style={{ animationDuration: dur, animationDelay: delay }}
        />
      ))}
    </div>
  );
}

function SunArc({ sunrise, sunset, tz, now }: { sunrise: number; sunset: number; tz: number; now: number }) {
  const raw = (now / 1000 - sunrise) / (sunset - sunrise);
  const pct = Math.min(1, Math.max(0, raw));
  // The track is the upper half of an ellipse centred at (200,115) with radii 160×100.
  const angle = pct * Math.PI;
  const sunX = 200 - 160 * Math.cos(angle);
  const sunY = 115 - 100 * Math.sin(angle);
  const isDay = raw >= 0 && raw <= 1;

  return (
    <svg viewBox="0 0 400 135" className="w-full h-auto max-h-60" role="img" aria-label="Sun position today">
      <defs>
        <linearGradient id="arcGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
      <path d="M 40 115 A 160 100 0 0 1 360 115" fill="none" className="stroke-foreground/10" strokeWidth="2" />
      <path
        d="M 40 115 A 160 100 0 0 1 360 115"
        fill="none"
        stroke="url(#arcGrad)"
        strokeWidth="2.5"
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={1 - pct}
        strokeLinecap="round"
      />
      <line x1="30" y1="115" x2="370" y2="115" className="stroke-foreground/10" strokeWidth="1" />
      {isDay && (
        <>
          <circle cx={sunX} cy={sunY} r="14" fill="#fbbf24" opacity="0.15" />
          <circle cx={sunX} cy={sunY} r="8" fill="#fbbf24">
            <animate attributeName="r" values="8;10;8" dur="3s" repeatCount="indefinite" />
          </circle>
        </>
      )}
      <text x="40" y="130" className="fill-foreground/50" fontSize="10" textAnchor="middle">{formatCityTime(sunrise, tz)}</text>
      <text x="360" y="130" className="fill-foreground/50" fontSize="10" textAnchor="middle">{formatCityTime(sunset, tz)}</text>
      <text x="200" y="95" fill="rgba(139,92,246,0.9)" fontSize="11" textAnchor="middle" fontWeight="600">
        {raw < 0 ? 'Before sunrise' : raw > 1 ? 'After sunset' : `${Math.round(pct * 100)}% of daylight elapsed`}
      </text>
    </svg>
  );
}

/**
 * Draws the lit part of the Moon: the limb semicircle on the lit side plus the
 * terminator, an ellipse whose half-width is r·|cos(2π·phase)|.
 */
function MoonGraphic({ phase }: { phase: number }) {
  const r = 40;
  const rx = r * Math.abs(Math.cos(2 * Math.PI * phase));
  const waxing = phase < 0.5;
  const crescent = phase < 0.25 || phase > 0.75;
  const limbSweep = waxing ? 1 : 0;
  const termSweep = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  const d = `M 50 10 A ${r} ${r} 0 0 ${limbSweep} 50 90 A ${rx} ${r} 0 0 ${termSweep} 50 10 Z`;

  return (
    <svg viewBox="0 0 100 100" className="w-24 h-24" role="img" aria-label="Current moon phase">
      <defs>
        <radialGradient id="moonGrad" cx="50%" cy="50%">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#94a3b8" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(148,163,184,0.25)" strokeWidth="4" style={{ filter: 'blur(3px)' }} />
      <circle cx="50" cy="50" r={r} fill="#334155" fillOpacity="0.5" stroke="rgba(148,163,184,0.3)" strokeWidth="1" />
      <path d={d} fill="url(#moonGrad)" />
    </svg>
  );
}

const PLANET_COLORS: Record<string, string> = {
  Mercury: '#94a3b8', Venus: '#fde68a', Mars: '#f87171', Jupiter: '#fed7aa', Saturn: '#d4a574',
};

function uvLabel(uv: number) {
  if (uv <= 2) return { label: 'Low', color: '#22c55e', tip: 'No protection needed' };
  if (uv <= 5) return { label: 'Moderate', color: '#eab308', tip: 'Sunscreen if outside long' };
  if (uv <= 7) return { label: 'High', color: '#f97316', tip: 'Sunscreen, hat & shade' };
  if (uv <= 10) return { label: 'Very High', color: '#ef4444', tip: 'Avoid midday sun' };
  return { label: 'Extreme', color: '#a855f7', tip: 'Stay indoors at midday' };
}

export default function Astronomy() {
  const w = useWeatherStore((s) => s.currentWeather);
  const cityName = useWeatherStore((s) => s.currentCity);
  const now = useNow(60_000);

  const astro = useMemo(() => {
    if (!w) return null;
    const { lat, lon } = w.coord;
    const tz = w.timezone;
    // Midnight at the start of today in the city's local time
    const localMidnight = (Math.floor((now / 1000 + tz) / 86400) * 86400 - tz) * 1000;
    return {
      sun: getSunEvents(w.sys.sunrise ? w.sys.sunrise * 1000 + 6 * 3_600_000 : now, lat, lon),
      moon: getMoonInfo(now),
      moonTimes: getMoonTimes(localMidnight, lat, lon),
      planets: getPlanetVisibility(now, lat, lon),
      uvNow: estimateUVIndex(now, lat, lon, w.clouds.all),
    };
  }, [w, now]);

  if (!w || !astro) return <NoWeatherData />;

  const tz = w.timezone;
  const fmt = (ts: number | null) => (ts === null ? '—' : formatCityTime(ts, tz));
  const { sun, moon, moonTimes, planets, uvNow } = astro;
  const uv = uvLabel(uvNow);
  const polar = polarState(w.sys.sunrise, w.sys.sunset, now, w.coord.lat, w.coord.lon);
  const daylightMin = Math.round((w.sys.sunset - w.sys.sunrise) / 60);

  const events = [
    { label: 'Civil Dawn', time: fmt(sun.dawn), color: '#60a5fa', desc: 'Morning blue hour' },
    { label: 'Sunrise', time: fmt(w.sys.sunrise || null), color: '#fb923c', desc: 'Sun crosses the horizon' },
    { label: 'Golden Hour Ends', time: fmt(sun.goldenEnd), color: '#fbbf24', desc: 'Warm, directional light' },
    { label: 'Solar Noon', time: fmt(sun.noon), color: '#facc15', desc: 'Sun at its highest' },
    { label: 'Golden Hour Begins', time: fmt(sun.goldenStart), color: '#f97316', desc: 'Ideal for photography' },
    { label: 'Sunset', time: fmt(w.sys.sunset || null), color: '#ef4444', desc: 'Sun sets below horizon' },
    { label: 'Civil Dusk', time: fmt(sun.dusk), color: '#818cf8', desc: 'Evening blue hour' },
  ];

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <PageTitle title="Astronomy" subtitle={cityName ?? w.name} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Reveal delay={0.1} className="md:col-span-2">
          <GlassCard className="p-6">
            <StarryBackground />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <SectionTitle className="">Sun Path Today</SectionTitle>
                <span className="text-xs text-foreground/60">
                  {polar ? (polar === 'day' ? '24h of daylight' : 'No daylight today') : `${Math.floor(daylightMin / 60)}h ${daylightMin % 60}m of daylight`}
                </span>
              </div>
              {polar ? (
                <p className="py-10 text-center text-foreground/70">
                  {polar === 'day' ? "Midnight sun — the sun doesn't set here today." : "Polar night — the sun doesn't rise here today."}
                </p>
              ) : (
                <SunArc sunrise={w.sys.sunrise} sunset={w.sys.sunset} tz={tz} now={now} />
              )}
            </div>
          </GlassCard>
        </Reveal>

        <Reveal delay={0.15}>
          <GlassCard className="p-5">
            <SectionTitle>Sun Events</SectionTitle>
            <div className="space-y-1">
              {events.map((item) => (
                <div key={item.label} className="flex items-center gap-3 py-2 border-b border-foreground/[0.06] last:border-0">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: item.color, boxShadow: `0 0 8px ${item.color}` }} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-foreground/60">{item.desc}</p>
                  </div>
                  <span className="text-sm font-mono font-semibold" style={{ color: item.color }}>{item.time}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </Reveal>

        <div className="space-y-5">
          <Reveal delay={0.2}>
            <GlassCard className="p-5">
              <StarryBackground />
              <div className="relative z-10">
                <SectionTitle className="mb-5">Moon Phase</SectionTitle>
                <div className="flex flex-col items-center">
                  <MoonGraphic phase={moon.phase} />
                  <p className="text-foreground font-semibold mt-3">{moon.name}</p>
                  <p className="text-sm text-foreground/60">{moon.illumination}% illuminated</p>
                </div>
                <div className="mt-5 space-y-1">
                  {[
                    { label: 'Moonrise', value: fmt(moonTimes.rise) },
                    { label: 'Moonset', value: fmt(moonTimes.set) },
                    { label: 'Days to next full moon', value: String(Math.round((((0.5 - moon.phase) + 1) % 1) * 29.53)) },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between text-sm py-1.5 border-b border-foreground/[0.06] last:border-0">
                      <span className="text-foreground/60">{item.label}</span>
                      <span className="font-medium text-foreground">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </Reveal>

          <Reveal delay={0.22}>
            <GlassCard className="p-5 flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold shrink-0"
                style={{ background: `${uv.color}20`, color: uv.color }}
              >
                {uvNow}
              </div>
              <div>
                <SectionTitle className="mb-1">UV Index (est.)</SectionTitle>
                <p className="text-sm font-semibold" style={{ color: uv.color }}>{uv.label}</p>
                <p className="text-xs text-foreground/60">{uv.tip} · from sun angle & cloud cover</p>
              </div>
            </GlassCard>
          </Reveal>
        </div>

        <Reveal delay={0.25} className="md:col-span-2">
          <GlassCard className="p-5">
            <SectionTitle className="mb-1">Planets Tonight</SectionTitle>
            <p className="text-xs text-foreground/60 mb-4">Calculated for this location during darkness (sun more than 6° below the horizon).</p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {planets.map((planet) => {
                const color = PLANET_COLORS[planet.name];
                return (
                  <div
                    key={planet.name}
                    className="p-3 rounded-xl border text-center"
                    style={{
                      background: planet.visible ? `${color}14` : 'transparent',
                      borderColor: planet.visible ? `${color}50` : 'hsl(var(--border))',
                    }}
                  >
                    <div
                      className="w-3 h-3 rounded-full mx-auto mb-2"
                      style={{ background: color, boxShadow: planet.visible ? `0 0 10px ${color}` : 'none', opacity: planet.visible ? 1 : 0.35 }}
                    />
                    <p className="text-xs font-semibold text-foreground">{planet.name}</p>
                    <p className={`text-xs mt-1 font-medium ${planet.visible ? 'text-green-500' : 'text-foreground/60'}`}>
                      {planet.visible ? 'Visible' : 'Not visible'}
                    </p>
                    <p className="text-xs text-foreground/60 mt-0.5 leading-tight">{planet.note}</p>
                    {planet.visible && planet.bestTime && (
                      <p className="text-[11px] text-foreground/60 mt-0.5">best ~{fmt(planet.bestTime)}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </Reveal>
      </div>
    </div>
  );
}
