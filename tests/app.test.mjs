// Run with `npm test`. Uses Node's test runner and loads the TypeScript sources through Vite.
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { createServer } from 'vite';

const saved = new Map();
globalThis.localStorage = {
  getItem: (k) => saved.get(k) ?? null,
  setItem: (k, v) => void saved.set(k, v),
  removeItem: (k) => void saved.delete(k),
};

globalThis.window = globalThis; // the storage library looks for window.localStorage

const vite = await createServer({
  configFile: false, // skip the UI plugins — only the logic is tested here
  logLevel: 'error',
  appType: 'custom',
  resolve: { alias: { '@': new URL('../src', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') } },
  define: { 'import.meta.env.VITE_OPENWEATHER_API_KEY': '"test"' },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const load = (p) => vite.ssrLoadModule(p);
const api = await load('/src/lib/weather-api.ts');
const astro = await load('/src/lib/astro.ts');
const insights = await load('/src/lib/insights.ts');
const share = await load('/src/lib/share.ts');
const { demoResponse } = await load('/tools/demo-data.ts');
const { useWeatherStore } = await load('/src/lib/store.ts');

const NOW = Date.UTC(2026, 11, 25, 7, 30);
const get = (path, params) => demoResponse(new URL(`http://x/demo-api${path}?${new URLSearchParams(params)}`), NOW).body;
const DUBAI = { lat: 25.2, lon: 55.27 };
const near = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: got ${actual}, expected ${expected} ± ${tolerance}`);

const realFetch = globalThis.fetch;
beforeEach(() => { globalThis.fetch = realFetch; });

test('times are shown in the city timezone, not the viewer timezone', () => {
  assert.equal(api.cityHour(NOW / 1000, 14400), 11);
  assert.equal(api.cityDate(Date.UTC(2026, 11, 25, 22) / 1000, 14400), '2026-12-26');
  assert.equal(api.cityDate(Date.UTC(2026, 11, 25, 2) / 1000, -18000), '2026-12-24');
});

test('daily forecast groups by the city date with correct range', () => {
  const forecast = get('/data/2.5/forecast', DUBAI);
  const days = api.getDayForecast(forecast);
  assert.equal(days[0].date, '2026-12-25');
  assert.equal(new Set(days.map((d) => d.date)).size, days.length);
  for (const d of days) assert.ok(d.tempMin <= d.tempMax);
  assert.ok(days[1].tempMax - days[1].tempMin > 5, 'a full day spans its real range');
});

test('past forecast slots are dropped from saved data', () => {
  const forecast = get('/data/2.5/forecast', DUBAI);
  assert.equal(api.upcoming(forecast, NOW).length, 40);
  assert.equal(api.upcoming(forecast, NOW + 24 * 3_600_000).length, 33);
  assert.equal(api.upcoming(forecast, NOW + 30 * 86_400_000).length, 0);
});

test('24h high/low covers the forecast, and survives an empty one', () => {
  const current = get('/data/2.5/weather', DUBAI);
  const forecast = get('/data/2.5/forecast', DUBAI);
  const { high, low } = api.next24hRange(current, forecast, NOW);
  assert.ok(high >= current.main.temp && low <= current.main.temp && high - low > 5);
  const empty = api.next24hRange(current, { ...forecast, list: [] }, NOW);
  assert.deepEqual(empty, { high: current.main.temp, low: current.main.temp });
});

test('small helpers', () => {
  assert.equal(api.windDirLabel(0), 'N');
  assert.equal(api.windDirLabel(359), 'N');
  assert.equal(api.windDirLabel(225), 'SW');
  assert.equal(api.getAQILabel(9), 'Unknown');
  assert.equal(api.placeName(api.placeKey('Washington, D.C.', 'US')), 'Washington, D.C.');
  assert.equal(api.placeKey('Atlantic'), 'Atlantic');
  assert.ok(api.isNightIcon('01n') && !api.isNightIcon('01d') && !api.isNightIcon());
  near(api.dewPoint(25, 50), 13.9, 0.2, 'dew point');
});

test('share links round-trip and bad ones are ignored', () => {
  const url = new URL(share.buildShareUrl('https://example.test', { ...DUBAI, city: 'São Paulo & co' }));
  assert.equal(url.pathname, '/dashboard');
  assert.deepEqual(share.parseSharedPlace(url.search), { ...DUBAI, city: 'São Paulo & co' });
  for (const bad of ['', '?lat=1', '?lat=&lon=', '?lat=abc&lon=2', '?lat=91&lon=0', '?lat=0&lon=181', '?lat=NaN&lon=0'])
    assert.equal(share.parseSharedPlace(bad), null, bad);
});

test('sun, moon and polar calculations match known values', () => {
  near(astro.getSunEvents(Date.UTC(2024, 5, 21, 12), 51.5, -0.13).dawn, Date.UTC(2024, 5, 21, 2, 57) / 1000, 300, 'London civil dawn');
  assert.equal(astro.getMoonInfo(Date.UTC(2024, 0, 25, 17, 54)).name, 'Full Moon');
  assert.equal(astro.getMoonInfo(Date.UTC(2024, 0, 11, 11, 57)).name, 'New Moon');
  assert.equal(astro.polarState(0, 0, Date.UTC(2026, 11, 25), 78.2, 15.6), 'night');
  assert.equal(astro.polarState(0, 0, Date.UTC(2026, 5, 21), 78.2, 15.6), 'day');
  assert.equal(astro.polarState(100, 200, NOW, 25, 55), null);
  assert.equal(astro.estimateUVIndex(Date.UTC(2026, 11, 25, 20), 25.2, 55.27, 0), 0);
});

test('activity scores stay in range and react to bad weather', () => {
  const clear = get('/data/2.5/weather', DUBAI);
  const storm = { ...clear, weather: [{ ...clear.weather[0], id: 211 }] };
  const good = insights.activityScores(clear, null);
  const bad = insights.activityScores(storm, null);
  for (const k of Object.keys(good)) {
    assert.ok(good[k] >= 0 && good[k] <= 100);
    assert.ok(bad[k] < good[k], `${k} drops in a storm`);
  }
});

test('best time outside prefers mild daylight', () => {
  const forecast = get('/data/2.5/forecast', DUBAI);
  const slots = insights.outdoorSlots(forecast.list.slice(0, 8), DUBAI.lat, DUBAI.lon);
  const best = slots.reduce((a, b) => (b.score > a.score ? b : a));
  const hour = api.cityHour(best.item.dt, 14400);
  assert.ok(hour >= 7 && hour <= 18, `best hour ${hour}`);
});

test('API errors become clear messages and timeouts/cancels are distinguished', async () => {
  globalThis.fetch = async () => new Response('{}', { status: 404 });
  await assert.rejects(api.fetchCurrentWeather('x'), /City not found/);
  globalThis.fetch = async () => new Response('{}', { status: 429 });
  await assert.rejects(api.fetchCurrentWeather('x'), /rate limit/);
  globalThis.fetch = async () => { throw new TypeError('failed'); };
  await assert.rejects(api.fetchCurrentWeather('x'), /Network error/);
  globalThis.fetch = (_, { signal }) => new Promise((_ok, fail) => signal.addEventListener('abort', () => fail(new DOMException('x', 'AbortError'))));
  const c = new AbortController();
  const pending = api.fetchCurrentWeather('x', c.signal);
  c.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('store keeps recents unique, remembers coordinates and prunes old ones', () => {
  const s = useWeatherStore.getState();
  s.toggleFavorite('Springfield,US');
  s.addRecent('Springfield,US', { lat: 37.21, lon: -93.29 });
  s.addRecent('springfield,us', { lat: 37.21, lon: -93.29 });
  assert.equal(useWeatherStore.getState().recentCities.length, 1);
  for (let i = 0; i < 12; i++) useWeatherStore.getState().addRecent(`City${i},XX`, { lat: i, lon: i });
  const { recentCities, places } = useWeatherStore.getState();
  assert.equal(recentCities.length, 10);
  assert.ok(!places['City0,XX'] && places['City11,XX']);
  assert.deepEqual(places['Springfield,US'], { lat: 37.21, lon: -93.29 }, 'favorites keep their coordinates');
});

test('saved weather is restored when recent and dropped after a day', async () => {
  const base = { currentCity: 'Dubai', coords: DUBAI, currentWeather: { id: 1 }, forecast: { list: [] }, favorites: ['Dubai,AE'] };
  const restore = async (state) => {
    saved.set('weathercast-storage', JSON.stringify({ state, version: 1 }));
    await useWeatherStore.persist.rehydrate();
    return useWeatherStore.getState();
  };
  assert.ok((await restore({ ...base, lastUpdated: Date.now() - 3_600_000 })).currentWeather);
  const old = await restore({ ...base, lastUpdated: Date.now() - 25 * 3_600_000 });
  assert.equal(old.currentWeather, null);
  assert.equal(old.currentCity, 'Dubai');
  // Data saved by v1.1.0 has no lastUpdated/places.
  const v110 = await restore({ favorites: ['Paris,FR'], recentCities: ['Paris,FR'], currentCity: 'Paris', coords: DUBAI, travelCities: [], units: 'imperial' });
  assert.deepEqual([v110.favorites, v110.units, v110.currentWeather], [['Paris,FR'], 'imperial', null]);
});
