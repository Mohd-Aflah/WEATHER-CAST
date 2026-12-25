import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AirQualityData, CurrentWeather, ForecastData } from './weather-api';

const MAX_SAVED_AGE_MS = 24 * 3_600_000;

export type Units = 'metric' | 'imperial';

export interface Coords {
  lat: number;
  lon: number;
}

interface WeatherState {
  currentCity: string | null;
  coords: Coords | null;
  currentWeather: CurrentWeather | null;
  forecast: ForecastData | null;
  airQuality: AirQualityData | null;
  favorites: string[];
  recentCities: string[];
  travelCities: string[];
  units: Units;
  /** When the current weather was last fetched (ms). */
  lastUpdated: number | null;
  /** Exact coordinates for known "Name,CC" keys, so favorites reopen the same place (there are many Springfields). */
  places: Record<string, Coords>;
  isLoading: boolean;
  error: string | null;

  setWeather: (data: {
    city: string;
    coords: Coords;
    current: CurrentWeather;
    forecast: ForecastData;
    airQuality: AirQualityData | null;
  }) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  toggleFavorite: (city: string) => void;
  addRecent: (city: string, coords: Coords) => void;
  setTravelCities: (cities: string[]) => void;
  toggleUnits: () => void;
}

export const useWeatherStore = create<WeatherState>()(
  persist(
    (set) => ({
      currentCity: null,
      coords: null,
      currentWeather: null,
      forecast: null,
      airQuality: null,
      favorites: [],
      recentCities: [],
      travelCities: [],
      units: 'metric',
      lastUpdated: null,
      places: {},
      isLoading: false,
      error: null,

      setWeather: ({ city, coords, current, forecast, airQuality }) =>
        set({ currentCity: city, coords, currentWeather: current, forecast, airQuality, error: null, lastUpdated: Date.now() }),
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),
      toggleFavorite: (city) =>
        set((state) => ({
          favorites: state.favorites.includes(city)
            ? state.favorites.filter((c) => c !== city)
            : [...state.favorites, city],
        })),
      addRecent: (city, coords) =>
        set((state) => {
          const recentCities = [city, ...state.recentCities.filter((c) => c.toLowerCase() !== city.toLowerCase())].slice(0, 10);
          // Keep coordinates only for cities that are still listed somewhere.
          const keep = new Set([...recentCities, ...state.favorites]);
          const places = Object.fromEntries(Object.entries({ ...state.places, [city]: coords }).filter(([k]) => keep.has(k)));
          return { recentCities, places };
        }),
      setTravelCities: (travelCities) => set({ travelCities }),
      toggleUnits: () => set((state) => ({ units: state.units === 'metric' ? 'imperial' : 'metric' })),
    }),
    {
      name: 'weathercast-storage',
      version: 1,
      // The last location and its weather are saved too, so reloads are instant and it works offline.
      partialize: (state) => ({
        favorites: state.favorites,
        recentCities: state.recentCities,
        currentCity: state.currentCity,
        coords: state.coords,
        travelCities: state.travelCities,
        units: state.units,
        places: state.places,
        currentWeather: state.currentWeather,
        forecast: state.forecast,
        airQuality: state.airQuality,
        lastUpdated: state.lastUpdated,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<WeatherState>;
        const merged = { ...current, ...saved };
        // Weather older than a day is misleading — keep the location but drop the data.
        if (!saved.lastUpdated || Date.now() - saved.lastUpdated > MAX_SAVED_AGE_MS) {
          Object.assign(merged, { currentWeather: null, forecast: null, airQuality: null, lastUpdated: null });
        }
        return merged;
      },
      migrate: (persisted) => persisted as WeatherState,
    },
  ),
);
