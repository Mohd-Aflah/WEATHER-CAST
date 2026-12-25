import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Droplets, Wind, Eye, Gauge, Thermometer, Cloud, Star, AlertTriangle, CheckCircle2,
  Sunrise, Sunset, MapPin, RefreshCw, Navigation, Umbrella, Flame, Snowflake, Zap, Share2, Check,
} from 'lucide-react';
import { useWeatherStore } from '@/lib/store';
import { useWeather } from '@/hooks/use-weather';
import { useUnits } from '@/hooks/use-units';
import { useNow } from '@/hooks/use-now';
import { GlassCard } from '@/components/GlassCard';
import { NoWeatherData, SectionTitle } from '@/components/PageState';
import { WeatherIcon, SmallWeatherIcon } from '@/components/WeatherIcon';
import { getSunEvents, polarState } from '@/lib/astro';
import { buildShareUrl } from '@/lib/share';
import {
  windDirLabel, getAQILabel, getAQIColor, getDayForecast, formatCityTime, dewPoint,
  cityDate, next24hRange, placeKey, placeName, upcoming,
  type CurrentWeather, type ForecastData, type AirQualityData,
} from '@/lib/weather-api';

function StatCard({ icon: Icon, label, value, sub, color = '#8B5CF6' }: {
  icon: typeof Wind; label: string; value: string; sub?: string; color?: string;
}) {
  return (
    <GlassCard hover className="p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-lg" style={{ background: `${color}20` }}>
          <Icon size={14} style={{ color }} strokeWidth={1.8} />
        </div>
        <span className="text-xs text-foreground/60 font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-foreground/60">{sub}</p>}
    </GlassCard>
  );
}

function AQIGauge({ aqi }: { aqi: number }) {
  const color = getAQIColor(aqi);
  return (
    <GlassCard className="p-5">
      <div className="flex items-center justify-between mb-4">
        <SectionTitle className="">Air Quality</SectionTitle>
        <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: `${color}20`, color }}>
          {getAQILabel(aqi)}
        </span>
      </div>
      <div className="text-4xl font-bold mb-3" style={{ color }}>{aqi}</div>
      <div className="h-2 rounded-full bg-foreground/10 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${(aqi / 5) * 100}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ background: color }}
        />
      </div>
      <p className="text-xs text-foreground/60 mt-2">AQI Index (1 = Good, 5 = Very Poor)</p>
    </GlassCard>
  );
}

const POLLUTANTS: { key: keyof AirQualityData['list'][number]['components']; label: string }[] = [
  { key: 'pm2_5', label: 'PM2.5' },
  { key: 'pm10', label: 'PM10' },
  { key: 'o3', label: 'O₃' },
  { key: 'no2', label: 'NO₂' },
  { key: 'so2', label: 'SO₂' },
  { key: 'co', label: 'CO' },
];

