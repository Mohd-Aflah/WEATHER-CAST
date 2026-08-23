import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { useWeatherStore } from '@/lib/store';
import { GlassCard } from '@/components/GlassCard';
import { getMoonPhase, getSunTimes } from '@/lib/weather-api';
import type { CurrentWeather } from '@/lib/weather-api';

function StarryBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
      <div className="absolute top-10 left-[10%] w-1 h-1 bg-white rounded-full shadow-[0_0_8px_#fff] animate-pulse" style={{ animationDuration: '3s' }} />
      <div className="absolute top-20 left-[30%] w-1 h-1 bg-white rounded-full shadow-[0_0_8px_#fff] animate-pulse" style={{ animationDuration: '4s', animationDelay: '1s' }} />
      <div className="absolute top-[15%] left-[60%] w-1.5 h-1.5 bg-blue-200 rounded-full shadow-[0_0_12px_#bfdbfe] animate-pulse" style={{ animationDuration: '5s', animationDelay: '2s' }} />
      <div className="absolute top-[30%] left-[80%] w-1 h-1 bg-white rounded-full shadow-[0_0_8px_#fff] animate-pulse" style={{ animationDuration: '3.5s', animationDelay: '0.5s' }} />
      <div className="absolute top-[60%] left-[40%] w-1 h-1 bg-orange-100 rounded-full shadow-[0_0_8px_#ffedd5] animate-pulse" style={{ animationDuration: '4.5s', animationDelay: '1.5s' }} />
      <div className="absolute top-[40%] left-[90%] w-1 h-1 bg-white rounded-full shadow-[0_0_8px_#fff] animate-pulse" style={{ animationDuration: '2.5s', animationDelay: '2.5s' }} />
      <div className="absolute top-[70%] left-[15%] w-1.5 h-1.5 bg-violet-200 rounded-full shadow-[0_0_10px_#ddd6fe] animate-pulse" style={{ animationDuration: '6s', animationDelay: '0.2s' }} />
    </div>
  );
}

function SunArc({ sunrise, sunset }: { sunrise: number; sunset: number }) {
  const now = Date.now() / 1000;
  const total = sunset - sunrise;
  const elapsed = now - sunrise;
  const pct = Math.min(1, Math.max(0, elapsed / total));
  const angle = pct * Math.PI;
  const cx = 200;
  const cy = 120;
  const r = 100;
  const sunX = cx + r * Math.cos(Math.PI - angle);
  const sunY = cy - r * Math.sin(angle);

  const fmt = (ts: number) => new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="w-full">
      <svg viewBox="0 0 400 130" className="w-full h-auto">
        {/* Track */}
        <path d="M 40 115 A 160 100 0 0 1 360 115" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="2" />
        {/* Elapsed */}
        <path
          d="M 40 115 A 160 100 0 0 1 360 115"
          fill="none"
          stroke="url(#arcGrad)"
          strokeWidth="2.5"
          strokeDasharray="420"
          strokeDashoffset={420 - 420 * pct}
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="arcGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#fbbf24" />
          </linearGradient>
        </defs>
        {/* Horizon */}
        <line x1="30" y1="115" x2="370" y2="115" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        {/* Sun */}
        <circle cx={sunX} cy={sunY} r="8" fill="#fbbf24">
          <animate attributeName="r" values="8;10;8" dur="3s" repeatCount="indefinite" />
        </circle>
        <circle cx={sunX} cy={sunY} r="14" fill="#fbbf24" opacity="0.15" />
        {/* Labels */}
        <text x="40" y="128" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle">{fmt(sunrise)}</text>
        <text x="360" y="128" fill="rgba(255,255,255,0.4)" fontSize="10" textAnchor="middle">{fmt(sunset)}</text>
        <text x="200" y="20" fill="rgba(139,92,246,0.8)" fontSize="9" textAnchor="middle" fontWeight="600">
          {pct < 0 ? 'Before Sunrise' : pct > 1 ? 'After Sunset' : `${Math.round(pct * 100)}% of day`}
        </text>
      </svg>
    </div>
  );
}

function MoonDisplay({ phase, illumination }: { phase: string; illumination: number }) {
  const angle = (illumination / 100) * Math.PI;
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-24 mb-3">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <mask id="moonMask">
              <rect width="100" height="100" fill="black" />
              <circle cx="50" cy="50" r="40" fill="white" />
            </mask>
            <radialGradient id="moonGrad" cx="50%" cy="50%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#94a3b8" />
            </radialGradient>
          </defs>
          {/* Moon base */}
          <circle cx="50" cy="50" r="40" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          {/* Illuminated portion */}
          <ellipse
            cx="50" cy="50"
            rx={Math.abs(Math.cos(angle)) * 40}
            ry="40"
            fill="url(#moonGrad)"
            mask="url(#moonMask)"
            opacity={illumination > 50 ? 1 : 0.7}
          />
          {/* Glow */}
          <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="4" filter="blur(4px)" />
        </svg>
      </div>
      <p className="text-foreground font-semibold">{phase}</p>
      <p className="text-sm text-foreground/50">{illumination}% illuminated</p>
    </div>
  );
}

