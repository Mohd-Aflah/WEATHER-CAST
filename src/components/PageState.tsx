import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { CloudOff, Loader2, Search } from 'lucide-react';
import { useWeatherStore } from '@/lib/store';
import { GlassCard } from './GlassCard';

/** Shown by data pages before any location has loaded: a spinner while loading, otherwise a prompt. */
export function NoWeatherData({ message = 'Search for a city to see its weather.' }: { message?: string }) {
  const isLoading = useWeatherStore((s) => s.isLoading);
  const error = useWeatherStore((s) => s.error);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      {isLoading ? (
        <div className="flex flex-col items-center gap-3 text-muted-foreground" role="status">
          <Loader2 size={32} className="animate-spin text-primary" />
          <span className="text-sm">Loading weather…</span>
        </div>
      ) : (
        <GlassCard className="p-8 text-center max-w-sm flex flex-col items-center gap-4">
          <CloudOff size={40} className="text-primary" strokeWidth={1.5} />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">No location selected</h2>
            <p className="text-muted-foreground text-sm">{error ?? message}</p>
          </div>
          <Link
            href="/#search"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
          >
            <Search size={16} /> Search a City
          </Link>
        </GlassCard>
      )}
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  return (
    <motion.h1
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-2xl font-bold text-foreground mb-6"
    >
      {title}
      {subtitle && <span className="text-foreground/60 text-base font-normal ml-2">— {subtitle}</span>}
    </motion.h1>
  );
}

export function SectionTitle({ children, className = 'mb-4' }: { children: ReactNode; className?: string }) {
  return (
    <h3 className={`text-sm font-semibold text-foreground/70 uppercase tracking-wide ${className}`}>{children}</h3>
  );
}

/** Fade-and-rise wrapper used for staggered card entrances. */
export function Reveal({ delay = 0, className, children }: { delay?: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
