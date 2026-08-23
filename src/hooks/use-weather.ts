import { useCallback } from 'react';
import { useWeatherStore } from '@/lib/store';
import {
  fetchCurrentWeather,
  fetchCurrentWeatherByCoords,
  fetchForecast,
  fetchForecastByCoords,
  fetchAirQuality,
  reverseGeocode,
} from '@/lib/weather-api';

export function useWeather() {
  const { setCurrentCity, setWeatherData, setLoading, setError, addRecent } = useWeatherStore();

  const fetchWeather = useCallback(async (city: string) => {
    setLoading(true);
    setError(null);
    try {
      const [current, forecast] = await Promise.all([
        fetchCurrentWeather(city),
        fetchForecast(city),
      ]);
      const aqi = await fetchAirQuality(current.coord.lat, current.coord.lon);
      setCurrentCity(city, current.coord);
      setWeatherData(current as never, forecast as never, aqi as never);
      addRecent(city);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'City not found');
    } finally {
      setLoading(false);
    }
  }, [setCurrentCity, setWeatherData, setLoading, setError, addRecent]);

  const fetchByCoords = useCallback(async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    try {
      const [current, forecast] = await Promise.all([
        fetchCurrentWeatherByCoords(lat, lon),
        fetchForecastByCoords(lat, lon),
      ]);
      const [aqi, geo] = await Promise.all([
        fetchAirQuality(lat, lon),
        reverseGeocode(lat, lon),
      ]);
      const city = geo[0]?.name ?? current.name;
      setCurrentCity(city, { lat, lon });
      setWeatherData(current as never, forecast as never, aqi as never);
      addRecent(city);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Location error');
    } finally {
      setLoading(false);
    }
  }, [setCurrentCity, setWeatherData, setLoading, setError, addRecent]);

  const fetchByLocation = useCallback(async () => {
    setError(null);
    return new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          await fetchByCoords(pos.coords.latitude, pos.coords.longitude);
          resolve();
        },
        () => {
          setError('Location access denied');
          resolve();
        }
      );
    });
  }, [fetchByCoords, setError]);

  return { fetchWeather, fetchByLocation, fetchByCoords };
}
