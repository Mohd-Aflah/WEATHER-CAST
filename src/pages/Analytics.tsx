import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { useWeatherStore } from '@/lib/store';
import { GlassCard } from '@/components/GlassCard';
import type { ForecastData } from '@/lib/weather-api';

interface TooltipProps {
  active?: boolean;
  payload?: { value: number; name: string; color: string }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl px-3 py-2 text-xs space-y-1"
      style={{
        background: 'rgba(9,9,11,0.7)',
        border: '1px solid rgba(255,255,255,0.1)',
        backdropFilter: 'blur(16px)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
      }}
    >
      <p className="text-white/50 mb-1">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span style={{ color: p.color }}>{p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</span>
        </div>
      ))}
    </div>
  );
}

function useChartData(forecast: ForecastData) {
  const hourly = forecast.list.slice(0, 32).map(item => ({
    time: new Date(item.dt * 1000).toLocaleTimeString([], { hour: '2-digit' }),
    temp: Math.round(item.main.temp),
    feelsLike: Math.round(item.main.feels_like),
    humidity: item.main.humidity,
    pressure: item.main.pressure,
    wind: Math.round(item.wind.speed * 10) / 10,
    rain: Math.round(item.pop * 100),
    dewPoint: Math.round(item.main.temp - ((100 - item.main.humidity) / 5)), // Dew point approximation
  }));
  return hourly;
}

export default function Analytics() {
  const [, setLocation] = useLocation();
  const { currentWeather, forecast } = useWeatherStore() as {
    currentWeather: { name: string } | null;
    forecast: ForecastData | null;
  };

  useEffect(() => {
    if (!currentWeather) setLocation('/');
  }, [currentWeather, setLocation]);

  if (!forecast || !currentWeather) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <button onClick={() => setLocation('/')} className="px-6 py-3 rounded-xl bg-violet-600 text-white">
          Search a City
        </button>
      </div>
    );
  }

  const data = useChartData(forecast);

  const chartProps = {
    style: { fontSize: 11 },
    tick: { fill: 'rgba(255,255,255,0.35)', fontSize: 11 },
    axisLine: { stroke: 'rgba(255,255,255,0.08)' },
    tickLine: false,
  };

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl font-bold text-foreground mb-6"
      >
        Weather Analytics
        <span className="text-foreground/40 text-base font-normal ml-2">- {currentWeather.name}</span>
      </motion.h1>

      <div className="space-y-5">
        {/* Temperature trend */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Temperature Trend</h3>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="feelsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" {...chartProps} />
                <YAxis {...chartProps} unit="°" />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }} />
                <Area type="monotone" dataKey="temp" name="Temp" stroke="#8B5CF6" fill="url(#tempGrad)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="feelsLike" name="Feels Like" stroke="#f97316" fill="url(#feelsGrad)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
              </AreaChart>
            </ResponsiveContainer>
          </GlassCard>
        </motion.div>

        {/* Rain probability */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Rain Probability</h3>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={data} barSize={10}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="time" {...chartProps} />
                <YAxis {...chartProps} unit="%" domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="rain" name="Rain %" fill="#3b82f6" radius={[4, 4, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </GlassCard>
        </motion.div>

        {/* Humidity & Pressure */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <GlassCard className="p-5">
              <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Humidity</h3>
              <ResponsiveContainer width="100%" height={150}>
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="humidGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="time" {...chartProps} />
                  <YAxis {...chartProps} unit="%" domain={[0, 100]} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="humidity" name="Humidity %" stroke="#3b82f6" fill="url(#humidGrad)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </GlassCard>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <GlassCard className="p-5">
              <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Pressure</h3>
              <ResponsiveContainer width="100%" height={150}>
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="time" {...chartProps} />
                  <YAxis {...chartProps} unit=" hPa" domain={['auto', 'auto']} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="pressure" name="Pressure hPa" stroke="#f97316" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </GlassCard>
          </motion.div>
        </div>

        {/* Temp vs Dew Point */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Comfort Level (Temp vs Dew Point)</h3>
            <ResponsiveContainer width="100%" height={180}>
              <ComposedChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" {...chartProps} />
                <YAxis {...chartProps} unit="°" />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }} />
                <Line type="monotone" dataKey="temp" name="Air Temp" stroke="#8B5CF6" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="dewPoint" name="Dew Point (Mugginess)" fill="#10b981" stroke="#10b981" fillOpacity={0.2} strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </GlassCard>
        </motion.div>

        {/* Wind analysis */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Wind Analysis</h3>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="windGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" {...chartProps} />
                <YAxis {...chartProps} unit=" m/s" />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="wind" name="Wind Speed m/s" stroke="#22c55e" fill="url(#windGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
