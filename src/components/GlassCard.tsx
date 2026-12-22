import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
}

const base =
  'rounded-2xl border backdrop-blur-xl relative overflow-hidden ' +
  'bg-white/70 border-slate-200/80 dark:bg-white/[0.03] dark:border-white/[0.08]';

const glowStyle = {
  boxShadow: '0 0 30px rgba(139,92,246,0.12), inset 0 1px 0 rgba(255,255,255,0.06)',
};

export function GlassCard({ children, className, hover = false, glow = true }: Props) {
  const style = glow ? glowStyle : undefined;

  // Only pay for a motion component when the card actually animates.
  if (!hover) {
    return (
      <div className={cn(base, className)} style={style}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={cn(base, className)}
      style={style}
    >
      {children}
    </motion.div>
  );
}
