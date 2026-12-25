import { useCallback, useEffect, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';

interface InteractiveGlobeProps {
  onCountryClick: (countryName: string, lat: number, lng: number) => void;
}

interface CountryFeature {
  properties: { ADMIN?: string; NAME?: string; LABEL_X?: number; LABEL_Y?: number };
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] };
}

// Pinned releases on a CDN, so upstream changes can't break the globe.
const TEXTURE_BASE = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r184/examples/textures/planets';
const COLOR_MAP = `${TEXTURE_BASE}/earth_atmos_2048.jpg`;
const NORMAL_MAP = `${TEXTURE_BASE}/earth_normal_2048.jpg`;
const CLOUDS_MAP = `${TEXTURE_BASE}/earth_clouds_1024.png`;
const COUNTRIES_URL =
  'https://cdn.jsdelivr.net/gh/vasturiano/react-globe.gl@v2.38.0/example/datasets/ne_110m_admin_0_countries.geojson';

function useWindowSize() {
  const [size, setSize] = useState(() => [window.innerWidth, window.innerHeight] as const);
  useEffect(() => {
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setSize([window.innerWidth, window.innerHeight]));
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  return size;
}

/**
 * A representative point for a country: Natural Earth's label point when present,
 * otherwise the bounding-box centre of its largest polygon (so e.g. the USA
 * doesn't land in the middle of the Pacific because of Alaska/Hawaii).
 */
function countryCenter(f: CountryFeature): { lat: number; lng: number } {
  const { LABEL_X, LABEL_Y } = f.properties;
  if (typeof LABEL_X === 'number' && typeof LABEL_Y === 'number') return { lat: LABEL_Y, lng: LABEL_X };

  const polygons = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as number[][][][];
  let best = { area: -1, lat: 0, lng: 0 };
  for (const poly of polygons) {
    const ring = poly[0] ?? [];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of ring) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const area = (maxX - minX) * (maxY - minY);
    if (area > best.area) best = { area, lat: (minY + maxY) / 2, lng: (minX + maxX) / 2 };
  }
  return { lat: best.lat, lng: best.lng };
}

export default function InteractiveGlobe({ onCountryClick }: InteractiveGlobeProps) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [countries, setCountries] = useState<CountryFeature[]>([]);
  const [hovered, setHovered] = useState<CountryFeature | null>(null);
  const [w, h] = useWindowSize();

  useEffect(() => {
    const controller = new AbortController();
    fetch(COUNTRIES_URL, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { features: CountryFeature[] }) => setCountries(data.features ?? []))
      .catch(() => {
        // Borders are decorative; the globe still works without them.
      });
    return () => controller.abort();
  }, []);

  // Runs once the globe has mounted: cloud layer, auto-rotation and initial camera.
  const handleGlobeReady = useCallback(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const controls = globe.controls() as { autoRotate: boolean; autoRotateSpeed: number; enableZoom: boolean };
    controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 0.5;
    controls.enableZoom = true;
    globe.pointOfView({ altitude: window.innerWidth < 768 ? 3.5 : 2.5 }, 0);
  }, []);

  // Cloud layer, with full cleanup of GPU resources on unmount.
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    const scene = globe.scene();
    let frame = 0;
    let disposed = false;
    let clouds: THREE.Mesh<THREE.SphereGeometry, THREE.MeshPhongMaterial> | null = null;

    new THREE.TextureLoader().load(CLOUDS_MAP, (texture) => {
      if (disposed) {
        texture.dispose();
        return;
      }
      clouds = new THREE.Mesh(
        new THREE.SphereGeometry(globe.getGlobeRadius() * 1.012, 48, 48),
        new THREE.MeshPhongMaterial({ map: texture, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      clouds.rotation.z = 0.2;
      scene.add(clouds);
      const spin = () => {
        if (clouds) clouds.rotation.y += 0.0005;
        frame = requestAnimationFrame(spin);
      };
      spin();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      if (clouds) {
        scene.remove(clouds);
        clouds.geometry.dispose();
        clouds.material.map?.dispose();
        clouds.material.dispose();
      }
    };
  }, []);

  const handleClick = useCallback(
    (obj: object) => {
      const feature = obj as CountryFeature;
      const name = feature.properties.ADMIN ?? feature.properties.NAME ?? 'Unknown';
      const { lat, lng } = countryCenter(feature);
      const globe = globeRef.current;
      if (globe) {
        (globe.controls() as { autoRotate: boolean }).autoRotate = false;
        globe.pointOfView({ lat, lng, altitude: 1.2 }, 1000);
      }
      onCountryClick(name, lat, lng);
    },
    [onCountryClick],
  );

  return (
    <Globe
      ref={globeRef}
      width={w}
      height={h}
      backgroundColor="rgba(0,0,0,0)"
      globeImageUrl={COLOR_MAP}
      bumpImageUrl={NORMAL_MAP}
      onGlobeReady={handleGlobeReady}
      polygonsData={countries}
      polygonAltitude={(d) => (d === hovered ? 0.06 : 0.01)}
      polygonCapColor={(d) => (d === hovered ? 'rgba(139, 92, 246, 0.4)' : 'rgba(255, 255, 255, 0)')}
      polygonSideColor={() => 'rgba(139, 92, 246, 0.1)'}
      polygonStrokeColor={() => 'rgba(139, 92, 246, 0.4)'}
      polygonsTransitionDuration={200}
      onPolygonHover={(d) => setHovered((d as CountryFeature | null) ?? null)}
      onPolygonClick={handleClick}
      atmosphereColor="#8B5CF6"
      atmosphereAltitude={0.15}
    />
  );
}
