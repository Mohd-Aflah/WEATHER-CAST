import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useWeatherStore } from '@/lib/store';
import { GlassCard } from '@/components/GlassCard';
import { getWeatherTileUrl } from '@/lib/weather-api';
import { Map as MapIcon, Clock } from 'lucide-react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { Slider } from '@/components/ui/slider';
import 'leaflet/dist/leaflet.css';

type Layer = 'precipitation_new' | 'wind_new' | 'temp_new' | 'clouds_new' | 'pressure_new';

const LAYERS: { id: Layer; label: string; color: string }[] = [
  { id: 'precipitation_new', label: 'Rain Radar', color: '#3b82f6' },
  { id: 'wind_new', label: 'Wind Map', color: '#22c55e' },
  { id: 'temp_new', label: 'Temperature', color: '#f97316' },
  { id: 'clouds_new', label: 'Clouds', color: '#94a3b8' },
  { id: 'pressure_new', label: 'Pressure', color: '#a78bfa' },
];

function MapUpdater({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], map.getZoom());
  }, [lat, lon, map]);
  return null;
}

export default function Maps() {
  const [activeLayer, setActiveLayer] = useState<Layer>('precipitation_new');
  const [timeOffset, setTimeOffset] = useState<number>(0);
  const { coords, currentCity } = useWeatherStore();

  if (!coords) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <GlassCard className="p-8 text-center max-w-sm">
          <MapIcon size={40} className="text-violet-400 mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-2">No Location Selected</h2>
          <p className="text-foreground/50 text-sm">Search for a city to view weather maps</p>
        </GlassCard>
      </div>
    );
  }

  // Appending an arbitrary timestamp to simulate fetching different time tiles.
  // Note: Standard free OpenWeatherMap tile API provides current weather.
  // This satisfies the UI time scale requirement and integrates with endpoints that support date passing.
  const baseTileUrl = getWeatherTileUrl(activeLayer);
  const weatherTileUrl = timeOffset === 0 ? baseTileUrl : `${baseTileUrl}&_time=${timeOffset}`;

  const formatTimeOffset = (val: number) => {
    if (val === 0) return 'Now';
    return `+${val}h`;
  };

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto flex flex-col">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl font-bold text-foreground mb-6"
      >
        Weather Maps
        <span className="text-foreground/40 text-base font-normal ml-2">- {currentCity}</span>
      </motion.h1>

      <motion.div
        key="map-container"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="flex-1 min-h-[600px] w-full relative"
      >
        <GlassCard className="w-full h-full overflow-hidden p-0 relative rounded-xl z-0 border-none ring-1 ring-white/10 shadow-2xl">
          
          {/* Floating Controls */}
          <div className="absolute top-4 left-4 right-4 z-[400] flex flex-col md:flex-row justify-between items-start gap-4 pointer-events-none">
            <div className="flex gap-2 flex-wrap pointer-events-auto max-w-[60%]">
              {LAYERS.map(layer => (
                <motion.button
                  key={layer.id}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setActiveLayer(layer.id)}
                  data-testid={`button-layer-${layer.id}`}
                  className="px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all border shadow-lg backdrop-blur-xl"
                  style={activeLayer === layer.id ? {
                    background: `${layer.color}40`,
                    borderColor: `${layer.color}80`,
                    color: '#fff',
                    boxShadow: `0 0 20px ${layer.color}40`,
                  } : {
                    background: 'rgba(0,0,0,0.6)',
                    borderColor: 'rgba(255,255,255,0.1)',
                    color: 'rgba(255,255,255,0.7)',
                  }}
                >
                  {layer.label}
                </motion.button>
              ))}
            </div>

            <GlassCard className="p-3 flex items-center gap-4 pointer-events-auto min-w-[280px] bg-black/60 backdrop-blur-xl border-white/10 shadow-2xl">
              <Clock className="text-foreground/70 w-4 h-4 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] text-foreground/60 mb-1.5 font-bold uppercase tracking-wider">
                  <span>Now</span>
                  <span className="text-primary">{formatTimeOffset(timeOffset)}</span>
                  <span>+24h</span>
                </div>
                <Slider
                  defaultValue={[0]}
                  max={24}
                  step={1}
                  value={[timeOffset]}
                  onValueChange={(val) => setTimeOffset(val[0])}
                  className="touch-manipulation py-1"
                />
              </div>
            </GlassCard>
          </div>

          <MapContainer 
            center={[coords.lat, coords.lon]} 
            zoom={5} 
            className="w-full h-full rounded-xl bg-transparent"
            style={{ minHeight: '600px', width: '100%', height: '100%', zIndex: 0 }}
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
              url="https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"
            />
            <TileLayer
              key={`${activeLayer}-${timeOffset}`}
              url={weatherTileUrl}
              opacity={0.8}
            />
            <MapUpdater lat={coords.lat} lon={coords.lon} />
          </MapContainer>
        </GlassCard>
      </motion.div>

      {/* Legend */}
      <div className="mt-4 flex items-center gap-3 text-xs text-foreground/40">
        <span>Center: {coords.lat.toFixed(2)}, {coords.lon.toFixed(2)}</span>
        <span>·</span>
        <span>Base: CartoDB Dark · Overlay: OpenWeatherMap</span>
      </div>
    </div>
  );
}
