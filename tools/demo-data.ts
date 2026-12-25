/** Generated sample weather in OpenWeatherMap's response format. Used by `npm run demo` and the tests. */
import { sunAltitude, getSunEvents } from '../src/lib/astro';

interface City {
  id: number; name: string; country: string; state?: string; lat: number; lon: number; tz: number;
  temp: number; sky: number; pop: number; wind: number; aqi: number;
}

export const CITIES: City[] = [
  { id: 1, name: 'Dubai', country: 'AE', lat: 25.2, lon: 55.27, tz: 14400, temp: 26, sky: 800, pop: 0, wind: 4, aqi: 3 },
  { id: 2, name: 'London', country: 'GB', lat: 51.51, lon: -0.13, tz: 0, temp: 8, sky: 500, pop: 0.8, wind: 7, aqi: 2 },
  { id: 3, name: 'Tokyo', country: 'JP', lat: 35.68, lon: 139.69, tz: 32400, temp: 9, sky: 802, pop: 0.1, wind: 3, aqi: 2 },
  { id: 4, name: 'New York', country: 'US', lat: 40.71, lon: -74.01, tz: -18000, temp: 1, sky: 600, pop: 0.6, wind: 11, aqi: 1 },
  { id: 5, name: 'Longyearbyen', country: 'SJ', lat: 78.22, lon: 15.63, tz: 3600, temp: -12, sky: 804, pop: 0.2, wind: 9, aqi: 1 },
  { id: 6, name: 'Springfield', state: 'Illinois', country: 'US', lat: 39.8, lon: -89.64, tz: -21600, temp: 3, sky: 803, pop: 0.2, wind: 5, aqi: 1 },
  { id: 7, name: 'Springfield', state: 'Missouri', country: 'US', lat: 37.21, lon: -93.29, tz: -21600, temp: 7, sky: 200, pop: 0.9, wind: 9, aqi: 1 },
];

const SKY: Record<number, [string, string, string]> = {
  200: ['Thunderstorm', 'thunderstorm with light rain', '11'], 500: ['Rain', 'light rain', '10'],
  600: ['Snow', 'light snow', '13'], 800: ['Clear', 'clear sky', '01'], 802: ['Clouds', 'scattered clouds', '03'],
  803: ['Clouds', 'broken clouds', '04'], 804: ['Clouds', 'overcast clouds', '04'],
};

function reading(c: City, sec: number) {
  const temp = c.temp + 5 * Math.sin(((((sec + c.tz) / 3600) % 24) - 9) * (Math.PI / 12));
  const [main, description, icon] = SKY[c.sky];
  const night = sunAltitude(sec * 1000, c.lat, c.lon) < 0;
  return {
    dt: sec,
    main: { temp, feels_like: temp - c.wind / 5, temp_min: temp, temp_max: temp, humidity: 60, pressure: 1015 },
    weather: [{ id: c.sky, main, description, icon: `${icon}${night ? 'n' : 'd'}` }],
    wind: { speed: c.wind, deg: 300 },
    clouds: { all: c.sky === 800 ? 0 : 60 },
  };
}

function nearest(lat: number, lon: number) {
  return CITIES.reduce((a, b) => (Math.hypot(b.lat - lat, b.lon - lon) < Math.hypot(a.lat - lat, a.lon - lon) ? b : a));
}

function sunTimes(c: City, ms: number) {
  const noon = getSunEvents(ms, c.lat, c.lon).noon;
  if (sunAltitude(noon * 1000, c.lat, c.lon) < 0) return { sunrise: 0, sunset: 0 }; // polar night
  let half = 0;
  while (half < 43_200 && sunAltitude((noon + half) * 1000, c.lat, c.lon) > -0.83) half += 60;
  return half >= 43_200 ? { sunrise: 0, sunset: 0 } : { sunrise: Math.round(noon - half), sunset: Math.round(noon + half) };
}

export function demoResponse(url: URL, nowMs: number): { status: number; body: unknown } {
  const path = url.pathname.replace('/demo-api', '');
  const q = (url.searchParams.get('q') ?? '').toLowerCase();
  const geo = (c: City) => ({ name: c.name, state: c.state, country: c.country, lat: c.lat, lon: c.lon });

  if (path === '/geo/1.0/direct') return { status: 200, body: CITIES.filter((c) => c.name.toLowerCase().startsWith(q)).map(geo) };

  const city = q
    ? CITIES.find((c) => [c.name, `${c.name},${c.country}`].some((n) => n.toLowerCase() === q))
    : nearest(Number(url.searchParams.get('lat')), Number(url.searchParams.get('lon')));
  if (!city) return { status: 404, body: { message: 'city not found' } };
  const now = Math.floor(nowMs / 1000);
  const sun = sunTimes(city, nowMs);
  const coord = { lat: city.lat, lon: city.lon };

  switch (path) {
    case '/geo/1.0/reverse':
      return { status: 200, body: [geo(city)] };
    case '/data/2.5/weather':
      return { status: 200, body: { ...reading(city, now), id: city.id, name: city.name, coord, timezone: city.tz, visibility: 9000, sys: { country: city.country, ...sun } } };
    case '/data/2.5/forecast': {
      const first = Math.ceil(now / 10_800) * 10_800;
      const list = Array.from({ length: 40 }, (_, i) => ({ ...reading(city, first + i * 10_800), pop: city.pop }));
      return { status: 200, body: { list, city: { name: city.name, coord, timezone: city.tz, ...sun } } };
    }
    case '/data/2.5/air_pollution':
      return { status: 200, body: { list: [{ dt: now, main: { aqi: city.aqi }, components: { co: 230, no: 1, no2: 12, o3: 60, so2: 4, pm2_5: 18, pm10: 40, nh3: 1 } }] } };
    default:
      return { status: 404, body: { message: 'not found' } };
  }
}
