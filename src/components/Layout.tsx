import { useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { useWeather } from '@/hooks/use-weather';
import { motion } from 'framer-motion';
import {
  Home, BarChart2, Map, Globe2, Lightbulb, Telescope,
  Sun, Moon, LayoutDashboard, AlertTriangle,
} from 'lucide-react';
import { useTheme } from '@/lib/theme-provider';
import { useWeatherStore } from '@/lib/store';
import { hasApiKey } from '@/lib/weather-api';
import type { ReactNode } from 'react';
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

function NavItem({ path, label, icon: Icon }: { path: string; label: string; icon: typeof Home }) {
  const [location] = useLocation();
  const isActive = location === path;

  return (
    <Link href={path}>
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={cn(
          'flex items-center gap-2 px-4 py-2.5 rounded-xl text-base font-semibold transition-all cursor-pointer',
            isActive
              ? 'text-primary bg-primary/10 border border-primary/20 shadow-[0_0_15px_rgba(var(--primary),0.3)]'
              : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
        )}
      >
        <Icon size={20} strokeWidth={2} />
        <span className="hidden md:block">{label}</span>
      </motion.div>
    </Link>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const currentCity = useWeatherStore(s => s.currentCity);
  const { fetchByLocation } = useWeather();
  const apiKeyMissing = !hasApiKey();

  useEffect(() => {
    if (!currentCity && !apiKeyMissing) {
      // Automatically ask for location access on initial load if no city is set
      fetchByLocation().catch(() => {
        // Silently ignore if user denies
      });
    }
  }, [currentCity, fetchByLocation, apiKeyMissing]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top nav */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="fixed top-0 left-0 right-0 z-50 px-4 py-4"
      >
        <div
          className="max-w-7xl mx-auto flex items-center gap-3 px-6 py-3.5 rounded-2xl glass-panel"
        >
          {/* Nav links */}
          <div className="flex items-center gap-1 flex-1 overflow-x-auto scrollbar-hide">
            {navItems.map(item => (
              <NavItem key={item.path} {...item} />
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3 shrink-0 ml-4">
            {currentCity && (
              <span className="hidden lg:block text-sm text-primary bg-primary/10 border border-primary/20 px-4 py-1.5 rounded-full font-medium">
                {currentCity}
              </span>
            )}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={toggleTheme}
              data-testid="button-theme-toggle"
              className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </motion.button>
          </div>
        </div>
      </motion.nav>

      {/* API key missing — warning banner */}
      {apiKeyMissing && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="fixed top-[76px] left-0 right-0 z-40 px-4"
        >
          <div className="max-w-7xl mx-auto flex items-center gap-3 px-5 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm">
            <AlertTriangle size={16} className="shrink-0" />
            <span>
              <strong>API key not configured.</strong>{' '}
              Set <code className="bg-amber-500/10 px-1.5 py-0.5 rounded text-xs font-mono">VITE_OPENWEATHER_API_KEY</code> in your deployment environment and redeploy.{' '}
              <a
                href="https://openweathermap.org/api"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-amber-300 transition-colors"
              >
                Get a free key →
              </a>
            </span>
          </div>
        </motion.div>
      )}

      {/* Content */}
      <div className={cn('pt-16', apiKeyMissing && 'pt-28')}>
        {children}
      </div>
    </div>
  );
}
