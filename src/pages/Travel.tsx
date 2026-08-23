import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Plus, X, Star, Clock, Loader2, Search } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend
} from 'recharts';
import { useWeatherStore } from '@/lib/store';
import { GlassCard } from '@/components/GlassCard';
import { SmallWeatherIcon } from '@/components/WeatherIcon';
import { fetchCurrentWeather, formatTemp, type CurrentWeather } from '@/lib/weather-api';

const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY as string;

interface CityWeather {
  city: string;
  data: CurrentWeather;
}

async function getCityWeather(city: string): Promise<CityWeather> {
  const res = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
  );
  if (!res.ok) throw new Error('City not found');
  return { city, data: await res.json() };
}

function CityCard({ cityW, onRemove }: { cityW: CityWeather; onRemove: () => void }) {
  const { favorites, addFavorite, removeFavorite } = useWeatherStore();
  const isFav = favorites.includes(cityW.city);
  const w = cityW.data;

  return (
    <GlassCard hover className="p-5 relative group">
      <button
        onClick={onRemove}
        className="absolute top-3 right-3 p-1 rounded-lg text-foreground/30 hover:text-foreground/70 opacity-0 group-hover:opacity-100 transition-all"
      >
        <X size={14} />
      </button>
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-1.5 mb-0.5">
            <MapPin size={12} className="text-violet-400" />
            <span className="font-semibold text-foreground">{w.name}</span>
            <span className="text-foreground/40 text-xs">{w.sys.country}</span>
          </div>
          <p className="text-xs text-foreground/40 capitalize">{w.weather[0].description}</p>
        </div>
        <button
          onClick={() => isFav ? removeFavorite(cityW.city) : addFavorite(cityW.city)}
          className="p-1 rounded-lg transition-colors"
        >
          <Star
            size={14}
            className={isFav ? 'text-amber-400 fill-amber-400' : 'text-foreground/30 hover:text-amber-400'}
          />
        </button>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <SmallWeatherIcon weatherId={w.weather[0].id} size={32} />
        <div
          className="text-4xl font-thin text-foreground"
          style={{ textShadow: '0 0 20px rgba(139,92,246,0.3)' }}
        >
          {formatTemp(w.main.temp)}C
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-1 text-foreground/50">
          <span className="text-blue-400">Humidity</span>
          <span className="ml-auto text-foreground font-medium">{w.main.humidity}%</span>
        </div>
        <div className="flex items-center gap-1 text-foreground/50">
          <span className="text-green-400">Wind</span>
          <span className="ml-auto text-foreground font-medium">{Math.round(w.wind.speed)} m/s</span>
        </div>
        <div className="flex items-center gap-1 text-foreground/50">
          <span className="text-foreground/40">Feels like</span>
          <span className="ml-auto text-foreground font-medium">{formatTemp(w.main.feels_like)}C</span>
        </div>
        <div className="flex items-center gap-1 text-foreground/50">
          <span className="text-foreground/40">Clouds</span>
          <span className="ml-auto text-foreground font-medium">{w.clouds.all}%</span>
        </div>
      </div>
    </GlassCard>
  );
}

export default function Travel() {
  const [cities, setCities] = useState<CityWeather[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { favorites, recentCities } = useWeatherStore();

  const addCity = async (city: string) => {
    if (!city.trim()) return;
    if (cities.find(c => c.city.toLowerCase() === city.toLowerCase())) {
      setError('City already added');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await getCityWeather(city);
      setCities(prev => [...prev, result]);
      setQuery('');
    } catch {
      setError('City not found');
    } finally {
      setLoading(false);
    }
  };

  const removeCity = (city: string) => setCities(prev => prev.filter(c => c.city !== city));

  const quickAdd = async (city: string) => {
    if (!cities.find(c => c.city.toLowerCase() === city.toLowerCase())) {
      await addCity(city);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl font-bold text-foreground mb-6"
      >
        Multi-City Travel
      </motion.h1>

      {/* Search bar */}
      <GlassCard className="p-4 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10">
            <Search size={16} className="text-foreground/40" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCity(query)}
              placeholder="Add a city to compare..."
              data-testid="input-travel-search"
              className="flex-1 bg-transparent text-sm text-foreground placeholder-foreground/30 outline-none"
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => addCity(query)}
            disabled={loading || !query.trim()}
            data-testid="button-add-city"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #8B5CF6, #6d28d9)', boxShadow: '0 0 20px rgba(139,92,246,0.3)' }}
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Add
          </motion.button>
        </div>
        {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
      </GlassCard>

      {/* Quick add from favorites/recent */}
      {(favorites.length > 0 || recentCities.length > 0) && (
        <div className="mb-6 space-y-3">
          {favorites.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 text-xs text-foreground/40 uppercase tracking-wide">
                <Star size={12} className="text-amber-400" />
                Favorites
              </div>
              <div className="flex flex-wrap gap-2">
                {favorites.map(city => (
                  <button
                    key={city}
                    onClick={() => quickAdd(city)}
                    data-testid={`button-fav-${city}`}
                    className="px-3 py-1.5 rounded-lg text-xs border border-amber-500/20 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-colors"
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
          )}
          {recentCities.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 text-xs text-foreground/40 uppercase tracking-wide">
                <Clock size={12} />
                Recent
              </div>
              <div className="flex flex-wrap gap-2">
                {recentCities.slice(0, 6).map(city => (
                  <button
                    key={city}
                    onClick={() => quickAdd(city)}
                    data-testid={`button-recent-${city}`}
                    className="px-3 py-1.5 rounded-lg text-xs border border-white/10 bg-white/[0.03] text-foreground/60 hover:bg-white/[0.08] transition-colors"
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* City cards */}
      {cities.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <MapPin size={40} className="text-violet-400/30 mx-auto mb-4" />
          <p className="text-foreground/40">Add cities above to compare weather side by side</p>
        </GlassCard>
      ) : (
        <div className="space-y-6">
          {/* Comparison Chart */}
          {cities.length >= 2 && (
            <GlassCard className="p-5">
              <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Temperature Comparison</h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={[{ time: 'Now', ...Object.fromEntries(cities.map(c => [c.city, Math.round(c.data.main.temp)])) }]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <YAxis unit="°C" stroke="rgba(255,255,255,0.3)" fontSize={11} tickLine={false} axisLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ background: 'rgba(9,9,11,0.9)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)' }} />
                  {cities.map((c, i) => (
                    <Line 
                      key={c.city}
                      type="monotone" 
                      dataKey={c.city} 
                      stroke={['#8B5CF6', '#10b981', '#f97316', '#3b82f6', '#ec4899'][i % 5]} 
                      strokeWidth={3} 
                      dot={{ r: 4, fill: '#09090b', strokeWidth: 2 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </GlassCard>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence>
              {cities.map((cw, i) => (
                <motion.div
                  key={cw.city}
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -10 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <CityCard cityW={cw} onRemove={() => removeCity(cw.city)} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
