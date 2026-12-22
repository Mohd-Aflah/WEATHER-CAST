import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AirQualityData, CurrentWeather, ForecastData } from './weather-api';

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
  addRecent: (city: string) => void;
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
      addRecent: (city) =>
        set((state) => ({
          recentCities: [city, ...state.recentCities.filter((c) => c.toLowerCase() !== city.toLowerCase())].slice(0, 10),
        })),
      setTravelCities: (travelCities) => set({ travelCities }),
      toggleUnits: () => set((state) => ({ units: state.units === 'metric' ? 'imperial' : 'metric' })),
    }),
    {
      name: 'weathercast-storage',
      version: 1,
      // Persist the last location too, so a reload restores it instead of starting empty.
      partialize: (state) => ({
        favorites: state.favorites,
        recentCities: state.recentCities,
        currentCity: state.currentCity,
        coords: state.coords,
        travelCities: state.travelCities,
        units: state.units,
      }),
      migrate: (persisted) => persisted as WeatherState,
    },
  ),
);