function Pollutants({ airQuality }: { airQuality: AirQualityData }) {
  const c = airQuality.list[0]?.components;
  if (!c) return null;
  return (
    <GlassCard className="p-5">
      <SectionTitle>Pollutant Breakdown</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        {POLLUTANTS.map(({ key, label }) => (
          <div key={key} className="flex flex-col p-3 rounded-xl bg-foreground/[0.03] border border-foreground/[0.06]">
            <span className="text-[11px] text-foreground/60 mb-1 font-medium tracking-wider">{label}</span>
            <div className="flex items-end gap-1">
              <span className="text-lg font-bold text-foreground">{c[key].toFixed(1)}</span>
              <span className="text-[11px] text-foreground/60 mb-1">μg/m³</span>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

function HourlyForecast({ forecast, now }: { forecast: ForecastData; now: number }) {
  const u = useUnits();
  const tz = forecast.city.timezone;
  return (
    <GlassCard className="p-6">
      <SectionTitle className="mb-5">Next 48 Hours</SectionTitle>
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
        {upcoming(forecast, now).slice(0, 16).map((item, i) => (
          <motion.div
            key={item.dt}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="snap-start flex flex-col items-center justify-between p-4 min-w-[92px] rounded-2xl bg-foreground/[0.02] border border-foreground/[0.06] hover:bg-foreground/[0.06] hover:border-primary/20 transition-colors gap-3"
          >
            <span className="text-[11px] uppercase text-foreground/60">{formatCityTime(item.dt, tz, { weekday: 'short' })}</span>
            <span className="text-xs font-medium text-foreground/60 -mt-2 whitespace-nowrap">{formatCityTime(item.dt, tz)}</span>
            <SmallWeatherIcon weatherId={item.weather[0].id} icon={item.weather[0].icon} size={28} />
            <span className="text-base font-bold text-foreground">{u.t(item.main.temp)}</span>
            <div className="w-full flex flex-col gap-2 pt-2 border-t border-foreground/[0.06]">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-blue-400 font-medium h-4">
                {item.pop > 0 && <><Droplets size={10} />{Math.round(item.pop * 100)}%</>}
              </div>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-foreground/60 font-medium" title={`Wind from ${windDirLabel(item.wind.deg)}`}>
                {/* Arrow points where the wind blows to (meteorological degrees are "from") */}
                <Navigation size={10} style={{ transform: `rotate(${item.wind.deg + 180 - 45}deg)` }} className="text-teal-400/80" />
                {Math.round(u.speed(item.wind.speed))}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}

function DailyForecast({ forecast, now }: { forecast: ForecastData; now: number }) {
  const u = useUnits();
  const today = cityDate(now / 1000, forecast.city.timezone);
  const days = useMemo(() => getDayForecast(forecast).filter((d) => d.date >= today), [forecast, today]);
  const lo = Math.min(...days.map((d) => d.tempMin));
  const hi = Math.max(...days.map((d) => d.tempMax));
  const span = Math.max(1, hi - lo);

  return (
    <GlassCard className="p-5">
      <SectionTitle>{days.length}-Day Forecast</SectionTitle>
      <div className="space-y-2">
        {days.map((day, i) => (
          <motion.div
            key={day.date}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            className="flex items-center gap-3 py-2 border-b border-foreground/5 last:border-0"
          >
            <span className="text-sm text-foreground/60 w-12 shrink-0">{day.date === today ? 'Today' : day.weekday}</span>
            <SmallWeatherIcon weatherId={day.weather.id} size={18} />
            <span className="text-xs text-foreground/60 flex-1 capitalize truncate"><span className="md:hidden xl:inline">{day.weather.description}</span></span>
            <span className="text-xs text-blue-400 w-8 text-right">{day.pop > 0 ? `${day.pop}%` : ''}</span>
            <div className="flex items-center gap-2 w-28 justify-end">
              <span className="text-xs text-foreground/60 w-7 text-right">{u.t(day.tempMin)}</span>
              {/* Bar shows this day's range relative to the whole forecast period */}
              <div className="relative flex-1 h-1 rounded-full bg-foreground/10">
                <div
                  className="absolute h-full rounded-full"
                  style={{
                    left: `${((day.tempMin - lo) / span) * 100}%`,
                    width: `${Math.max(6, ((day.tempMax - day.tempMin) / span) * 100)}%`,
                    background: 'linear-gradient(to right, #3b82f6, #f97316)',
                  }}
                />
              </div>
              <span className="text-sm font-semibold text-foreground w-7">{u.t(day.tempMax)}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}

function SunCard({ weather, now }: { weather: CurrentWeather; now: number }) {
  const { sunrise, sunset } = weather.sys;
  const tz = weather.timezone;
  const { lat, lon } = weather.coord;
  const polar = polarState(sunrise, sunset, now, lat, lon);
  if (polar) {
    return (
      <GlassCard className="p-5">
        <SectionTitle>Sun & Golden Hour</SectionTitle>
        <p className="font-semibold">{polar === 'day' ? 'Midnight sun' : 'Polar night'}</p>
        <p className="text-sm text-foreground/60 mt-1">
          {polar === 'day' ? "The sun doesn't set here today." : "The sun doesn't rise here today."}
        </p>
      </GlassCard>
    );
  }
  const ev = getSunEvents(sunrise * 1000 + 6 * 3_600_000, lat, lon);
  const t = Math.min(1, Math.max(0, (now / 1000 - sunrise) / (sunset - sunrise)));
  const fmt = (ts: number | null) => (ts === null ? '—' : formatCityTime(ts, tz));

  return (
    <GlassCard className="p-5">
      <SectionTitle>Sun & Golden Hour</SectionTitle>
      <div className="relative h-20 mb-4">
        <svg viewBox="0 0 200 60" className="w-full h-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="sunGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          <path d="M 10 55 Q 100 5 190 55" fill="none" className="stroke-foreground/10" strokeWidth="2" />
          <path
            d="M 10 55 Q 100 5 190 55"
            fill="none"
            stroke="url(#sunGrad)"
            strokeWidth="2"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - t}
          />
          {/* Point on the quadratic Bézier: x is linear in t, y = 55 − 100·t·(1−t) */}
          <circle cx={10 + 180 * t} cy={55 - 100 * t * (1 - t)} r="5" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 6px #fbbf24)' }} />
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2">
          <Sunrise size={16} className="text-orange-400" />
          <div>
            <p className="text-xs text-foreground/60">Sunrise</p>
            <p className="text-sm font-semibold">{fmt(sunrise)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Sunset size={16} className="text-orange-600" />
          <div>
            <p className="text-xs text-foreground/60">Sunset</p>
            <p className="text-sm font-semibold">{fmt(sunset)}</p>
          </div>
        </div>
        <div>
          <p className="text-xs text-foreground/60">Golden Hour AM</p>
          <p className="text-sm font-medium text-amber-500">{fmt(sunrise)} – {fmt(ev.goldenEnd)}</p>
        </div>
        <div>
          <p className="text-xs text-foreground/60">Golden Hour PM</p>
          <p className="text-sm font-medium text-amber-500">{fmt(ev.goldenStart)} – {fmt(sunset)}</p>
        </div>
      </div>
    </GlassCard>
  );
}

interface Alert {
  icon: typeof Wind;
  color: string;
  text: string;
}

/** Plain-language heads-ups derived from the next 24 hours of forecast. */
function buildAlerts(forecast: ForecastData, u: ReturnType<typeof useUnits>, now: number): Alert[] {
  const next = upcoming(forecast, now).slice(0, 8);
  if (!next.length) return [];
  const tz = forecast.city.timezone;
  const alerts: Alert[] = [];

  const storm = next.find((i) => i.weather[0].id >= 200 && i.weather[0].id < 300);
  if (storm) alerts.push({ icon: Zap, color: '#facc15', text: `Thunderstorms possible around ${formatCityTime(storm.dt, tz)}` });

  const wet = next.find((i) => i.pop >= 0.5 && i.weather[0].id < 600);
  if (wet && !storm) alerts.push({ icon: Umbrella, color: '#3b82f6', text: `Rain likely from ${formatCityTime(wet.dt, tz)} (${Math.round(wet.pop * 100)}% chance)` });

  const snow = next.find((i) => i.weather[0].id >= 600 && i.weather[0].id < 700);
  if (snow) alerts.push({ icon: Snowflake, color: '#bfdbfe', text: `Snow expected around ${formatCityTime(snow.dt, tz)}` });

  const maxWind = Math.max(...next.map((i) => i.wind.speed));
  if (maxWind >= 10) alerts.push({ icon: Wind, color: '#22c55e', text: `Strong winds up to ${u.s(maxWind)}` });

  const maxT = Math.max(...next.map((i) => i.main.feels_like));
  const minT = Math.min(...next.map((i) => i.main.feels_like));
  if (maxT >= 35) alerts.push({ icon: Flame, color: '#ef4444', text: `Heat: feels like up to ${u.tu(maxT)} — stay hydrated` });
  if (minT <= -5) alerts.push({ icon: Thermometer, color: '#60a5fa', text: `Cold: feels like down to ${u.tu(minT)}` });

  return alerts;
}

function AlertsCard({ forecast, now }: { forecast: ForecastData; now: number }) {
  const u = useUnits();
  const alerts = buildAlerts(forecast, u, now);
  return (
    <GlassCard className="p-5 mb-6">
      <SectionTitle className="mb-3">Next 24 Hours</SectionTitle>
      {alerts.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-foreground/70">
          <CheckCircle2 size={16} className="text-green-500" /> No significant weather expected.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {alerts.map((a) => (
            <li
              key={a.text}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm border"
              style={{ background: `${a.color}14`, borderColor: `${a.color}40` }}
            >
              <a.icon size={15} style={{ color: a.color }} />
              <span className="text-foreground/80">{a.text}</span>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}

function ShareButton({ lat, lon, city }: { lat: number; lon: number; city: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = buildShareUrl(window.location.origin, { lat, lon, city });
    try {
      // Phones and tablets get the native share sheet; elsewhere the link is copied.
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: `Weather in ${city}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') window.prompt('Copy this link:', url);
    }
  };
  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label="Share this location"
      title={copied ? 'Link copied' : 'Share this location'}
      className="p-2 rounded-xl text-foreground/60 hover:text-primary hover:bg-primary/10 transition-all flex items-center gap-1.5"
    >
      {copied ? <Check size={16} className="text-green-500" /> : <Share2 size={16} />}
      <span role="status" className="text-xs text-green-600 dark:text-green-400">{copied ? 'Link copied' : ''}</span>
    </button>
  );
}

export default function Dashboard() {
  const w = useWeatherStore((s) => s.currentWeather);
  const forecast = useWeatherStore((s) => s.forecast);
  const airQuality = useWeatherStore((s) => s.airQuality);
  const currentCity = useWeatherStore((s) => s.currentCity);
  const coords = useWeatherStore((s) => s.coords);
  const isLoading = useWeatherStore((s) => s.isLoading);
  const error = useWeatherStore((s) => s.error);
  const lastUpdated = useWeatherStore((s) => s.lastUpdated);
  const favorites = useWeatherStore((s) => s.favorites);
  const toggleFavorite = useWeatherStore((s) => s.toggleFavorite);
  const { fetchByCoords, openPlace } = useWeather();
  const u = useUnits();
  const now = useNow();

  const refresh = () => {
    if (coords) void fetchByCoords(coords.lat, coords.lon, currentCity ?? undefined);
  };

  if (!w || !forecast) return <NoWeatherData />;

  const aqiVal = airQuality?.list?.[0]?.main?.aqi;
  const favKey = placeKey(currentCity ?? w.name, w.sys.country);
  const range = next24hRange(w, forecast, now);
  const otherFavorites = favorites.filter((f) => f !== favKey);
  const isFav = favorites.includes(favKey);
  const minutesAgo = lastUpdated ? Math.floor((now - lastUpdated) / 60_000) : null;

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <MapPin size={18} className="text-primary shrink-0" />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-foreground truncate">
              {currentCity ?? w.name}
              <span className="text-foreground/60 text-lg ml-2">{w.sys.country}</span>
            </h1>
            <p className="text-sm text-foreground/60">
              {formatCityTime(Math.floor(now / 1000), w.timezone, { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              {' '}local time
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {minutesAgo !== null && (
            <span className="hidden sm:inline text-xs text-foreground/60 mr-2">
              Updated {minutesAgo < 1 ? 'just now' : minutesAgo < 60 ? `${minutesAgo} min ago` : `${Math.floor(minutesAgo / 60)} h ago`}
            </span>
          )}
          <ShareButton lat={coords?.lat ?? w.coord.lat} lon={coords?.lon ?? w.coord.lon} city={currentCity ?? w.name} />
          <button
            type="button"
            onClick={() => toggleFavorite(favKey)}
            aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
            title={isFav ? 'Remove from favorites' : 'Add to favorites'}
            className="p-2 rounded-xl text-foreground/60 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
          >
            <Star size={16} className={isFav ? 'text-amber-400 fill-amber-400' : ''} />
          </button>
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            aria-label="Refresh"
            title="Refresh"
            data-testid="button-refresh"
            className="p-2 rounded-xl text-foreground/60 hover:text-primary hover:bg-primary/10 transition-all disabled:opacity-50"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </motion.div>

      {otherFavorites.length > 0 && (
        <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide" role="group" aria-label="Favorite cities">
          {otherFavorites.map((f) => (
            <button
              key={f}
              type="button"
              disabled={isLoading}
              onClick={() => void openPlace(f)}
              title={f.replace(/,/g, ', ')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap glass-panel text-foreground/80 hover:text-foreground hover:border-primary/40 transition-colors disabled:opacity-50"
            >
              <Star size={11} className="text-amber-400 fill-amber-400" /> {placeName(f)}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-300 text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="mb-6">
        <GlassCard className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            <div className="flex flex-col items-center md:items-start">
              <WeatherIcon weatherId={w.weather[0].id} icon={w.weather[0].icon} size={80} />
              <p className="text-foreground/60 capitalize mt-2 text-lg">{w.weather[0].description}</p>
            </div>
            <div className="flex-1 text-center md:text-left">
              <div className="text-8xl md:text-9xl font-thin text-foreground" style={{ textShadow: '0 0 40px rgba(139,92,246,0.3)' }}>
                {u.tu(w.main.temp)}
              </div>
              <p className="text-foreground/60 mt-1">
                Feels like {u.tu(w.main.feels_like)} · {w.weather[0].main}
              </p>
            </div>
            <div className="text-center md:text-right space-y-1">
              <p className="text-xs text-foreground/60">Next 24 hours</p>
              <p className="text-sm text-foreground/60">H: <span className="text-foreground font-semibold">{u.tu(range.high)}</span></p>
              <p className="text-sm text-foreground/60">L: <span className="text-foreground font-semibold">{u.tu(range.low)}</span></p>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      <AlertsCard forecast={forecast} now={now} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <StatCard icon={Droplets} label="Humidity" value={`${w.main.humidity}%`} color="#3b82f6" />
        <StatCard
          icon={Wind}
          label="Wind"
          value={u.s(w.wind.speed)}
          sub={`From ${windDirLabel(w.wind.deg)}${w.wind.gust ? ` · gusts ${u.s(w.wind.gust)}` : ''}`}
          color="#22c55e"
        />
        <StatCard icon={Gauge} label="Pressure" value={`${w.main.pressure}`} sub="hPa" color="#f97316" />
        <StatCard
          icon={Eye}
          label="Visibility"
          value={w.visibility === undefined ? '—' : u.imperial ? `${(w.visibility / 1609.34).toFixed(1)} mi` : `${(w.visibility / 1000).toFixed(1)} km`}
          color="#a78bfa"
        />
        <StatCard icon={Thermometer} label="Dew Point" value={u.tu(dewPoint(w.main.temp, w.main.humidity))} color="#fb7185" />
        <StatCard icon={Cloud} label="Clouds" value={`${w.clouds.all}%`} color="#94a3b8" />
      </div>

      <div className="mb-6">
        <HourlyForecast forecast={forecast} now={now} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DailyForecast forecast={forecast} now={now} />
        <div className="space-y-4">
          {aqiVal ? <AQIGauge aqi={aqiVal} /> : null}
          {airQuality && <Pollutants airQuality={airQuality} />}
        </div>
        <SunCard weather={w} now={now} />
      </div>
    </div>
  );
}
