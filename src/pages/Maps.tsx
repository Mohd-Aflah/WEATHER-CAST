import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MapContainer, TileLayer, CircleMarker, ZoomControl, useMap } from 'react-leaflet';
import { Layers, LocateFixed } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { useWeatherStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import { GlassCard } from '@/components/GlassCard';
import { NoWeatherData, PageTitle } from '@/components/PageState';
import { getWeatherTileUrl, hasApiKey } from '@/lib/weather-api';

type Layer = 'precipitation_new' | 'wind_new' | 'temp_new' | 'clouds_new' | 'pressure_new';

const LAYERS: { id: Layer; label: string; color: string; legend: string }[] = [
  { id: 'precipitation_new', label: 'Rain Radar', color: '#3b82f6', legend: 'linear-gradient(90deg,transparent,#a0b4ff,#5a6eff,#3c28c8,#ff0096)' },
  { id: 'wind_new', label: 'Wind', color: '#22c55e', legend: 'linear-gradient(90deg,transparent,#eeceee,#b364bc,#744cac,#3f213b)' },
  { id: 'temp_new', label: 'Temperature', color: '#f97316', legend: 'linear-gradient(90deg,#821692,#2081ff,#23dddd,#c2ff28,#fff028,#fc8014,#e81818)' },
  { id: 'clouds_new', label: 'Clouds', color: '#94a3b8', legend: 'linear-gradient(90deg,transparent,#f7f7ff,#ececec,#d2d2d2)' },
  { id: 'pressure_new', label: 'Pressure', color: '#a78bfa', legend: 'linear-gradient(90deg,#0073ff,#00aaff,#4bd0d6,#8de7c7,#b0f720,#f0b800,#fb5515,#c60000)' },
];

const LEGEND_RANGE: Record<Layer, [string, string]> = {
  precipitation_new: ['0 mm/h', '140 mm/h'],
  wind_new: ['0 m/s', '200 m/s'],
  temp_new: ['−40°C', '40°C'],
  clouds_new: ['0%', '100%'],
  pressure_new: ['950 hPa', '1070 hPa'],
};

function MapUpdater({ lat, lon, recenter }: { lat: number; lon: number; recenter: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], map.getZoom());
  }, [lat, lon, recenter, map]);
  return null;
}

export default function Maps() {
  const [activeLayer, setActiveLayer] = useState<Layer>('precipitation_new');
  const [opacity, setOpacity] = useState(0.8);
  const [recenter, setRecenter] = useState(0);
  const coords = useWeatherStore((s) => s.coords);
  const currentCity = useWeatherStore((s) => s.currentCity);
  const { theme } = useTheme();

  if (!coords) return <NoWeatherData message="Search for a city to view weather maps." />;

  const layer = LAYERS.find((l) => l.id === activeLayer)!;
  // Esri's keyless gray canvas (CARTO's free basemaps now require an API key).
  const baseStyle = theme === 'dark' ? 'World_Dark_Gray_Base' : 'World_Light_Gray_Base';

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto flex flex-col">
      <PageTitle title="Weather Maps" subtitle={currentCity} />

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="w-full relative">
        <GlassCard className="w-full overflow-hidden p-0 rounded-xl ring-1 ring-foreground/10 shadow-2xl" glow={false}>
          {/* Floating controls */}
          <div className="absolute top-3 left-3 right-3 z-[400] flex flex-col md:flex-row justify-between items-start gap-3 pointer-events-none">
            <div className="flex gap-2 flex-wrap pointer-events-auto md:max-w-[65%]" role="radiogroup" aria-label="Map layer">
              {LAYERS.map((l) => {
                const active = activeLayer === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setActiveLayer(l.id)}
                    data-testid={`button-layer-${l.id}`}
                    className="px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all border shadow-lg backdrop-blur-xl hover:scale-[1.04] active:scale-95"
                    style={
                      active
                        ? { background: `${l.color}cc`, borderColor: l.color, color: '#fff', boxShadow: `0 0 20px ${l.color}60` }
                        : { background: 'rgba(0,0,0,0.6)', borderColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.8)' }
                    }
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>

            <div className="pointer-events-auto flex items-center gap-3 px-3 py-2 rounded-xl bg-black/60 backdrop-blur-xl border border-white/10 text-white shadow-2xl">
              <Layers size={14} className="shrink-0 opacity-70" />
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-70" htmlFor="overlay-opacity">Opacity</label>
              <input
                id="overlay-opacity"
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-28 accent-violet-500"
              />
              <button
                type="button"
                onClick={() => setRecenter((n) => n + 1)}
                aria-label="Re-center map"
                title="Re-center"
                className="p-1 rounded-md hover:bg-white/10 transition-colors"
              >
                <LocateFixed size={14} />
              </button>
            </div>
          </div>

          <MapContainer
            center={[coords.lat, coords.lon]}
            zoom={5}
            minZoom={2}
            worldCopyJump
            zoomControl={false}
            className="w-full h-[70vh] min-h-[420px]"
            style={{ background: theme === 'dark' ? '#0b0f19' : '#e5e7eb', zIndex: 0 }}
          >
            <TileLayer
              key={baseStyle}
              attribution="Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors"
              url={`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${baseStyle}/MapServer/tile/{z}/{y}/{x}`}
              maxZoom={16}
            />
            {hasApiKey() && <TileLayer
              key={activeLayer}
              url={getWeatherTileUrl(activeLayer)}
              opacity={opacity}
              attribution='Weather &copy; <a href="https://openweathermap.org">OpenWeatherMap</a>'
            />}
            <CircleMarker
              center={[coords.lat, coords.lon]}
              radius={7}
              pathOptions={{ color: '#fff', weight: 2, fillColor: '#8B5CF6', fillOpacity: 1 }}
            />
            <ZoomControl position="bottomright" />
            <MapUpdater lat={coords.lat} lon={coords.lon} recenter={recenter} />
          </MapContainer>

          {/* Legend */}
          <div className="absolute bottom-3 left-3 z-[400] px-3 py-2 rounded-xl bg-black/60 backdrop-blur-xl border border-white/10 text-white text-[11px] w-56">
            <p className="font-semibold mb-1.5">{layer.label}</p>
            <div className="h-2 rounded-full" style={{ background: layer.legend }} />
            <div className="flex justify-between mt-1 opacity-70">
              <span>{LEGEND_RANGE[activeLayer][0]}</span>
              <span>{LEGEND_RANGE[activeLayer][1]}</span>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-foreground/40">
        <span>Center: {coords.lat.toFixed(2)}, {coords.lon.toFixed(2)}</span>
        <span>·</span>
        <span>Live overlays from OpenWeatherMap · base map by Esri</span>
      </div>
    </div>
  );
}
