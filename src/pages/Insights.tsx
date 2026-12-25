import { motion } from 'framer-motion';
import { Lightbulb, Shirt, Car, Bike, Waves, PersonStanding, Thermometer, Clock } from 'lucide-react';
import { useWeatherStore } from '@/lib/store';
import { useUnits } from '@/hooks/use-units';
import { GlassCard } from '@/components/GlassCard';
import { NoWeatherData, PageTitle } from '@/components/PageState';
import { WeatherIcon } from '@/components/WeatherIcon';
import { useNow } from '@/hooks/use-now';
import { estimateUVIndex } from '@/lib/astro';
import { activityScores, conditions, outdoorSlots } from '@/lib/insights';
import {
  cityHour, formatCityTime, getAQILabel, upcoming,
  type CurrentWeather, type AirQualityData, type ForecastData,
} from '@/lib/weather-api';

type Units = ReturnType<typeof useUnits>;

interface Score {
  label: string;
  icon: typeof Car;
  score: number;
  color: string;
  note: string;
}

function describeScores(w: CurrentWeather, aqi: AirQualityData | null): Score[] {
  const { running: runScore, cycling: cycleScore, driving: driveScore, beach: beachScore, outdoor: outdoorScore } = activityScores(w, aqi);

  return [
    { label: 'Running', icon: PersonStanding, score: runScore, color: '#22c55e', note: runScore > 70 ? 'Great conditions' : runScore > 40 ? 'Manageable' : 'Not recommended' },
    { label: 'Cycling', icon: Bike, score: cycleScore, color: '#3b82f6', note: cycleScore > 70 ? 'Ideal ride' : cycleScore > 40 ? 'Use caution' : 'Skip today' },
    { label: 'Driving', icon: Car, score: driveScore, color: '#f97316', note: driveScore > 70 ? 'Safe conditions' : driveScore > 40 ? 'Drive carefully' : 'Hazardous' },
    { label: 'Beach', icon: Waves, score: beachScore, color: '#06b6d4', note: beachScore > 70 ? 'Perfect beach day' : beachScore > 40 ? 'Decent' : 'Stay home' },
    { label: 'Outdoor', icon: Thermometer, score: outdoorScore, color: '#a78bfa', note: outdoorScore > 70 ? 'Get outside' : outdoorScore > 40 ? 'Layer up' : 'Stay in' },
  ];
}

function getClothingRec(temp: number, rain: boolean, wind: number): { items: string[]; summary: string } {
  const items: string[] = [];
  if (rain) items.push('Rain jacket or umbrella');
  if (temp < 0) items.push('Heavy winter coat', 'Thermal underlayers', 'Gloves & hat');
  else if (temp < 10) items.push('Warm coat', 'Scarf & gloves');
  else if (temp < 18) items.push('Light jacket or sweater');
  else if (temp < 25) items.push('Light layers');
  else items.push('Light & breathable clothing');
  if (wind > 10) items.push('Wind-resistant layer');

  const summary = temp > 25 ? 'Dress light - it\'s warm out.' :
    temp > 15 ? 'Comfortable layers recommended.' :
    temp > 5 ? 'Dress warmly, especially outdoors.' :
    'Bundle up - it\'s cold.';

  return { items, summary };
}

function generateSummary(w: CurrentWeather, aqi: AirQualityData | null, city: string, u: Units): string {
  const desc = w.weather[0].description;
  const aqiVal = aqi?.list?.[0]?.main?.aqi;
  const hour = cityHour(Math.floor(Date.now() / 1000), w.timezone);
  const period = hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night';
  const { rain, snow, storm } = conditions(w.weather[0].id);
  const article = /^[aeiou]/i.test(desc) ? 'an' : 'a';

  return (
    `It's ${article} ${desc} ${period} in ${city} at ${u.tu(w.main.temp)}, feeling like ${u.tu(w.main.feels_like)}. ` +
    (aqiVal ? `The air quality is ${getAQILabel(aqiVal).toLowerCase()}, with ` : 'With ') +
    `humidity at ${w.main.humidity}% and winds at ${u.s(w.wind.speed)}. ` +
    (storm
      ? 'Thunderstorms are around — stay indoors if you can. '
      : rain
        ? 'Expect rain — carry an umbrella if heading out. '
        : snow
          ? 'Snow is falling — watch for slippery surfaces. '
          : w.main.feels_like > 35
            ? 'It is very hot — drink water and keep to the shade. '
            : w.main.feels_like < 0
              ? 'It is freezing — wrap up well before heading out. '
              : (aqiVal ?? 1) > 3
                ? 'Air quality is poor — keep outdoor exercise light. '
                : w.weather[0].id === 800
                  ? `Clear skies make for a pleasant ${period}. `
                  : '')
  ).trim();
}

const slotColor = (score: number) => (score >= 70 ? '#22c55e' : score >= 40 ? '#eab308' : '#ef4444');

