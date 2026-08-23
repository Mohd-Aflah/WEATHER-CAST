import { useState, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Loader2, X, Navigation, ArrowRight, Thermometer, Cloud, Droplets, Wind, Gauge, ArrowUp, ArrowDown, Eye } from 'lucide-react';
import { useWeather } from '@/hooks/use-weather';
import { useWeatherStore } from '@/lib/store';
import { searchCities, fetchCurrentWeather, type GeoResult, type CurrentWeather } from '@/lib/weather-api';
import { lazy, Suspense } from 'react';

const InteractiveGlobe = lazy(() => import('@/components/InteractiveGlobe'));
import { EarthErrorBoundary } from '@/components/EarthErrorBoundary';
import { LoadingScreen } from '@/components/LoadingScreen';
import { GlassCard } from '@/components/GlassCard';

export default function Home() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const { fetchWeather, fetchByLocation } = useWeather();
  const { isLoading, error } = useWeatherStore();

  const [clickedCountry, setClickedCountry] = useState<{
    name: string;
    weather: CurrentWeather | null;
    loading: boolean;
  } | null>(null);

  const handleSearch = useCallback(async (city: string) => {
    setSuggestions([]);
    setQuery(city);
    await fetchWeather(city);
    setLocation('/dashboard');
  }, [fetchWeather, setLocation]);

  const handleQueryChange = async (val: string) => {
    setQuery(val);
    if (val.length < 2) { setSuggestions([]); return; }
    setSearching(true);
    try {
      const results = await searchCities(val);
      setSuggestions(results.slice(0, 5));
    } catch {
      setSuggestions([]);
    } finally {
      setSearching(false);
    }
  };

  const handleGeolocate = async () => {
    await fetchByLocation();
    setLocation('/dashboard');
  };

  const handleCountryClick = async (countryName: string, _lat: number, _lng: number) => {
    setClickedCountry({ name: countryName, weather: null, loading: true });
    try {
      // Use the name for a more accurate country-level/capital result than an arbitrary centroid
      const data = await fetchCurrentWeather(countryName);
      setClickedCountry({ name: countryName, weather: data, loading: false });
    } catch {
      setClickedCountry({ name: countryName, weather: null, loading: false });
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-background">
      {/* 3D Interactive Earth Background */}
      <div className="absolute inset-0 z-0">
        <EarthErrorBoundary>
          <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center"><Loader2 size={40} className="animate-spin text-primary/50" /></div>}>
            <InteractiveGlobe onCountryClick={handleCountryClick} />
          </Suspense>
        </EarthErrorBoundary>
        {/* Very subtle vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-transparent to-background/50 pointer-events-none" />
      </div>

      {/* Floating UI Elements */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        
        {/* Top Left Minimal Search Panel */}
        <div className="absolute top-6 left-4 sm:left-8 w-full max-w-[360px] pointer-events-auto flex flex-col gap-4">
          
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 px-2"
          >
            <Cloud size={20} className="text-primary" />
            <h1 className="text-xl font-bold text-foreground tracking-wide">Weather<span className="text-primary">-Cast</span></h1>
          </motion.div>

          {/* Search Bar */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative"
          >
            <div
              className="flex items-center rounded-2xl glass-panel group transition-all duration-300 hover:border-primary/50"
            >
              <div className="pl-4 text-muted-foreground group-focus-within:text-primary transition-colors">
                {searching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
              </div>
              <input
                type="text"
                value={query}
                onChange={e => handleQueryChange(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && query && handleSearch(query)}
                placeholder="Search global city..."
                className="flex-1 bg-transparent px-3 py-3 text-foreground placeholder-muted-foreground text-sm outline-none"
              />
              {query && (
                <button
                  onClick={() => { setQuery(''); setSuggestions([]); }}
                  className="pr-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X size={16} />
                </button>
              )}
              <div className="w-[1px] h-6 bg-border mx-1" />
              <button
                onClick={handleGeolocate}
                title="Detect exact location"
                className="p-3 text-muted-foreground hover:text-primary transition-colors rounded-r-2xl"
              >
                <Navigation size={18} />
              </button>
            </div>

            {/* Suggestions Dropdown */}
            <AnimatePresence>
              {suggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute top-full left-0 right-0 mt-2 rounded-xl border border-border/50 overflow-hidden bg-background/95 backdrop-blur-xl shadow-xl"
                >
                  {suggestions.map((city, i) => (
                    <button
                      key={`${city.name}-${i}`}
                      onClick={() => handleSearch(`${city.name},${city.country}`)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted transition-all border-b border-border/50 last:border-0"
                    >
                      <MapPin size={14} className="text-primary shrink-0" />
                      <div>
                        <span className="text-foreground text-sm font-medium">{city.name}</span>
                        {city.state && <span className="text-muted-foreground text-xs">, {city.state}</span>}
                        <span className="text-primary/80 text-xs ml-2 font-semibold bg-primary/10 px-1.5 py-0.5 rounded">{city.country}</span>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-4 py-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium w-full text-center"
            >
              {error}
            </motion.div>
          )}
        </div>

        {/* Floating Country Info Card */}
        <AnimatePresence>
          {clickedCountry && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="absolute bottom-6 right-6 md:bottom-10 md:right-10 pointer-events-auto"
            >
              <GlassCard className="p-6 flex flex-col gap-4 min-w-[320px] shadow-2xl border-primary/30 backdrop-blur-2xl bg-background/80">
                <div className="flex justify-between items-start gap-6">
                  <div>
                    <h3 className="text-2xl font-bold text-foreground">{clickedCountry.name}</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1 uppercase tracking-wider">
                      <MapPin size={12} className="text-primary" /> Current Condition
                    </p>
                  </div>
                  <button 
                    onClick={() => setClickedCountry(null)}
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
                ) : clickedCountry.weather ? (
                  <div className="flex flex-col gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                        <img 
                          src={`https://openweathermap.org/img/wn/${clickedCountry.weather.weather[0].icon}@2x.png`} 
                          alt={clickedCountry.weather.weather[0].description}
                          className="w-12 h-12"
                        />
                      </div>
                      <div>
                        <div className="text-4xl font-light text-foreground tracking-tighter">
                          {Math.round(clickedCountry.weather.main.temp)}°C
                        </div>
                        <div className="text-sm font-medium text-primary capitalize">
                          {clickedCountry.weather.weather[0].description}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-white/5 border border-white/5">
                        <Droplets size={16} className="text-blue-400" />
                        <div>
                          <p className="text-xs text-muted-foreground">Humidity</p>
                          <p className="font-semibold text-foreground">{clickedCountry.weather.main.humidity}%</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-white/5 border border-white/5">
                        <Wind size={16} className="text-teal-400" />
                        <div>
                          <p className="text-xs text-muted-foreground">Wind</p>
                          <p className="font-semibold text-foreground">{clickedCountry.weather.wind.speed} m/s</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-white/5 border border-white/5">
                        <Thermometer size={16} className="text-orange-400" />
                        <div>
                          <p className="text-xs text-muted-foreground">Feels Like</p>
                          <p className="font-semibold text-foreground">{Math.round(clickedCountry.weather.main.feels_like)}°</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-white/5 border border-white/5">
                        <Gauge size={16} className="text-purple-400" />
                        <div>
                          <p className="text-xs text-muted-foreground">Pressure</p>
                          <p className="font-semibold text-foreground">{clickedCountry.weather.main.pressure} hPa</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    Weather data unavailable for this region.
                  </div>
                )}

                <button
                  onClick={() => handleSearch(clickedCountry.name)}
                  className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold tracking-wide transition-all shadow-[0_0_20px_rgba(var(--primary),0.4)] flex items-center justify-center gap-2 mt-2"
                >
                  Explore Full Dashboard <ArrowRight size={16} />
                </button>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
