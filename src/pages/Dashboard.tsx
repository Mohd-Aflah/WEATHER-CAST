import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  Droplets, Wind, Eye, Gauge, Thermometer, Cloud,
  Sunrise, Sunset, MapPin, RefreshCw, Navigation
} from 'lucide-react';
import { useWeatherStore } from '@/lib/store';
import { useWeather } from '@/hooks/use-weather';
import { GlassCard } from '@/components/GlassCard';
import { WeatherIcon, SmallWeatherIcon } from '@/components/WeatherIcon';
import {
  windDirLabel, formatTemp, getAQILabel, getAQIColor,
  getDayForecast, getSunTimes,
  type CurrentWeather, type ForecastData, type AirQualityData,
} from '@/lib/weather-api';

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color = '#8B5CF6',
}: {
  icon: typeof Wind;
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <GlassCard hover className="p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-lg" style={{ background: `${color}20` }}>
          <Icon size={14} style={{ color }} strokeWidth={1.8} />
        </div>
        <span className="text-xs text-foreground/50 font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-foreground/40">{sub}</p>}
    </GlassCard>
  );
}

function AQIGauge({ aqi }: { aqi: number }) {
  const color = getAQIColor(aqi);
  const label = getAQILabel(aqi);
  const pct = (aqi / 5) * 100;

  return (
    <GlassCard className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide">Air Quality</h3>
        <span
          className="px-2 py-0.5 rounded-full text-xs font-bold"
          style={{ background: `${color}20`, color }}
        >
          {label}
        </span>
      </div>
      <div className="text-4xl font-bold mb-3" style={{ color }}>{aqi}</div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ background: color }}
        />
      </div>
      <p className="text-xs text-foreground/40 mt-2">AQI Index (1=Good, 5=Very Poor)</p>
    </GlassCard>
  );
}

