import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  Home, BarChart2, Map, Globe2, Lightbulb, Telescope,
  Sun, Moon, LayoutDashboard, AlertTriangle,
} from 'lucide-react';
import { useWeather } from '@/hooks/use-weather';
import { useTheme } from '@/lib/theme-provider';
import { useWeatherStore } from '@/lib/store';
import { hasApiKey } from '@/lib/weather-api';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/analytics', label: 'Analytics', icon: BarChart2 },
  { path: '/maps', label: 'Maps', icon: Map },
  { path: '/travel', label: 'Travel', icon: Globe2 },
  { path: '/insights', label: 'Insights', icon: Lightbulb },
  { path: '/astronomy', label: 'Astronomy', icon: Telescope },
];

/** Whether the "missing API key" banner is shown — pages use this to offset their content. */
export const API_KEY_MISSING = !hasApiKey();

function NavItem({ path, label, icon: Icon }: (typeof navItems)[number]) {
  const [location] = useLocation();
  const isActive = location === path;

  return (
    <Link
      href={path}
      title={label}
      aria-label={label}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex items-center gap-2 px-3 lg:px-4 py-2.5 rounded-xl text-base font-semibold transition-all shrink-0',
        'hover:scale-105 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-primary',
        isActive
          ? 'text-primary bg-primary/10 border border-primary/20 shadow-[0_0_15px_hsl(var(--primary)/0.3)]'
          : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5 border border-transparent',
      )}
    >
      <Icon size={20} strokeWidth={2} />
      <span className="hidden lg:block">{label}</span>
    </Link>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const currentCity = useWeatherStore((s) => s.currentCity);
  const units = useWeatherStore((s) => s.units);
  const toggleUnits = useWeatherStore((s) => s.toggleUnits);
  const { fetchByCoords, fetchByLocation } = useWeather();
  const started = useRef(false);

  // On first load: refresh the last viewed location, or silently try the browser's location.
  useEffect(() => {
    if (started.current || API_KEY_MISSING) return;
    started.current = true;
    const { coords, currentCity: city } = useWeatherStore.getState();
    if (coords) void fetchByCoords(coords.lat, coords.lon, city ?? undefined);
    else void fetchByLocation({ silent: true });
  }, [fetchByCoords, fetchByLocation]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="fixed top-0 left-0 right-0 z-50 px-2 sm:px-4 pt-3 sm:pt-4 space-y-2"
      >
        <nav className="max-w-7xl mx-auto flex items-center gap-2 sm:gap-3 px-2 sm:px-6 py-2.5 sm:py-3 rounded-2xl glass-panel">
          <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto scrollbar-hide">
            {navItems.map((item) => (
              <NavItem key={item.path} {...item} />
            ))}
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {currentCity && (
              <span className="hidden lg:block max-w-[180px] truncate text-sm text-primary bg-primary/10 border border-primary/20 px-4 py-1.5 rounded-full font-medium">
                {currentCity}
              </span>
            )}
            <button
              type="button"
              onClick={toggleUnits}
              aria-label={units === 'metric' ? 'Switch to Fahrenheit' : 'Switch to Celsius'}
              title="Toggle °C / °F"
              data-testid="button-units-toggle"
              className="px-2.5 py-2 rounded-xl text-sm font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
            >
              {units === 'metric' ? '°C' : '°F'}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              data-testid="button-theme-toggle"
              className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-all hover:scale-110 active:scale-90"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </nav>

        {API_KEY_MISSING && (
          <div
            role="alert"
            className="max-w-7xl mx-auto flex items-center gap-3 px-5 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-sm backdrop-blur-xl"
          >
            <AlertTriangle size={16} className="shrink-0" />
            <span>
              <strong>API key not configured.</strong>{' '}
              Set <code className="bg-amber-500/10 px-1.5 py-0.5 rounded text-xs font-mono">VITE_OPENWEATHER_API_KEY</code> in your environment and rebuild.{' '}
              <a
                href="https://openweathermap.org/api"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:opacity-80 transition-opacity"
              >
                Get a free key →
              </a>
            </span>
          </div>
        )}
      </motion.header>

      <main className={API_KEY_MISSING ? 'pt-44 sm:pt-40' : 'pt-24 sm:pt-28'}>{children}</main>
    </div>
  );
}
