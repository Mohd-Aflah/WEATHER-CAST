import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface WeatherData {
  name: string;
  coord: { lat: number; lon: number };
  main: { temp: number; feels_like: number; humidity: number; pressure: number };
  weather: { id: number; main: string; description: string; icon: string }[];
  wind: { speed: number; deg: number };
  visibility: number;
  sys: { sunrise: number; sunset: number; country: string };
}

export interface ForecastData {
  list: {
    dt: number;
    main: { temp: number; feels_like: number; humidity: number; pressure: number };
    weather: { id: number; main: string; description: string; icon: string }[];
    wind: { speed: number; deg: number };
    pop: number;
  }[];
  city: { name: string; coord: { lat: number; lon: number }; sunrise: number; sunset: number };
}

export interface AirQualityData {
  list: {
    main: { aqi: number };
    components: { co: number; no: number; no2: number; o3: number; so2: number; pm2_5: number; pm10: number; nh3: number };
  }[];
}

interface WeatherState {
  currentCity: string | null;
  coords: { lat: number; lon: number } | null;
  currentWeather: WeatherData | null;
  forecast: ForecastData | null;
  airQuality: AirQualityData | null;
  favorites: string[];
  recentCities: string[];
  isLoading: boolean;
  error: string | null;

  setCurrentCity: (city: string, coords: { lat: number; lon: number }) => void;
  setWeatherData: (current: WeatherData, forecast: ForecastData, aqi: AirQualityData) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addFavorite: (city: string) => void;
  removeFavorite: (city: string) => void;
  addRecent: (city: string) => void;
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
      isLoading: false,
      error: null,

      setCurrentCity: (city, coords) => set({ currentCity: city, coords }),
      setWeatherData: (current, forecast, aqi) => set({ currentWeather: current, forecast, airQuality: aqi }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      addFavorite: (city) => set((state) => ({
        favorites: state.favorites.includes(city) ? state.favorites : [...state.favorites, city]
      })),
      removeFavorite: (city) => set((state) => ({
        favorites: state.favorites.filter((c) => c !== city)
      })),
      addRecent: (city) => set((state) => {
        const filtered = state.recentCities.filter((c) => c !== city);
        return { recentCities: [city, ...filtered].slice(0, 10) };
      }),
    }),
    {
      name: 'weathercast-storage',
      partialize: (state) => ({ favorites: state.favorites, recentCities: state.recentCities }),
    }
  )
);