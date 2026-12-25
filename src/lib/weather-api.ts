const API_KEY = ((import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined) ?? '').trim();
/** Overridden only by `npm run demo`, which serves sample data locally. */
const HOST = (import.meta.env.VITE_OPENWEATHER_HOST as string | undefined) ?? 'https://api.openweathermap.org';
const BASE = `${HOST}/data/2.5`;
const GEO = `${HOST}/geo/1.0`;
const TIMEOUT_MS = 15_000;

/** Returns true when the API key env var is present in the bundle. */
export function hasApiKey(): boolean {
  return API_KEY.length > 0;
}

const STATUS_MESSAGES: Record<number, string> = {
  401: 'Invalid or missing API key. Add a valid VITE_OPENWEATHER_API_KEY to your environment and redeploy.',
  404: 'City not found. Check the spelling and try again.',
  429: 'API rate limit exceeded. Please wait a moment and try again.',
};

async function api<T>(url: string, signal?: AbortSignal): Promise<T> {
  if (!hasApiKey()) {
    throw new Error('API key is not configured. Set VITE_OPENWEATHER_API_KEY in your environment.');
  }

  // Give up on stalled connections instead of showing a spinner forever.
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${url}&appid=${API_KEY}`, { signal: controller.signal });
  } catch (err) {
    if (signal?.aborted) throw err; // cancelled by the caller
    throw new Error('Network error. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }

  if (!res.ok) {
    let message = STATUS_MESSAGES[res.status] ?? `Request failed (${res.status})`;
    if (!STATUS_MESSAGES[res.status]) {
      try {
        const body = await res.json();
        if (typeof body?.message === 'string' && body.message) message = body.message;
      } catch {
        // Non-JSON body — keep the status-based message
      }
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

const q = encodeURIComponent;

export const fetchCurrentWeather = (city: string, signal?: AbortSignal) =>
  api<CurrentWeather>(`${BASE}/weather?q=${q(city)}&units=metric`, signal);

export const fetchCurrentWeatherByCoords = (lat: number, lon: number, signal?: AbortSignal) =>
  api<CurrentWeather>(`${BASE}/weather?lat=${lat}&lon=${lon}&units=metric`, signal);

export const fetchForecastByCoords = (lat: number, lon: number, signal?: AbortSignal) =>
  api<ForecastData>(`${BASE}/forecast?lat=${lat}&lon=${lon}&units=metric`, signal);

export const fetchAirQuality = (lat: number, lon: number, signal?: AbortSignal) =>
  api<AirQualityData>(`${BASE}/air_pollution?lat=${lat}&lon=${lon}`, signal);

export const searchCities = (query: string, signal?: AbortSignal) =>
  api<GeoResult[]>(`${GEO}/direct?q=${q(query)}&limit=5`, signal);

export const reverseGeocode = (lat: number, lon: number, signal?: AbortSignal) =>
  api<GeoResult[]>(`${GEO}/reverse?lat=${lat}&lon=${lon}&limit=1`, signal);

export function getWeatherTileUrl(layer: string) {
  return `https://tile.openweathermap.org/map/${layer}/{z}/{x}/{y}.png?appid=${API_KEY}`;
}

// ───────────────────────── Types ─────────────────────────

export interface WeatherCondition {
  id: number;
  main: string;
  description: string;
  icon: string;
}

export interface CurrentWeather {
  id: number;
  name: string;
  /** Shift in seconds from UTC for the city. */
  timezone: number;
  /** sunrise/sunset are 0 during polar day and polar night. `country` is missing at sea. */
  sys: { country?: string; sunrise: number; sunset: number };
  coord: { lat: number; lon: number };
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    humidity: number;
    pressure: number;
  };
  weather: WeatherCondition[];
  wind: { speed: number; deg: number; gust?: number };
  /** Metres. Some stations don't report it. */
  visibility?: number;
  clouds: { all: number };
  dt: number;
}

export interface ForecastItem {
  dt: number;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    humidity: number;
    pressure: number;
  };
  weather: WeatherCondition[];
  wind: { speed: number; deg: number };
  pop: number;
  clouds: { all: number };
  dt_txt: string;
}

export interface ForecastData {
  list: ForecastItem[];
  city: {
    name: string;
    coord: { lat: number; lon: number };
    sunrise: number;
    sunset: number;
    timezone: number;
  };
}

export interface AirQualityData {
  list: {
    main: { aqi: number };
    components: {
      co: number; no: number; no2: number; o3: number;
      so2: number; pm2_5: number; pm10: number; nh3: number;
    };
    dt: number;
  }[];
}

export interface GeoResult {
  name: string;
  country: string;
  state?: string;
  lat: number;
  lon: number;
}