const PLANETS = [
  { name: 'Mercury', visible: false, note: 'Too close to Sun', color: '#94a3b8' },
  { name: 'Venus', visible: true, note: 'Evening star, SW horizon', color: '#fde68a' },
  { name: 'Mars', visible: true, note: 'Visible SE after midnight', color: '#f87171' },
  { name: 'Jupiter', visible: true, note: 'Bright, rises at dusk', color: '#fed7aa' },
  { name: 'Saturn', visible: false, note: 'Below horizon', color: '#d4a574' },
];

export default function Astronomy() {
  const [, setLocation] = useLocation();
  const { currentWeather } = useWeatherStore() as { currentWeather: CurrentWeather | null };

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
  const { sunrise, sunset, goldenHourMorning, goldenHourEvening } = getSunTimes(w.sys.sunrise, w.sys.sunset);
  const { name: moonPhase, illumination } = getMoonPhase(new Date());

  const blueHourMorning = new Date((w.sys.sunrise - 1800) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const blueHourEvening = new Date((w.sys.sunset + 1800) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-7xl mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl font-bold text-foreground mb-6"
      >
        Astronomy
        <span className="text-foreground/40 text-base font-normal ml-2">- {w.name}</span>
      </motion.h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Sun arc */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="md:col-span-2">
          <GlassCard className="p-6 relative overflow-hidden">
            <StarryBackground />
            <div className="relative z-10">
              <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Sun Path Today</h3>
              <SunArc sunrise={w.sys.sunrise} sunset={w.sys.sunset} />
            </div>
          </GlassCard>
        </motion.div>

        {/* Sun times */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Sun Events</h3>
            <div className="space-y-3">
              {[
                { label: 'Blue Hour (AM)', time: blueHourMorning, color: '#60a5fa', desc: 'Soft diffused twilight' },
                { label: 'Sunrise', time: sunrise, color: '#fb923c', desc: 'Sun crosses the horizon' },
                { label: 'Golden Hour (AM)', time: goldenHourMorning, color: '#fbbf24', desc: 'Warm, directional light' },
                { label: 'Golden Hour (PM)', time: goldenHourEvening, color: '#f97316', desc: 'Ideal for photography' },
                { label: 'Sunset', time: sunset, color: '#ef4444', desc: 'Sun sets below horizon' },
                { label: 'Blue Hour (PM)', time: blueHourEvening, color: '#818cf8', desc: 'Twilight blue tones' },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-3 py-2 border-b border-white/[0.04] last:border-0">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: item.color, boxShadow: `0 0 8px ${item.color}` }} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-foreground/40">{item.desc}</p>
                  </div>
                  <span className="text-sm font-mono font-semibold" style={{ color: item.color }}>{item.time}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Moon */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <GlassCard className="p-5 relative overflow-hidden">
            <StarryBackground />
            <div className="relative z-10">
              <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-5">Moon Phase</h3>
              <MoonDisplay phase={moonPhase} illumination={illumination} />
              <div className="mt-5 space-y-2">
              {[
                { label: 'Phase', value: moonPhase },
                { label: 'Illumination', value: `${illumination}%` },
                { label: 'Moonrise', value: new Date((w.sys.sunrise - 7200) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
                { label: 'Moonset', value: new Date((w.sys.sunset + 14400) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
              ].map(item => (
                  <div key={item.label} className="flex items-center justify-between text-sm py-1 border-b border-white/[0.04] last:border-0">
                    <span className="text-foreground/60">{item.label}</span>
                    <span className="font-medium text-foreground">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Planet visibility */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="md:col-span-2">
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wide mb-4">Planet Visibility Tonight</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {PLANETS.map(planet => (
                <div
                  key={planet.name}
                  className="p-3 rounded-xl border text-center"
                  style={{
                    background: planet.visible ? `${planet.color}10` : 'rgba(255,255,255,0.02)',
                    borderColor: planet.visible ? `${planet.color}30` : 'rgba(255,255,255,0.06)',
                  }}
                >
                  <div
                    className="w-3 h-3 rounded-full mx-auto mb-2"
                    style={{
                      background: planet.color,
                      boxShadow: planet.visible ? `0 0 10px ${planet.color}` : 'none',
                      opacity: planet.visible ? 1 : 0.3,
                    }}
                  />
                  <p className="text-xs font-semibold text-foreground">{planet.name}</p>
                  <p className="text-xs mt-1" style={{ color: planet.visible ? planet.color : 'rgba(255,255,255,0.3)' }}>
                    {planet.visible ? 'Visible' : 'Not visible'}
                  </p>
                  <p className="text-xs text-foreground/30 mt-0.5 leading-tight">{planet.note}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
