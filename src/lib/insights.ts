import { sunAltitude } from './astro';
import type { AirQualityData, CurrentWeather, ForecastItem } from './weather-api';

/** Condition flags from an OpenWeatherMap condition id. */
export function conditions(id: number) {
  return {
    rain: id >= 300 && id < 600, // drizzle + rain
    snow: id >= 600 && id < 700,
    storm: id >= 200 && id < 300,
  };
}

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

export type Activity = 'running' | 'cycling' | 'driving' | 'beach' | 'outdoor';

/** 0–100 suitability of the current weather for each activity. */
export function activityScores(w: CurrentWeather, aqi: AirQualityData | null): Record<Activity, number> {
  const temp = w.main.temp;
  const wind = w.wind.speed;
  const { rain, snow, storm } = conditions(w.weather[0].id);
  const badAir = (aqi?.list?.[0]?.main?.aqi ?? 1) > 3;

  return {
    running: clamp(
      80 - (temp > 30 ? (temp - 30) * 5 : 0) - (temp < 5 ? (5 - temp) * 5 : 0) - (rain ? 30 : 0) - (snow ? 40 : 0)
      - (storm ? 60 : 0) - (wind > 10 ? (wind - 10) * 2 : 0) - (badAir ? 20 : 0),
    ),
    cycling: clamp(
      85 - (temp > 32 ? (temp - 32) * 4 : 0) - (temp < 0 ? -temp * 6 : 0) - (rain ? 40 : 0) - (snow ? 50 : 0)
      - (storm ? 70 : 0) - (wind > 8 ? (wind - 8) * 3 : 0) - (badAir ? 20 : 0),
    ),
    driving: clamp(
      90 - (rain ? 15 : 0) - (snow ? 30 : 0) - (storm ? 40 : 0) - ((w.visibility ?? 10_000) < 1000 ? 25 : 0) - (wind > 15 ? 10 : 0),
    ),
    beach: clamp(
      20 + (temp > 20 ? (temp - 20) * 5 : 0) + (w.clouds.all < 30 ? 30 : 0) - (rain ? 60 : 0) - (snow ? 60 : 0) - (storm ? 80 : 0)
      - (wind > 8 ? 15 : 0) - (w.main.humidity > 80 ? 10 : 0) - (temp < 15 ? 30 : 0),
    ),
    outdoor: clamp(
      75 - (rain ? 35 : 0) - (snow ? 20 : 0) - (storm ? 60 : 0) - (temp > 35 ? 20 : 0) - (temp < -5 ? 20 : 0) - (badAir ? 15 : 0),
    ),
  };
}

export interface OutdoorSlot {
  item: ForecastItem;
  score: number;
}

/** Scores each 3-hour slot for being outside: comfortable, dry, calm and in daylight. */
export function outdoorSlots(items: ForecastItem[], lat: number, lon: number): OutdoorSlot[] {
  return items.map((item) => {
    const feels = item.main.feels_like;
    const { rain, snow, storm } = conditions(item.weather[0].id);
    const tooHot = Math.max(0, feels - 26) * 5;
    const tooCold = Math.max(0, 15 - feels) * 3;
    const night = sunAltitude(item.dt * 1000, lat, lon) < -3 ? 20 : 0;
    const score = clamp(
      100 - tooHot - tooCold - item.pop * 40 - (rain ? 15 : 0) - (snow ? 20 : 0) - (storm ? 50 : 0)
      - Math.max(0, item.wind.speed - 7) * 4 - night,
    );
    return { item, score };
  });
}
