import { motion } from 'framer-motion';
import type { Transition, TargetAndTransition } from 'framer-motion';
import {
  Zap, CloudDrizzle, CloudRain, Snowflake, Wind,
  Sun, Cloud, CloudFog, CloudLightning, Cloudy,
} from 'lucide-react';
import { getWeatherCondition } from '@/lib/weather-api';
import type { LucideIcon } from 'lucide-react';

interface Props {
  weatherId: number;
  size?: number;
  className?: string;
}

interface IconConfig {
  icon: LucideIcon;
  animation: TargetAndTransition;
  transition: Transition;
  color: string;
}

const iconConfigs: Record<string, IconConfig> = {
  thunderstorm: {
    icon: CloudLightning,
    animation: { scale: [1, 1.1, 1] },
    transition: { repeat: Infinity, duration: 0.8, repeatType: 'reverse' },
    color: '#fbbf24',
  },
  drizzle: {
    icon: CloudDrizzle,
    animation: { y: [0, 3, 0] },
    transition: { repeat: Infinity, duration: 1.5, ease: 'easeInOut' as const },
    color: '#60a5fa',
  },
  rain: {
    icon: CloudRain,
    animation: { y: [0, 4, 0] },
    transition: { repeat: Infinity, duration: 1.2, ease: 'easeInOut' as const },
    color: '#3b82f6',
  },
  snow: {
    icon: Snowflake,
    animation: { rotate: [0, 360] },
    transition: { repeat: Infinity, duration: 8, ease: 'linear' as const },
    color: '#bfdbfe',
  },
  atmosphere: {
    icon: CloudFog,
    animation: { opacity: [0.7, 1, 0.7] },
    transition: { repeat: Infinity, duration: 2 },
    color: '#94a3b8',
  },
  clear: {
    icon: Sun,
    animation: { rotate: [0, 360] },
    transition: { repeat: Infinity, duration: 20, ease: 'linear' as const },
    color: '#fbbf24',
  },
  clouds: {
    icon: Cloud,
    animation: { x: [0, 4, 0] },
    transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' as const },
    color: '#94a3b8',
  },
};

function getIconConfig(weatherId: number): IconConfig {
  const condition = getWeatherCondition(weatherId);
  if (condition === 'clouds' && weatherId === 802) {
    return { ...iconConfigs.clouds, icon: Cloudy };
  }
  return iconConfigs[condition] ?? iconConfigs.clouds;
}

export function WeatherIcon({ weatherId, size = 48, className }: Props) {
  const { icon: Icon, animation, transition, color } = getIconConfig(weatherId);

  return (
    <motion.div
      animate={animation}
      transition={transition}
      className={className}
      style={{ display: 'inline-flex' }}
    >
      <Icon size={size} color={color} strokeWidth={1.5} />
    </motion.div>
  );
}

const smallIcons: Record<string, LucideIcon> = {
  thunderstorm: Zap,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: Snowflake,
  atmosphere: Wind,
  clear: Sun,
  clouds: Cloud,
};

const smallColors: Record<string, string> = {
  thunderstorm: '#fbbf24', drizzle: '#60a5fa', rain: '#3b82f6',
  snow: '#bfdbfe', atmosphere: '#94a3b8', clear: '#fbbf24', clouds: '#94a3b8',
};

export function SmallWeatherIcon({ weatherId, size = 24 }: { weatherId: number; size?: number }) {
  const condition = getWeatherCondition(weatherId);
  const Icon = smallIcons[condition] ?? Cloud;
  return <Icon size={size} color={smallColors[condition] ?? '#94a3b8'} strokeWidth={1.5} />;
}
