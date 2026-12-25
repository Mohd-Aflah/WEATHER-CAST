import { useCallback } from 'react';
import { useWeatherStore } from '@/lib/store';
import {
  fetchAirQuality,
  fetchCurrentWeather,
  fetchCurrentWeatherByCoords,
  fetchForecastByCoords,
  placeKey,
  placeName,
  reverseGeocode,
} from '@/lib/weather-api';

// Only the most recent request may write to the store, so a slow earlier
// request (e.g. auto-geolocation) can't overwrite a newer search result.
let latestRequest = 0;

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 10_000,
      maximumAge: 10 * 60_000,
    });
  });
}

export function useWeather() {
  const setWeather = useWeatherStore((s) => s.setWeather);
  const setLoading = useWeatherStore((s) => s.setLoading);
  const setError = useWeatherStore((s) => s.setError);
  const addRecent = useWeatherStore((s) => s.addRecent);

  /**
   * Loads everything for a location. When `name` is omitted it is resolved via reverse geocoding.
   * Resolves to true on success.
   */
  const fetchByCoords = useCallback(
    async (lat: number, lon: number, name?: string, opts: { silent?: boolean } = {}): Promise<boolean> => {
      const id = ++latestRequest;
      setLoading(true);
      if (!opts.silent) setError(null);
      try {
        const [current, forecast, airQuality, geo] = await Promise.all([
          fetchCurrentWeatherByCoords(lat, lon),
          fetchForecastByCoords(lat, lon),
          fetchAirQuality(lat, lon).catch(() => null), // AQI is optional; don't fail the whole load
          name ? Promise.resolve(null) : reverseGeocode(lat, lon).catch(() => null),
        ]);
        if (id !== latestRequest) return false;
        const city = name || geo?.[0]?.name || current.name || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
        setWeather({ city, coords: { lat, lon }, current, forecast, airQuality });
        addRecent(placeKey(city, current.sys.country), { lat, lon });
        return true;
      } catch (err) {
        if (id === latestRequest && !opts.silent) {
          setError(err instanceof Error ? err.message : 'Failed to load weather');
        }
        return false;
      } finally {
        if (id === latestRequest) setLoading(false);
      }
    },
    [setWeather, setLoading, setError, addRecent],
  );

  /** Search by city name ("London" or "London,GB"). Resolves to true on success. */
  const fetchWeather = useCallback(
    async (query: string): Promise<boolean> => {
      const id = ++latestRequest;
      setLoading(true);
      setError(null);
      try {
        const current = await fetchCurrentWeather(query);
        if (id !== latestRequest) return false;
        return await fetchByCoords(current.coord.lat, current.coord.lon, current.name);
      } catch (err) {
        if (id === latestRequest) {
          setError(err instanceof Error ? err.message : 'City not found');
          setLoading(false);
        }
        return false;
      }
    },
    [fetchByCoords, setLoading, setError],
  );

  /** Opens a saved "Name,CC" city at its exact saved coordinates when we have them. */
  const openPlace = useCallback(
    (key: string): Promise<boolean> => {
      const at = useWeatherStore.getState().places[key];
      return at ? fetchByCoords(at.lat, at.lon, placeName(key)) : fetchWeather(key);
    },
    [fetchByCoords, fetchWeather],
  );

  /** Uses the browser's location. With `silent`, failures (e.g. permission denied) aren't shown. */
  const fetchByLocation = useCallback(
    async (opts: { silent?: boolean } = {}): Promise<boolean> => {
      if (!opts.silent) setError(null);
      try {
        const pos = await getPosition();
        return await fetchByCoords(pos.coords.latitude, pos.coords.longitude, undefined, opts);
      } catch (err) {
        if (!opts.silent) {
          const denied = (err as GeolocationPositionError)?.code === 1;
          setError(denied ? 'Location access denied' : 'Could not determine your location');
        }
        return false;
      }
    },
    [fetchByCoords, setError],
  );

  return { fetchWeather, fetchByCoords, fetchByLocation, openPlace };
}
