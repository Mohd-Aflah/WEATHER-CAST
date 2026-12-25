import { motion } from 'framer-motion';
import type { Transition, TargetAndTransition } from 'framer-motion';
import {
  Zap, CloudDrizzle, CloudRain, Snowflake, Wind,
  Sun, Cloud, CloudFog, CloudLightning, Cloudy, Moon, CloudMoon,
} from 'lucide-react';
import { getWeatherCondition, isNightIcon } from '@/lib/weather-api';
import type { LucideIcon } from 'lucide-react';

interface Props {
  weatherId: number;
  /** OpenWeatherMap icon code — used to show a moon instead of a sun at night. */
  icon?: string;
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

const nightClear: IconConfig = {
  icon: Moon,
  animation: { rotate: [-6, 6, -6] },
  transition: { repeat: Infinity, duration: 8, ease: 'easeInOut' as const },
  color: '#c7d2fe',
};

const isFewClouds = (weatherId: number) => weatherId === 801 || weatherId === 802;

function getIconConfig(weatherId: number, night: boolean): IconConfig {
  const condition = getWeatherCondition(weatherId);
  if (night && condition === 'clear') return nightClear;
  if (night && isFewClouds(weatherId)) return { ...iconConfigs.clouds, icon: CloudMoon };
  if (condition === 'clouds' && weatherId === 802) {
    return { ...iconConfigs.clouds, icon: Cloudy };
  }
  return iconConfigs[condition] ?? iconConfigs.clouds;
}

export function WeatherIcon({ weatherId, icon, size = 48, className }: Props) {
  const { icon: Icon, animation, transition, color } = getIconConfig(weatherId, isNightIcon(icon));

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

export function SmallWeatherIcon({ weatherId, icon, size = 24 }: Omit<Props, 'className'>) {
  const condition = getWeatherCondition(weatherId);
  if (isNightIcon(icon)) {
    if (condition === 'clear') return <Moon size={size} color="#a5b4fc" strokeWidth={1.5} />;
    if (isFewClouds(weatherId)) return <CloudMoon size={size} color="#94a3b8" strokeWidth={1.5} />;
  }
  const Icon = smallIcons[condition] ?? Cloud;
  return <Icon size={size} color={smallColors[condition] ?? '#94a3b8'} strokeWidth={1.5} />;
}
