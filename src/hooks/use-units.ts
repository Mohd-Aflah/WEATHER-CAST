import { useMemo } from 'react';
import { useWeatherStore } from '@/lib/store';

/** Formatters for the user's chosen units. All inputs are metric (°C, m/s), as fetched from the API. */
export function useUnits() {
  const units = useWeatherStore((s) => s.units);
  return useMemo(() => {
    const imperial = units === 'imperial';
    const temp = (c: number) => (imperial ? c * 9 / 5 + 32 : c);
    const speed = (ms: number) => (imperial ? ms * 2.23694 : ms);
    return {
      units,
      imperial,
      tempUnit: imperial ? '°F' : '°C',
      speedUnit: imperial ? 'mph' : 'm/s',
      /** Converted temperature as a number (for charts). */
      temp,
      speed,
      /** "21°" — rounded, never "-0°". */
      t: (c: number) => `${Math.round(temp(c)) || 0}°`,
      /** "21°C" / "70°F". */
      tu: (c: number) => `${Math.round(temp(c)) || 0}${imperial ? '°F' : '°C'}`,
      /** "4.2 m/s" / "9 mph". */
      s: (ms: number) => (imperial ? `${Math.round(speed(ms))} mph` : `${ms.toFixed(1)} m/s`),
    };
  }, [units]);
}