export interface DayForecast {
  date: string;
  /** Short weekday name in the city's local time. */
  weekday: string;
  tempMin: number;
  tempMax: number;
  weather: WeatherCondition;
  pop: number;
  humidity: number;
}

// ───────────────────────── Helpers ─────────────────────────

export function getAQILabel(aqi: number) {
  return ['Unknown', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'][aqi] ?? 'Unknown';
}

export function getAQIColor(aqi: number) {
  return ['#6b7280', '#22c55e', '#eab308', '#f97316', '#ef4444', '#a855f7'][aqi] ?? '#6b7280';
}

export function windDirLabel(deg: number) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[((Math.round(deg / 22.5) % 16) + 16) % 16];
}

export function formatTemp(t: number) {
  // `|| 0` turns -0 into 0 so we never render "-0°"
  return `${Math.round(t) || 0}°`;
}

/** Dew point (°C) using the Magnus formula. */
export function dewPoint(tempC: number, humidity: number) {
  const a = 17.62;
  const b = 243.12;
  const gamma = Math.log(Math.max(humidity, 1) / 100) + (a * tempC) / (b + tempC);
  return (b * gamma) / (a - gamma);
}

/**
 * Format a unix timestamp in the city's own local time (not the viewer's).
 * `tzOffset` is the city's shift from UTC in seconds, as returned by OpenWeatherMap.
 */
export function formatCityTime(
  ts: number,
  tzOffset: number,
  opts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' },
) {
  return new Date((ts + tzOffset) * 1000).toLocaleString([], { ...opts, timeZone: 'UTC' });
}

/** Hour of day (0-23) in the city's local time. */
export function cityHour(ts: number, tzOffset: number) {
  return new Date((ts + tzOffset) * 1000).getUTCHours();
}

export function getWeatherCondition(id: number) {
  if (id >= 200 && id < 300) return 'thunderstorm';
  if (id >= 300 && id < 400) return 'drizzle';
  if (id >= 500 && id < 600) return 'rain';
  if (id >= 600 && id < 700) return 'snow';
  if (id >= 700 && id < 800) return 'atmosphere';
  if (id === 800) return 'clear';
  return 'clouds';
}

/** Calendar date (YYYY-MM-DD) in the city's local time. */
export function cityDate(ts: number, tzOffset: number) {
  return new Date((ts + tzOffset) * 1000).toISOString().slice(0, 10);
}

/** "Name,CC" — the key used for favorites, recents and the travel list. */
export function placeKey(name: string, country?: string) {
  return country ? `${name},${country}` : name;
}

/** "Dubai,AE" → "Dubai" */
export function placeName(key: string) {
  const i = key.lastIndexOf(',');
  return i > 0 ? key.slice(0, i) : key;
}

/** Drops 3-hour slots that have already ended, so saved (offline) data never shows the past as "next". */
export function upcoming(forecast: ForecastData, nowMs: number): ForecastItem[] {
  return forecast.list.filter((i) => i.dt + 3 * 3600 > nowMs / 1000);
}

/** Highest and lowest temperature over the next 24 hours, including right now. */
export function next24hRange(current: CurrentWeather, forecast: ForecastData, nowMs: number) {
  const temps = [current.main.temp, ...upcoming(forecast, nowMs).slice(0, 8).map((i) => i.main.temp)];
  return { high: Math.max(...temps), low: Math.min(...temps) };
}

/** OpenWeatherMap marks night-time conditions with an "n" suffix on the icon code. */
export const isNightIcon = (icon?: string) => !!icon?.endsWith('n');

/** Groups the 3-hourly forecast into days in the city's local time. */
export function getDayForecast(forecast: ForecastData): DayForecast[] {
  const tz = forecast.city.timezone ?? 0;
  const days = new Map<string, ForecastItem[]>();
  for (const item of forecast.list) {
    const day = cityDate(item.dt, tz);
    const bucket = days.get(day);
    if (bucket) bucket.push(item);
    else days.set(day, [item]);
  }

  return [...days.entries()].map(([date, items]) => {
    const temps = items.map(i => i.main.temp);
    // Prefer the reading closest to local midday as the day's representative condition
    const midItem = items.reduce((best, i) =>
      Math.abs(cityHour(i.dt, tz) - 13) < Math.abs(cityHour(best.dt, tz) - 13) ? i : best,
    );
    return {
      date,
      weekday: formatCityTime(items[0].dt, tz, { weekday: 'short' }),
      tempMin: Math.round(Math.min(...items.map(i => i.main.temp_min), ...temps)),
      tempMax: Math.round(Math.max(...items.map(i => i.main.temp_max), ...temps)),
      weather: midItem.weather[0],
      pop: Math.round(Math.max(...items.map(i => i.pop)) * 100),
      humidity: midItem.main.humidity,
    };
  });
}
