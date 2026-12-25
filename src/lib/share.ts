import type { Coords } from './store';

export interface SharedPlace extends Coords {
  city?: string;
}

/** Link that opens the dashboard for an exact place. */
export function buildShareUrl(origin: string, { lat, lon, city }: SharedPlace) {
  const params = new URLSearchParams({ lat: lat.toFixed(4), lon: lon.toFixed(4) });
  if (city) params.set('city', city);
  return `${origin}/dashboard?${params}`;
}

/** Reads a shared place from a query string. Anything malformed or out of range is ignored. */
export function parseSharedPlace(search: string): SharedPlace | null {
  const params = new URLSearchParams(search);
  const rawLat = params.get('lat')?.trim();
  const rawLon = params.get('lon')?.trim();
  if (!rawLat || !rawLon) return null;
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null;
  const city = params.get('city')?.trim().slice(0, 80);
  return { lat, lon, city: city || undefined };
}
