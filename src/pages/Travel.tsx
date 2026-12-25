import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Plus, X, Star, Clock, Loader2, Search, ArrowRight, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useWeatherStore } from '@/lib/store';
import { useWeather } from '@/hooks/use-weather';
import { useUnits } from '@/hooks/use-units';
import { useChartColors } from '@/lib/theme-provider';
import { GlassCard } from '@/components/GlassCard';
import { PageTitle, SectionTitle } from '@/components/PageState';
import { SmallWeatherIcon } from '@/components/WeatherIcon';
import { fetchCurrentWeather, formatCityTime, placeKey, type CurrentWeather } from '@/lib/weather-api';

interface CityWeather {
  /** Canonical "Name,CC" key — also what's persisted. */
  key: string;
  data: CurrentWeather;
}

const keyOf = (w: CurrentWeather) => placeKey(w.name, w.sys.country);

function CityCard({ cityW, onRemove, onOpen }: { cityW: CityWeather; onRemove: () => void; onOpen: () => void }) {
  const isFav = useWeatherStore((s) => s.favorites.includes(cityW.key));
  const toggleFavorite = useWeatherStore((s) => s.toggleFavorite);
  const u = useUnits();
  const w = cityW.data;

  return (
    <GlassCard hover className="p-5 group">
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${w.name}`}
        className="absolute top-3 right-3 p-1 rounded-lg text-foreground/60 hover:text-foreground/80 hover:bg-foreground/5 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-all"
      >
        <X size={14} />
      </button>
      <div className="flex items-start justify-between mb-4 pr-6">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <MapPin size={12} className="text-primary shrink-0" />
            <span className="font-semibold text-foreground truncate">{w.name}</span>
            <span className="text-foreground/60 text-xs">{w.sys.country}</span>
          </div>
          <p className="text-xs text-foreground/60 capitalize">
            {w.weather[0].description} · {formatCityTime(Math.floor(Date.now() / 1000), w.timezone)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => toggleFavorite(cityW.key)}
          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
          className="p-1 rounded-lg transition-colors"
        >
          <Star size={14} className={isFav ? 'text-amber-400 fill-amber-400' : 'text-foreground/60 hover:text-amber-400'} />
        </button>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <SmallWeatherIcon weatherId={w.weather[0].id} icon={w.weather[0].icon} size={32} />
        <div className="text-4xl font-thin text-foreground" style={{ textShadow: '0 0 20px rgba(139,92,246,0.3)' }}>
          {u.tu(w.main.temp)}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs mb-4">
        {[
          ['Humidity', `${w.main.humidity}%`, 'text-blue-400'],
          ['Wind', u.s(w.wind.speed), 'text-green-500'],
          ['Feels like', u.tu(w.main.feels_like), 'text-foreground/60'],
          ['Clouds', `${w.clouds.all}%`, 'text-foreground/60'],
        ].map(([label, value, color]) => (
          <div key={label} className="flex items-center gap-1">
            <span className={color}>{label}</span>
            <span className="ml-auto text-foreground font-medium">{value}</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
      >
        Open dashboard <ArrowRight size={12} />
      </button>
    </GlassCard>
  );
}

const SERIES_COLORS = ['#8B5CF6', '#f97316', '#3b82f6'];

export default function Travel() {
  const [, setLocation] = useLocation();
  const [cities, setCities] = useState<CityWeather[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const favorites = useWeatherStore((s) => s.favorites);
  const recentCities = useWeatherStore((s) => s.recentCities);
  const setTravelCities = useWeatherStore((s) => s.setTravelCities);
  const { fetchByCoords } = useWeather();
  const u = useUnits();
  const colors = useChartColors();
  const restored = useRef(false);
  const [ready, setReady] = useState(false);
  /** Saved cities that couldn't be loaded (offline, rate limit) — kept so they're never lost. */
  const [failed, setFailed] = useState<string[]>([]);

  const loadAll = async (keys: string[]) => {
    if (!keys.length) return;
    setLoading(true);
    const results = await Promise.allSettled(keys.map((k) => fetchCurrentWeather(k)));
    // Keep showing older data for cities that failed to refresh.
    setCities((prev) => {
      const merged = keys.flatMap((k, i) => {
        const r = results[i];
        return r.status === 'fulfilled' ? [{ key: keyOf(r.value), data: r.value }] : prev.filter((c) => c.key === k);
      });
      return merged.filter((c, i) => merged.findIndex((o) => o.key === c.key) === i);
    });
    setFailed(keys.filter((_, i) => {
      const r = results[i];
      return r.status === 'rejected' && !String(r.reason).includes('City not found');
    }));
    setLoading(false);
  };

  // Restore the saved comparison list once, fetching all cities in parallel.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    void loadAll(useWeatherStore.getState().travelCities).finally(() => setReady(true));
  }, []);

  // Persist the list whenever it changes — only once the saved list has been restored.
  useEffect(() => {
    if (ready) setTravelCities([...new Set([...cities.map((c) => c.key), ...failed])]);
  }, [cities, failed, ready, setTravelCities]);

  const addCity = async (raw: string) => {
    const city = raw.trim();
    if (!city || loading) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchCurrentWeather(city);
      if (cities.some((c) => c.data.id === data.id)) {
        setError(`${data.name} is already in your list`);
      } else {
        setCities((prev) => [...prev, { key: keyOf(data), data }]);
        setFailed((prev) => prev.filter((k) => k !== city && k !== keyOf(data)));
        setQuery('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'City not found');
    } finally {
      setLoading(false);
    }
  };

  const removeCity = (key: string) => {
    setCities((prev) => prev.filter((c) => c.key !== key));
    setFailed((prev) => prev.filter((k) => k !== key));
  };

  const openCity = async (c: CityWeather) => {
    if (await fetchByCoords(c.data.coord.lat, c.data.coord.lon, c.data.name)) setLocation('/dashboard');
  };

  const chips = (list: string[]) => list.filter((k) => !cities.some((c) => c.key.toLowerCase() === k.toLowerCase()));
  const favChips = chips(favorites);
  const recentChips = chips(recentCities).filter((k) => !favorites.includes(k)).slice(0, 6);

  const chartData = cities.map((c) => ({
    city: c.data.name,
    Temp: Math.round(u.temp(c.data.main.temp)),
    'Feels like': Math.round(u.temp(c.data.main.feels_like)),
    'Humidity %': c.data.main.humidity,
  }));

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <PageTitle title="Multi-City Travel" subtitle={cities.length ? `${cities.length} cities` : undefined} />

      <GlassCard className="p-4 mb-6">
        <form
          className="flex gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void addCity(query);
          }}
        >
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-foreground/[0.03] border border-foreground/10 focus-within:border-primary/50">
            <Search size={16} className="text-foreground/60" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Add a city to compare..."
              aria-label="City to add"
              data-testid="input-travel-search"
              className="flex-1 min-w-0 bg-transparent text-sm text-foreground placeholder:text-foreground/60 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            data-testid="button-add-city"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-transform hover:scale-[1.04] active:scale-95"
            style={{ background: 'linear-gradient(135deg, #8B5CF6, #6d28d9)', boxShadow: '0 0 20px rgba(139,92,246,0.3)' }}
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Add
          </button>
          {(cities.length > 0 || failed.length > 0) && (
            <button
              type="button"
              onClick={() => void loadAll([...new Set([...cities.map((c) => c.key), ...failed])])}
              disabled={loading}
              aria-label="Refresh all"
              title="Refresh all"
              className="p-2 rounded-xl text-foreground/60 hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          )}
        </form>
        {error && <p role="alert" className="text-red-500 dark:text-red-400 text-xs mt-2">{error}</p>}
        {failed.length > 0 && !loading && (
          <p role="status" className="text-amber-600 dark:text-amber-400 text-xs mt-2">
            Couldn't update {failed.map((k) => k.replace(/,/g, ', ')).join('; ')}. They're still saved — press refresh to try again.
          </p>
        )}
      </GlassCard>

      {(favChips.length > 0 || recentChips.length > 0) && (
        <div className="mb-6 space-y-3">
          {[
            { title: 'Favorites', icon: <Star size={12} className="text-amber-400" />, list: favChips, cls: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300 hover:bg-amber-500/20' },
            { title: 'Recent', icon: <Clock size={12} />, list: recentChips, cls: 'border-foreground/10 bg-foreground/[0.03] text-foreground/60 hover:bg-foreground/[0.08]' },
          ].map(({ title, icon, list, cls }) =>
            list.length ? (
              <div key={title}>
                <div className="flex items-center gap-2 mb-2 text-xs text-foreground/60 uppercase tracking-wide">
                  {icon} {title}
                </div>
                <div className="flex flex-wrap gap-2">
                  {list.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => void addCity(city)}
                      disabled={loading}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors disabled:opacity-50 ${cls}`}
                    >
                      + {city.replace(/,/g, ', ')}
                    </button>
                  ))}
                </div>
              </div>
            ) : null,
          )}
        </div>
      )}

      {cities.length === 0 ? (
        <GlassCard className="p-12 text-center">
          {loading ? (
            <Loader2 size={32} className="animate-spin text-primary mx-auto" />
          ) : (
            <>
              <MapPin size={40} className="text-primary/30 mx-auto mb-4" />
              <p className="text-foreground/60">Add cities above to compare weather side by side. Your list is saved.</p>
            </>
          )}
        </GlassCard>
      ) : (
        <div className="space-y-6">
          {cities.length >= 2 && (
            <GlassCard className="p-5">
              <SectionTitle>Comparison ({u.tempUnit})</SectionTitle>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
                  <XAxis dataKey="city" tick={{ fill: colors.text, fontSize: 11 }} axisLine={{ stroke: colors.axis }} tickLine={false} />
                  <YAxis tick={{ fill: colors.text, fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
                  <Tooltip
                    cursor={{ fill: colors.grid }}
                    contentStyle={{ background: colors.tooltipBg, border: `1px solid ${colors.axis}`, borderRadius: 12, color: colors.tooltipText }}
                    labelStyle={{ color: colors.tooltipText, fontWeight: 600 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: colors.text }} />
                  {['Temp', 'Feels like', 'Humidity %'].map((k, i) => (
                    <Bar key={k} dataKey={k} fill={SERIES_COLORS[i]} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </GlassCard>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence initial={false}>
              {cities.map((cw) => (
                <motion.div
                  key={cw.key}
                  layout
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <CityCard cityW={cw} onRemove={() => removeCity(cw.key)} onOpen={() => void openCity(cw)} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

    </div>
  );
}
