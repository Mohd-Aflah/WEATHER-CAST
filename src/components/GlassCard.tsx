import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
  onClick?: () => void;
}

export function GlassCard({ children, className, hover = false, glow = true, onClick }: Props) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={hover ? { scale: 1.02, y: -2 } : {}}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={cn(
        'rounded-2xl border backdrop-blur-xl relative overflow-hidden',
        'bg-white/[0.04] dark:bg-white/[0.03]',
        'border-white/10 dark:border-white/[0.08]',
        onClick && 'cursor-pointer',
        className
      )}
      style={glow ? {
        boxShadow: '0 0 30px rgba(139,92,246,0.12), inset 0 1px 0 rgba(255,255,255,0.06)',
      } : undefined}
    >
      {children}
    </motion.div>
  );
}
