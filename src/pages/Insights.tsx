import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Lightbulb, Shirt, Car, Bike, Waves, PersonStanding, Thermometer, Sun } from 'lucide-react';
import { useWeatherStore } from '@/lib/store';
import { GlassCard } from '@/components/GlassCard';
import { WeatherIcon } from '@/components/WeatherIcon';
import type { CurrentWeather, AirQualityData } from '@/lib/weather-api';
import { getAQILabel } from '@/lib/weather-api';

interface Score {
  label: string;
  icon: typeof Car;
  score: number;
  color: string;
  note: string;
}

function computeScores(w: CurrentWeather, aqi: AirQualityData | null): Score[] {
  const temp = w.main.temp;
  const wind = w.wind.speed;
  const humidity = w.main.humidity;
  const rain = w.weather[0].id >= 500 && w.weather[0].id < 700;
  const snow = w.weather[0].id >= 600 && w.weather[0].id < 700;
  const storm = w.weather[0].id >= 200 && w.weather[0].id < 300;
  const aqiVal = aqi?.list?.[0]?.main?.aqi ?? 1;

  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

  const runScore = clamp(
    80
    - (temp > 30 ? (temp - 30) * 5 : 0)
    - (temp < 5 ? (5 - temp) * 5 : 0)
    - (rain ? 30 : 0)
    - (snow ? 40 : 0)
    - (storm ? 60 : 0)
    - (wind > 10 ? (wind - 10) * 2 : 0)
    - (aqiVal > 3 ? 20 : 0)
  );

  const cycleScore = clamp(
    85
    - (temp > 32 ? (temp - 32) * 4 : 0)
    - (temp < 0 ? (0 - temp) * 6 : 0)
    - (rain ? 40 : 0)
    - (storm ? 70 : 0)
    - (wind > 8 ? (wind - 8) * 3 : 0)
  );

  const driveScore = clamp(
    90
    - (rain ? 15 : 0)
    - (snow ? 30 : 0)
    - (storm ? 40 : 0)
    - (w.visibility < 1000 ? 25 : 0)
    - (wind > 15 ? 10 : 0)
  );

  const beachScore = clamp(
    (temp > 20 ? (temp - 20) * 5 : 0)
    + (w.clouds.all < 30 ? 30 : 0)
    - (rain ? 60 : 0)
    - (storm ? 80 : 0)
    - (wind > 8 ? 15 : 0)
    - (humidity > 80 ? 10 : 0)
  );

  const outdoorScore = clamp(
    75
    - (rain ? 35 : 0)
    - (snow ? 20 : 0)
    - (storm ? 60 : 0)
    - (temp > 35 ? 20 : 0)
    - (temp < -5 ? 20 : 0)
    - (aqiVal > 3 ? 15 : 0)
  );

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

function generateSummary(w: CurrentWeather, aqi: AirQualityData | null): string {
  const temp = Math.round(w.main.temp);
  const city = w.name;
  const desc = w.weather[0].description;
  const feels = Math.round(w.main.feels_like);
  const aqiLabel = getAQILabel(aqi?.list?.[0]?.main?.aqi ?? 1);
  const timeOfDay = new Date().getHours();
  const period = timeOfDay < 12 ? 'morning' : timeOfDay < 17 ? 'afternoon' : 'evening';

  return `It's a ${desc} ${period} in ${city} at ${temp}°C, feeling like ${feels}°C. ` +
    `The air quality is ${aqiLabel.toLowerCase()}, with humidity at ${w.main.humidity}% ` +
    `and winds at ${Math.round(w.wind.speed)} m/s. ` +
    (w.weather[0].id >= 500 && w.weather[0].id < 600
      ? 'Expect rain - carry an umbrella if heading out. '
      : w.weather[0].id === 800
      ? 'Clear skies make for a pleasant day. '
      : '') +
    `Plan your outdoor activities accordingly.`;
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
      <svg className="w-full h-full transform -rotate-90">
        <circle cx="24" cy="24" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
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
      <span className="absolute text-[11px] font-bold text-white">{score}</span>
    </div>
  );
}

export default function Insights() {
  const [, setLocation] = useLocation();
  const { currentWeather, airQuality } = useWeatherStore() as {
    currentWeather: CurrentWeather | null;
    airQuality: AirQualityData | null;
  };

  useEffect(() => {
    if (!currentWeather) setLocation('/');
  }, [currentWeather, setLocation]);

  if (!currentWeather) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <button onClick={() => setLocation('/')} className="px-6 py-3 rounded-xl bg-violet-600 text-white">
          Search a City
        </button>
      </div>
    );
  }

  const w = currentWeather;
  const scores = computeScores(w, airQuality);
  const summary = generateSummary(w, airQuality);
  const { items: clothing, summary: clothingSummary } = getClothingRec(
    w.main.temp,
    w.weather[0].id >= 500 && w.weather[0].id < 700,
    w.wind.speed
  );

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl font-bold text-foreground mb-6"
      >
        AI Weather Insights
        <span className="text-foreground/40 text-base font-normal ml-2">- {w.name}</span>
      </motion.h1>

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
              <WeatherIcon weatherId={w.weather[0].id} size={48} className="shrink-0 hidden sm:block" />
            </div>
          </GlassCard>
        </motion.div>

        {/* Activity scores */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Activity Scores</h3>
            <div className="space-y-2">
              {scores.map(s => (
                <div key={s.label} className="flex items-center gap-4 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] transition-all border border-white/[0.04] hover:border-white/10 shadow-sm">
                  <ScoreRing score={s.score} color={s.color} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <s.icon size={16} style={{ color: s.color }} />
                      <span className="text-sm font-semibold text-foreground/90">{s.label}</span>
                    </div>
                    <span className="text-xs text-foreground/50">{s.note}</span>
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Temperature', value: `${Math.round(w.main.temp)}°C`, desc: w.main.temp > 30 ? 'Hot' : w.main.temp > 20 ? 'Warm' : w.main.temp > 10 ? 'Mild' : 'Cold' },
                { label: 'Humidity', value: `${w.main.humidity}%`, desc: w.main.humidity > 80 ? 'Very humid' : w.main.humidity > 60 ? 'Humid' : 'Comfortable' },
                { label: 'Wind', value: `${Math.round(w.wind.speed)} m/s`, desc: w.wind.speed > 15 ? 'Strong' : w.wind.speed > 8 ? 'Breezy' : 'Calm' },
                { label: 'Air Quality', value: getAQILabel(airQuality?.list?.[0]?.main?.aqi ?? 1), desc: 'AQI Index' },
                { label: 'UV Index (Est)', value: Math.max(1, Math.round(w.main.temp / 5) - (w.clouds.all / 20)), desc: 'Wear sunscreen' },
              ].map(item => (
                <div key={item.label} className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <p className="text-xs text-foreground/40 mb-1">{item.label}</p>
                  <p className="text-lg font-bold text-foreground">{item.value}</p>
                  <p className="text-xs text-violet-400/70">{item.desc}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