function HourlyForecast({ forecast }: { forecast: ForecastData }) {
  const items = forecast.list.slice(0, 16);
  return (
    <GlassCard className="p-6">
      <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-5">Hourly Forecast</h3>
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
        {items.map((item, i) => {
          const time = new Date(item.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          return (
            <motion.div
              key={item.dt}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="snap-start flex flex-col items-center justify-between p-4 min-w-[80px] rounded-2xl bg-white/[0.02] border border-white/[0.05] hover:bg-white/[0.06] hover:border-primary/20 transition-all gap-3"
            >
              <span className="text-xs font-medium text-foreground/60">{time}</span>
              <SmallWeatherIcon weatherId={item.weather[0].id} size={28} />
              <span className="text-base font-bold text-foreground">{formatTemp(item.main.temp)}</span>
              
              <div className="w-full flex flex-col gap-2 pt-2 border-t border-white/[0.05]">
                <div className="flex items-center justify-center gap-1.5 text-[10px] text-blue-400 font-medium h-4">
                  {item.pop > 0 && (
                    <>
                      <Droplets size={10} />
                      {Math.round(item.pop * 100)}%
                    </>
                  )}
                </div>
                <div className="flex items-center justify-center gap-1.5 text-[10px] text-foreground/50 font-medium">
                  <Navigation size={10} style={{ transform: `rotate(${item.wind.deg}deg)` }} className="text-teal-400/80" />
                  {Math.round(item.wind.speed)}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </GlassCard>
  );
}

function DailyForecast({ forecast }: { forecast: ForecastData }) {
  const days = getDayForecast(forecast);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <GlassCard className="p-5">
      <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">7-Day Forecast</h3>
      <div className="space-y-2">
        {days.map((day, i) => {
          const date = new Date(day.date);
          const name = i === 0 ? 'Today' : dayNames[date.getDay()];
          return (
            <motion.div
              key={day.date}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0"
            >
              <span className="text-sm text-foreground/60 w-12 shrink-0">{name}</span>
              <SmallWeatherIcon weatherId={day.weather.id} size={18} />
              <span className="text-xs text-foreground/40 flex-1 capitalize">{day.weather.description}</span>
              {day.pop > 0 && (
                <span className="text-xs text-blue-400 w-8 text-right">{day.pop}%</span>
              )}
              <div className="flex items-center gap-2 w-20 justify-end">
                <span className="text-xs text-foreground/40">{formatTemp(day.tempMin)}</span>
                <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden w-12">
                  <div
                    className="h-full rounded-full"
                    style={{ background: 'linear-gradient(to right, #3b82f6, #f97316)', width: '60%' }}
                  />
                </div>
                <span className="text-sm font-semibold text-foreground">{formatTemp(day.tempMax)}</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </GlassCard>
  );
}

function SunCard({ weather }: { weather: CurrentWeather }) {
  const { sunrise, sunset, goldenHourMorning, goldenHourEvening } = getSunTimes(
    weather.sys.sunrise, weather.sys.sunset
  );
  const now = Date.now() / 1000;
  const total = weather.sys.sunset - weather.sys.sunrise;
  const elapsed = now - weather.sys.sunrise;
  const pct = Math.min(100, Math.max(0, (elapsed / total) * 100));

  return (
    <GlassCard className="p-5">
      <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Sun & Golden Hour</h3>
      <div className="relative h-20 mb-4">
        {/* Arc */}
        <svg viewBox="0 0 200 60" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M 10 55 Q 100 5 190 55"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="2"
          />
          <path
            d="M 10 55 Q 100 5 190 55"
            fill="none"
            stroke="url(#sunGrad)"
            strokeWidth="2"
            strokeDasharray="200"
            strokeDashoffset={200 - (200 * pct / 100)}
          />
          <defs>
            <linearGradient id="sunGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          <circle
            cx={10 + (180 * pct / 100)}
            cy={55 - Math.sin((pct / 100) * Math.PI) * 50}
            r="5"
            fill="#fbbf24"
            filter="drop-shadow(0 0 6px #fbbf24)"
          />
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2">
          <Sunrise size={16} className="text-orange-400" />
          <div>
            <p className="text-xs text-foreground/40">Sunrise</p>
            <p className="text-sm font-semibold">{sunrise}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Sunset size={16} className="text-orange-600" />
          <div>
            <p className="text-xs text-foreground/40">Sunset</p>
            <p className="text-sm font-semibold">{sunset}</p>
          </div>
        </div>
        <div>
          <p className="text-xs text-foreground/40">Golden Hour AM</p>
          <p className="text-sm font-medium text-amber-400">{goldenHourMorning}</p>
        </div>
        <div>
          <p className="text-xs text-foreground/40">Golden Hour PM</p>
          <p className="text-sm font-medium text-amber-500">{goldenHourEvening}</p>
        </div>
      </div>
    </GlassCard>
  );
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { currentWeather, forecast, airQuality, currentCity, isLoading, error } = useWeatherStore() as {
    currentWeather: CurrentWeather | null;
    forecast: ForecastData | null;
    airQuality: AirQualityData | null;
    currentCity: string | null;
    isLoading: boolean;
    error: string | null;
  };
  const { fetchWeather } = useWeather();

  useEffect(() => {
    if (!currentWeather && !isLoading) setLocation('/');
  }, [currentWeather, isLoading, setLocation]);

  if (!currentWeather || !forecast) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-4xl font-bold text-foreground/20">No Weather Data</div>
          <button
            onClick={() => setLocation('/')}
            className="px-6 py-3 rounded-xl bg-violet-600 text-white font-semibold"
          >
            Search a City
          </button>
        </div>
      </div>
    );
  }

  const w = currentWeather;
  const aqiVal = airQuality?.list?.[0]?.main?.aqi ?? 0;

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div className="flex items-center gap-3">
          <MapPin size={18} className="text-violet-400" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {w.name}
              <span className="text-foreground/40 text-lg ml-2">{w.sys.country}</span>
            </h1>
            <p className="text-sm text-foreground/40">
              {new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>
        <button
          onClick={() => currentCity && fetchWeather(currentCity)}
          disabled={isLoading}
          data-testid="button-refresh"
          className="p-2 rounded-xl text-foreground/40 hover:text-violet-400 hover:bg-violet-500/10 transition-all"
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </motion.div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Hero weather card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <GlassCard className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            <div className="flex flex-col items-center md:items-start">
              <WeatherIcon weatherId={w.weather[0].id} size={80} />
              <p className="text-foreground/60 capitalize mt-2 text-lg">{w.weather[0].description}</p>
            </div>
            <div className="flex-1 text-center md:text-left">
              <div
                className="text-8xl md:text-9xl font-thin text-foreground"
                style={{ textShadow: '0 0 40px rgba(139,92,246,0.3)' }}
              >
                {formatTemp(w.main.temp)}C
              </div>
              <p className="text-foreground/40 mt-1">
                Feels like {formatTemp(w.main.feels_like)}C · {w.weather[0].main}
              </p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-sm text-foreground/40">
                H: <span className="text-foreground font-semibold">{formatTemp(w.main.temp_max)}C</span>
              </p>
              <p className="text-sm text-foreground/40">
                L: <span className="text-foreground font-semibold">{formatTemp(w.main.temp_min)}C</span>
              </p>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <StatCard
          icon={Droplets} label="Humidity"
          value={`${w.main.humidity}%`}
          color="#3b82f6"
        />
        <StatCard
          icon={Wind} label="Wind"
          value={`${Math.round(w.wind.speed)} m/s`}
          sub={windDirLabel(w.wind.deg)}
          color="#22c55e"
        />
        <StatCard
          icon={Gauge} label="Pressure"
          value={`${w.main.pressure}`}
          sub="hPa"
          color="#f97316"
        />
        <StatCard
          icon={Eye} label="Visibility"
          value={`${(w.visibility / 1000).toFixed(1)} km`}
          color="#a78bfa"
        />
        <StatCard
          icon={Thermometer} label="Dew Point"
          value={formatTemp(w.main.temp - ((100 - w.main.humidity) / 5)) + 'C'}
          color="#fb7185"
        />
        <StatCard
          icon={Cloud} label="Clouds"
          value={`${w.clouds.all}%`}
          color="#94a3b8"
        />
      </div>

      {/* Hourly forecast */}
      <div className="mb-6">
        <HourlyForecast forecast={forecast} />
      </div>

      {/* Bottom grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DailyForecast forecast={forecast} />
        <div className="space-y-4">
          {airQuality && <AQIGauge aqi={aqiVal} />}
          {airQuality && (
            <GlassCard className="p-5">
              <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Pollutant Breakdown</h3>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(airQuality.list[0].components).slice(0, 6).map(([key, val]) => (
                  <div key={key} className="flex flex-col p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                    <span className="text-[11px] text-foreground/40 uppercase mb-1 font-medium tracking-wider">{key.replace('_', '.')}</span>
                    <div className="flex items-end gap-1">
                      <span className="text-lg font-bold text-foreground">{(val as number).toFixed(1)}</span>
                      <span className="text-[9px] text-foreground/30 mb-1">μg/m³</span>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>
        <SunCard weather={w} />
      </div>
    </div>
  );
}
