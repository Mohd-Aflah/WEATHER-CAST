import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Loader2, X, Navigation, ArrowRight, Thermometer, Cloud, Droplets, Wind, Gauge, Star, Clock } from 'lucide-react';
import { useUnits } from '@/hooks/use-units';
import { useWeather } from '@/hooks/use-weather';
import { useWeatherStore } from '@/lib/store';
import { searchCities, fetchCurrentWeatherByCoords, type GeoResult, type CurrentWeather } from '@/lib/weather-api';
import { EarthErrorBoundary } from '@/components/EarthErrorBoundary';
import { GlassCard } from '@/components/GlassCard';
import { API_KEY_MISSING } from '@/components/Layout';
import { cn } from '@/lib/utils';

const InteractiveGlobe = lazy(() => import('@/components/InteractiveGlobe'));

interface ClickedCountry {
  name: string;
  lat: number;
  lng: number;
  weather: CurrentWeather | null;
  loading: boolean;
}

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function Stat({ icon: Icon, color, label, value }: { icon: typeof Wind; color: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 p-2 rounded-xl bg-foreground/5 border border-foreground/5">
      <Icon size={16} className={color} />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-semibold text-foreground">{value}</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const { fetchWeather, fetchByCoords, fetchByLocation, openPlace } = useWeather();
  const isLoading = useWeatherStore((s) => s.isLoading);
  const error = useWeatherStore((s) => s.error);
  const [clickedCountry, setClickedCountry] = useState<ClickedCountry | null>(null);
  const countryRequest = useRef(0);
  const debouncedQuery = useDebounced(query.trim(), 300);
  const favorites = useWeatherStore((s) => s.favorites);
  const recentCities = useWeatherStore((s) => s.recentCities);
  const inputRef = useRef<HTMLInputElement>(null);
  const u = useUnits();

  // Press "/" anywhere to jump to the search box. Other pages link here with #search.
  useEffect(() => {
    if (window.location.hash === '#search') {
      inputRef.current?.focus();
      window.history.replaceState(null, '', window.location.pathname);
    }
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(target.tagName) && !target.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const quickCities = [...new Set([...favorites, ...recentCities])].slice(0, 6);

  // Debounced, abortable city autocomplete — stale responses can't overwrite newer ones.
  useEffect(() => {
    if (debouncedQuery.length < 2 || API_KEY_MISSING) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    searchCities(debouncedQuery, controller.signal)
      .then((results) => {
        setSuggestions(results);
        setActiveIndex(-1);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSuggestions([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearching(false);
      });
    return () => controller.abort();
  }, [debouncedQuery]);

  const go = useCallback(
    async (load: () => Promise<boolean>) => {
      setSuggestions([]);
      if (await load()) setLocation('/dashboard');
    },
    [setLocation],
  );

  const selectSuggestion = (city: GeoResult) => {
    setQuery(city.name);
    void go(() => fetchByCoords(city.lat, city.lon, city.name));
  };

  const submitSearch = () => {
    const value = query.trim();
    if (!value || isLoading) return;
    const picked = suggestions[activeIndex];
    if (picked) selectSuggestion(picked);
    else void go(() => fetchWeather(value));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submitSearch();
    else if (e.key === 'Escape') setSuggestions([]);
    else if (e.key === 'ArrowDown' && suggestions.length) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp' && suggestions.length) {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    }
  };

  const handleCountryClick = useCallback(async (name: string, lat: number, lng: number) => {
    const id = ++countryRequest.current;
    setClickedCountry({ name, lat, lng, weather: null, loading: true });
    try {
      const weather = await fetchCurrentWeatherByCoords(lat, lng);
      if (id === countryRequest.current) setClickedCountry({ name, lat, lng, weather, loading: false });
    } catch {
      if (id === countryRequest.current) setClickedCountry({ name, lat, lng, weather: null, loading: false });
    }
  }, []);

  const cw = clickedCountry?.weather;

  return (
    <div className="fixed inset-0 overflow-hidden bg-background">
      {/* 3D interactive Earth */}
      <div className="absolute inset-0 z-0">
        <EarthErrorBoundary>
          <Suspense
            fallback={
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 size={40} className="animate-spin text-primary/50" />
              </div>
            }
          >
            <InteractiveGlobe onCountryClick={handleCountryClick} />
          </Suspense>
        </EarthErrorBoundary>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,hsl(var(--background)/0.6))] pointer-events-none" />
      </div>

      <div className="absolute inset-0 z-10 pointer-events-none">
        {/* Search panel */}
        <div
          className={cn(
            'absolute left-4 right-4 sm:right-auto sm:left-8 sm:w-[360px] pointer-events-auto flex flex-col gap-4',
            API_KEY_MISSING ? 'top-44 sm:top-40' : 'top-24 sm:top-28',
          )}
        >
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 px-2">
            <Cloud size={20} className="text-primary" />
            <h1 className="text-xl font-bold text-foreground tracking-wide">
              Weather<span className="text-primary">-Cast</span>
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative"
          >
            <div className="flex items-center rounded-2xl glass-panel group transition-all duration-300 hover:border-primary/50 focus-within:border-primary/60">
              <div className="pl-4 text-muted-foreground group-focus-within:text-primary transition-colors">
                {searching || isLoading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
              </div>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search global city…  ( / )"
                aria-label="Search for a city"
                autoComplete="off"
                role="combobox"
                aria-expanded={suggestions.length > 0}
                aria-controls="city-suggestions"
                aria-autocomplete="list"
                aria-activedescendant={activeIndex >= 0 ? `city-option-${activeIndex}` : undefined}
                className="flex-1 min-w-0 bg-transparent px-3 py-3 text-foreground placeholder:text-muted-foreground text-sm outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSuggestions([]);
                  }}
                  aria-label="Clear search"
                  className="pr-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X size={16} />
                </button>
              )}
              <div className="w-px h-6 bg-border mx-1" />
              <button
                type="button"
                onClick={() => void go(() => fetchByLocation())}
                disabled={isLoading}
                title="Use my location"
                aria-label="Use my location"
                className="p-3 text-muted-foreground hover:text-primary transition-colors rounded-r-2xl disabled:opacity-50"
              >
                <Navigation size={18} />
              </button>
            </div>

            <AnimatePresence>
              {suggestions.length > 0 && (
                <motion.ul
                  id="city-suggestions"
                  role="listbox"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute top-full left-0 right-0 mt-2 rounded-xl border border-border/50 overflow-hidden bg-background/95 backdrop-blur-xl shadow-xl"
                >
                  {suggestions.map((city, i) => (
                    <li key={`${city.lat},${city.lon}`} id={`city-option-${i}`} role="option" aria-selected={i === activeIndex}>
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => selectSuggestion(city)}
                        onMouseEnter={() => setActiveIndex(i)}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors border-b border-border/50',
                          i === activeIndex ? 'bg-muted' : 'hover:bg-muted',
                        )}
                      >
                        <MapPin size={14} className="text-primary shrink-0" />
                        <div className="min-w-0 truncate">
                          <span className="text-foreground text-sm font-medium">{city.name}</span>
                          {city.state && <span className="text-muted-foreground text-xs">, {city.state}</span>}
                          <span className="text-primary/80 text-xs ml-2 font-semibold bg-primary/10 px-1.5 py-0.5 rounded">{city.country}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </motion.div>

          {quickCities.length > 0 && suggestions.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-wrap gap-2"
            >
              {quickCities.map((city) => {
                const fav = favorites.includes(city);
                return (
                  <button
                    key={city}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void go(() => openPlace(city))}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs glass-panel text-foreground/80 hover:text-foreground hover:border-primary/40 transition-colors disabled:opacity-50"
                  >
                    {fav ? <Star size={11} className="text-amber-400 fill-amber-400" /> : <Clock size={11} className="text-muted-foreground" />}
                    {city.replace(/,/g, ', ')}
                  </button>
                );
              })}
            </motion.div>
          )}

          {error && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-4 py-3 rounded-xl bg-destructive/10 border border-destructive/30 text-red-500 dark:text-red-400 text-sm font-medium w-full text-center backdrop-blur-xl"
            >
              {error}
            </motion.div>
          )}
        </div>

        {/* Country info card */}
        <AnimatePresence>
          {clickedCountry && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="absolute bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 md:bottom-10 md:right-10 pointer-events-auto"
            >
              <GlassCard className="p-6 flex flex-col gap-4 sm:min-w-[320px] shadow-2xl border-primary/30 backdrop-blur-2xl bg-background/80">
                <div className="flex justify-between items-start gap-6">
                  <div className="min-w-0">
                    <h3 className="text-2xl font-bold text-foreground truncate">{clickedCountry.name}</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1 uppercase tracking-wider">
                      <MapPin size={12} className="text-primary" />
                      {cw ? `Near ${cw.name || 'centre'}` : 'Current Condition'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setClickedCountry(null)}
                    aria-label="Close"
                    className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                {clickedCountry.loading ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-3">
                    <Loader2 size={32} className="animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground">Gathering satellite data...</span>
                  </div>
                ) : cw ? (
                  <div className="flex flex-col gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                        <img
                          src={`https://openweathermap.org/img/wn/${cw.weather[0].icon}@2x.png`}
                          alt={cw.weather[0].description}
                          width={48}
                          height={48}
                          className="w-12 h-12"
                        />
                      </div>
                      <div>
                        <div className="text-4xl font-light text-foreground tracking-tighter">{u.tu(cw.main.temp)}</div>
                        <div className="text-sm font-medium text-primary capitalize">{cw.weather[0].description}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <Stat icon={Droplets} color="text-blue-400" label="Humidity" value={`${cw.main.humidity}%`} />
                      <Stat icon={Wind} color="text-teal-400" label="Wind" value={u.s(cw.wind.speed)} />
                      <Stat icon={Thermometer} color="text-orange-400" label="Feels Like" value={u.t(cw.main.feels_like)} />
                      <Stat icon={Gauge} color="text-purple-400" label="Pressure" value={`${cw.main.pressure} hPa`} />
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center text-sm text-muted-foreground">Weather data unavailable for this region.</div>
                )}

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    const { lat, lng } = clickedCountry;
                    void go(() => fetchByCoords(lat, lng, cw?.name || clickedCountry.name));
                  }}
                  className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold tracking-wide transition-all shadow-[0_0_20px_hsl(var(--primary)/0.4)] flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
                >
                  {isLoading ? <Loader2 size={16} className="animate-spin" /> : <>Explore Full Dashboard <ArrowRight size={16} /></>}
                </button>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