function BestTimeOutside({ forecast }: { forecast: ForecastData }) {
  const u = useUnits();
  const now = useNow(60_000);
  const tz = forecast.city.timezone;
  const slots = outdoorSlots(upcoming(forecast, now).slice(0, 8), forecast.city.coord.lat, forecast.city.coord.lon);
  if (!slots.length) return null;
  const best = slots.reduce((a, b) => (b.score > a.score ? b : a));

  return (
    <GlassCard className="p-5">
      <div className="flex items-center gap-2 mb-1">
        <Clock size={16} className="text-green-500" />
        <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide">Best Time to Be Outside</h3>
      </div>
      <p className="text-sm text-foreground/70 mb-4">
        {best.score >= 40
          ? <>Around <strong className="text-foreground">{formatCityTime(best.item.dt, tz, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</strong> looks best: feels like {u.tu(best.item.main.feels_like)}, {Math.round(best.item.pop * 100)}% chance of rain.</>
          : 'No comfortable window in the next 24 hours.'}
      </p>
      <ol className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {slots.map(({ item, score }) => (
          <li
            key={item.dt}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-center ${item === best.item && score >= 40 ? 'border-green-500/50 bg-green-500/10' : 'border-foreground/[0.06] bg-foreground/[0.02]'}`}
          >
            <span className="text-[11px] text-foreground/60 whitespace-nowrap">{formatCityTime(item.dt, tz, { hour: 'numeric' })}</span>
            <div className="w-2 h-14 rounded-full bg-foreground/10 flex items-end overflow-hidden" aria-hidden>
              <div className="w-full rounded-full" style={{ height: `${Math.max(6, score)}%`, background: slotColor(score) }} />
            </div>
            <span className="text-sm font-semibold" aria-label={`Score ${score} of 100`}>{score}</span>
            <span className="text-[11px] text-foreground/60">{u.t(item.main.feels_like)}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-foreground/60 mt-3">Scored out of 100 from feels-like temperature, rain chance, wind and daylight.</p>
    </GlassCard>
  );
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 48 48" className="w-full h-full -rotate-90">
        <circle cx="24" cy="24" r={radius} fill="none" className="stroke-foreground/10" strokeWidth="4" />
        <motion.circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - (score / 100) * circumference }}
          transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-foreground">{score}</span>
    </div>
  );
}

export default function Insights() {
  const w = useWeatherStore((s) => s.currentWeather);
  const forecast = useWeatherStore((s) => s.forecast);
  const airQuality = useWeatherStore((s) => s.airQuality);
  const cityName = useWeatherStore((s) => s.currentCity);
  const u = useUnits();

  if (!w) return <NoWeatherData />;

  const city = cityName ?? w.name;
  const scores = describeScores(w, airQuality);
  const summary = generateSummary(w, airQuality, city, u);
  const { rain, snow } = conditions(w.weather[0].id);
  const { items: clothing, summary: clothingSummary } = getClothingRec(w.main.feels_like, rain || snow, w.wind.speed);
  const uv = estimateUVIndex(Date.now(), w.coord.lat, w.coord.lon, w.clouds.all);
  const aqiVal = airQuality?.list?.[0]?.main?.aqi;

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <PageTitle title="Smart Weather Insights" subtitle={city} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Daily summary */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="md:col-span-2">
          <GlassCard className="p-6">
            <div className="flex items-start gap-4">
              <div className="p-2 rounded-xl bg-violet-500/20 shrink-0">
                <Lightbulb size={20} className="text-violet-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-2">Daily Summary</h3>
                <p className="text-foreground/80 leading-relaxed">{summary}</p>
              </div>
              <WeatherIcon weatherId={w.weather[0].id} icon={w.weather[0].icon} size={48} className="shrink-0 hidden sm:block" />
            </div>
          </GlassCard>
        </motion.div>

        {forecast && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="md:col-span-2">
            <BestTimeOutside forecast={forecast} />
          </motion.div>
        )}

        {/* Activity scores */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Activity Scores</h3>
            <div className="space-y-2">
              {scores.map(s => (
                <div key={s.label} className="flex items-center gap-4 p-3 rounded-xl bg-foreground/[0.02] hover:bg-foreground/[0.04] transition-colors border border-foreground/[0.06] hover:border-foreground/10 shadow-sm">
                  <ScoreRing score={s.score} color={s.color} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <s.icon size={16} style={{ color: s.color }} />
                      <span className="text-sm font-semibold text-foreground/90">{s.label}</span>
                    </div>
                    <span className="text-xs text-foreground/60">{s.note}</span>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Clothing recommendation */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <GlassCard className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 rounded-lg bg-pink-500/20">
                <Shirt size={16} className="text-pink-400" />
              </div>
              <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide">What to Wear</h3>
            </div>
            <p className="text-foreground/60 text-sm mb-4 leading-relaxed">{clothingSummary}</p>
            <ul className="space-y-2">
              {clothing.map(item => (
                <li key={item} className="flex items-center gap-2 text-sm text-foreground/70">
                  <div className="w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </GlassCard>
        </motion.div>

        {/* Weather overview */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="md:col-span-2">
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Conditions Overview</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: 'Temperature', value: u.tu(w.main.temp), desc: w.main.temp > 30 ? 'Hot' : w.main.temp > 20 ? 'Warm' : w.main.temp > 10 ? 'Mild' : 'Cold' },
                { label: 'Humidity', value: `${w.main.humidity}%`, desc: w.main.humidity > 80 ? 'Very humid' : w.main.humidity > 60 ? 'Humid' : 'Comfortable' },
                { label: 'Wind', value: u.s(w.wind.speed), desc: w.wind.speed > 15 ? 'Strong' : w.wind.speed > 8 ? 'Breezy' : 'Calm' },
                { label: 'Air Quality', value: aqiVal ? getAQILabel(aqiVal) : '—', desc: aqiVal ? `AQI ${aqiVal} of 5` : 'Unavailable' },
                { label: 'UV Index (est.)', value: String(uv), desc: uv <= 2 ? 'Low' : uv <= 5 ? 'Moderate — sunscreen' : uv <= 7 ? 'High — cover up' : 'Very high — avoid midday sun' },
              ].map(item => (
                <div key={item.label} className="p-3 rounded-xl bg-foreground/[0.03] border border-foreground/[0.06]">
                  <p className="text-xs text-foreground/60 mb-1">{item.label}</p>
                  <p className="text-lg font-bold text-foreground">{item.value}</p>
                  <p className="text-xs text-violet-600 dark:text-violet-400">{item.desc}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
