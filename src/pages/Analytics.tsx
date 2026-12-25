import { useMemo } from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { useWeatherStore } from '@/lib/store';
import { useUnits } from '@/hooks/use-units';
import { useChartColors } from '@/lib/theme-provider';
import { GlassCard } from '@/components/GlassCard';
import { NoWeatherData, PageTitle, Reveal, SectionTitle } from '@/components/PageState';
import { dewPoint, formatCityTime, upcoming } from '@/lib/weather-api';

interface TooltipProps {
  active?: boolean;
  payload?: { value: number; name: string; color: string; unit?: string }[];
  label?: string;
}

function ChartTooltip({ active, payload, label }: TooltipProps) {
  const colors = useChartColors();
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl px-3 py-2 text-xs space-y-1"
      style={{
        background: colors.tooltipBg,
        color: colors.tooltipText,
        border: `1px solid ${colors.axis}`,
        backdropFilter: 'blur(16px)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
      }}
    >
      <p className="opacity-60 mb-1">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span>
            {p.name}: <strong>{Number.isInteger(p.value) ? p.value : p.value.toFixed(1)}</strong>
          </span>
        </div>
      ))}
    </div>
  );
}

export default function Analytics() {
  const forecast = useWeatherStore((s) => s.forecast);
  const cityName = useWeatherStore((s) => s.currentCity);
  const u = useUnits();
  const colors = useChartColors();

  const data = useMemo(() => {
    if (!forecast) return [];
    const tz = forecast.city.timezone;
    return upcoming(forecast, Date.now()).map((item) => ({
      time: formatCityTime(item.dt, tz, { weekday: 'short', hour: '2-digit' }),
      temp: Math.round(u.temp(item.main.temp)),
      feelsLike: Math.round(u.temp(item.main.feels_like)),
      dewPoint: Math.round(u.temp(dewPoint(item.main.temp, item.main.humidity))),
      humidity: item.main.humidity,
      pressure: item.main.pressure,
      wind: Math.round(u.speed(item.wind.speed) * 10) / 10,
      rain: Math.round(item.pop * 100),
    }));
  }, [forecast, u]);

  if (!forecast) return <NoWeatherData />;

  const axis = {
    tick: { fill: colors.text, fontSize: 11 },
    axisLine: { stroke: colors.axis },
    tickLine: false,
    minTickGap: 24,
  } as const;
  const grid = <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />;
  const legend = <Legend wrapperStyle={{ color: colors.text, fontSize: 12 }} />;
  const tooltip = <Tooltip content={<ChartTooltip />} />;

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <PageTitle title="Weather Analytics" subtitle={`${cityName ?? forecast.city.name} · next 5 days`} />

      <div className="space-y-5">
        <Reveal delay={0.1}>
          <GlassCard className="p-5">
            <SectionTitle>Temperature Trend ({u.tempUnit})</SectionTitle>
            <ResponsiveContainer width="100%" height={220}>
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
                {grid}
                <XAxis dataKey="time" {...axis} />
                <YAxis {...axis} unit="°" width={40} />
                {tooltip}
                {legend}
                <Area type="monotone" dataKey="temp" name="Temp" stroke="#8B5CF6" fill="url(#tempGrad)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="feelsLike" name="Feels Like" stroke="#f97316" fill="url(#feelsGrad)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
              </AreaChart>
            </ResponsiveContainer>
          </GlassCard>
        </Reveal>

        <Reveal delay={0.15}>
          <GlassCard className="p-5">
            <SectionTitle>Rain Probability</SectionTitle>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={data} barCategoryGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
                <XAxis dataKey="time" {...axis} />
                <YAxis {...axis} unit="%" domain={[0, 100]} width={40} />
                {tooltip}
                <Bar dataKey="rain" name="Rain %" fill="#3b82f6" radius={[4, 4, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </GlassCard>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Reveal delay={0.2}>
            <GlassCard className="p-5">
              <SectionTitle>Humidity</SectionTitle>
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="humidGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  {grid}
                  <XAxis dataKey="time" {...axis} />
                  <YAxis {...axis} unit="%" domain={[0, 100]} width={40} />
                  {tooltip}
                  <Area type="monotone" dataKey="humidity" name="Humidity %" stroke="#3b82f6" fill="url(#humidGrad)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </GlassCard>
          </Reveal>

          <Reveal delay={0.25}>
            <GlassCard className="p-5">
              <SectionTitle>Pressure (hPa)</SectionTitle>
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={data}>
                  {grid}
                  <XAxis dataKey="time" {...axis} />
                  <YAxis {...axis} domain={['auto', 'auto']} width={44} />
                  {tooltip}
                  <Line type="monotone" dataKey="pressure" name="Pressure hPa" stroke="#f97316" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </GlassCard>
          </Reveal>
        </div>

        <Reveal delay={0.28}>
          <GlassCard className="p-5">
            <SectionTitle>Comfort Level (Temp vs Dew Point)</SectionTitle>
            <p className="text-xs text-foreground/60 -mt-2 mb-3">
              Dew point above {u.imperial ? '65°F' : '18°C'} feels muggy; the closer it is to the air temperature, the more humid it feels.
            </p>
            <ResponsiveContainer width="100%" height={180}>
              <ComposedChart data={data}>
                {grid}
                <XAxis dataKey="time" {...axis} />
                <YAxis {...axis} unit="°" width={40} />
                {tooltip}
                {legend}
                <Line type="monotone" dataKey="temp" name="Air Temp" stroke="#8B5CF6" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="dewPoint" name="Dew Point" fill="#10b981" stroke="#10b981" fillOpacity={0.2} strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </GlassCard>
        </Reveal>

        <Reveal delay={0.3}>
          <GlassCard className="p-5">
            <SectionTitle>Wind Speed ({u.speedUnit})</SectionTitle>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="windGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                {grid}
                <XAxis dataKey="time" {...axis} />
                <YAxis {...axis} width={40} />
                {tooltip}
                <Area type="monotone" dataKey="wind" name={`Wind ${u.speedUnit}`} stroke="#22c55e" fill="url(#windGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </GlassCard>
        </Reveal>
      </div>
    </div>
  );
}
