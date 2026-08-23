const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY as string;
const BASE = 'https://api.openweathermap.org/data/2.5';
const GEO = 'https://api.openweathermap.org/geo/1.0';

/** Returns true when the API key env var is present in the bundle. */
export function hasApiKey(): boolean {
  return typeof API_KEY === 'string' && API_KEY.trim().length > 0;
}

async function api<T>(url: string): Promise<T> {
  // Catch missing key before any network call
  if (!hasApiKey()) {
    throw new Error('API key is not configured. Set VITE_OPENWEATHER_API_KEY in your environment.');
  }

  const res = await fetch(url);

  if (!res.ok) {
    // Try to parse the structured JSON error OpenWeatherMap returns
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.clone().json();
      if (body?.message) {
        // Map well-known status codes to clear user messages
        if (res.status === 401) {
          message = 'Invalid or missing API key. Add a valid VITE_OPENWEATHER_API_KEY to your environment and redeploy.';
        } else if (res.status === 404) {
          message = 'City not found. Check the spelling and try again.';
        } else if (res.status === 429) {
          message = 'API rate limit exceeded. Please wait a moment and try again.';
        } else {
          message = body.message;
        }
      }
    } catch {
      // Non-JSON body — fall back to status-based message
    }
    throw new Error(message);
  }

  return res.json();
}

export const fetchCurrentWeather = (city: string) =>
  api<CurrentWeather>(`${BASE}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`);

export const fetchCurrentWeatherByCoords = (lat: number, lon: number) =>
  api<CurrentWeather>(`${BASE}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);

export const fetchForecast = (city: string) =>
  api<ForecastData>(`${BASE}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`);

export const fetchForecastByCoords = (lat: number, lon: number) =>
  api<ForecastData>(`${BASE}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);

export const fetchAirQuality = (lat: number, lon: number) =>
  api<AirQualityData>(`${BASE}/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`);

export const searchCities = (query: string) =>
  api<GeoResult[]>(`${GEO}/direct?q=${encodeURIComponent(query)}&limit=5&appid=${API_KEY}`);

export const reverseGeocode = (lat: number, lon: number) =>
  api<GeoResult[]>(`${GEO}/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${API_KEY}`);

export interface CurrentWeather {
  id: number;
  name: string;
  sys: { country: string; sunrise: number; sunset: number };
  coord: { lat: number; lon: number };
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    humidity: number;
    pressure: number;
  };
  weather: { id: number; main: string; description: string; icon: string }[];
  wind: { speed: number; deg: number; gust?: number };
  visibility: number;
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
  weather: { id: number; main: string; description: string; icon: string }[];
  wind: { speed: number; deg: number };
  pop: number;
  clouds: { all: number };
  dt_txt: string;
}

export interface ForecastData {
  list: ForecastItem[];
  city: { name: string; coord: { lat: number; lon: number }; sunrise: number; sunset: number };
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

export function getAQILabel(aqi: number) {
  return ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'][aqi] ?? 'Unknown';
}

export function getAQIColor(aqi: number) {
  return ['', '#22c55e', '#eab308', '#f97316', '#ef4444', '#a855f7'][aqi] ?? '#6b7280';
}

export function windDirLabel(deg: number) {
  const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

export function formatTemp(t: number) {
  return `${Math.round(t)}°`;
}

export function getWeatherTileUrl(layer: string) {
  return `https://tile.openweathermap.org/map/${layer}/{z}/{x}/{y}.png?appid=${API_KEY}`;
}

export function getMoonPhase(date: Date) {
  const lp = 2551443;
  const newMoon = new Date(1970, 0, 7, 20, 35, 0).getTime() / 1000;
  const now = date.getTime() / 1000;
  const phase = ((now - newMoon) % lp) / lp;
  const index = Math.floor(phase * 8) % 8;
  const names = ['New Moon','Waxing Crescent','First Quarter','Waxing Gibbous','Full Moon','Waning Gibbous','Last Quarter','Waning Crescent'];
  const illumination = Math.round(Math.abs(Math.sin(phase * Math.PI)) * 100);
  return { name: names[index], illumination };
}

export function getDayForecast(forecast: ForecastData): DayForecast[] {
  const days: Record<string, ForecastItem[]> = {};
  forecast.list.forEach(item => {
    const day = item.dt_txt.split(' ')[0];
    if (!days[day]) days[day] = [];
    days[day].push(item);
  });
  return Object.entries(days).slice(0, 7).map(([date, items]) => {
    const temps = items.map(i => i.main.temp);
    const maxPop = Math.max(...items.map(i => i.pop));
    const midItem = items[Math.floor(items.length / 2)];
    return {
      date,
      tempMin: Math.round(Math.min(...temps)),
      tempMax: Math.round(Math.max(...temps)),
      weather: midItem.weather[0],
      pop: Math.round(maxPop * 100),
      humidity: midItem.main.humidity,
    };
  });
}

export interface DayForecast {
  date: string;
  tempMin: number;
  tempMax: number;
  weather: { id: number; main: string; description: string; icon: string };
  pop: number;
  humidity: number;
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

export function getSunTimes(sunrise: number, sunset: number) {
  const fmt = (ts: number) => {
    const d = new Date(ts * 1000);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const goldenHourMorning = fmt(sunrise + 3600);
  const goldenHourEvening = fmt(sunset - 3600);
  return {
    sunrise: fmt(sunrise),
    sunset: fmt(sunset),
    goldenHourMorning,
    goldenHourEvening,
  };
}
