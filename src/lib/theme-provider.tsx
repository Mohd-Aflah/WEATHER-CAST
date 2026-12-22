import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type Theme = 'dark' | 'light';

interface ThemeCtx {
  theme: Theme;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'wc-theme';
const Ctx = createContext<ThemeCtx>({ theme: 'dark', toggleTheme: () => {} });

function readTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.style.colorScheme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage unavailable (private mode) — theme still applies for this session
    }
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

/** Axis / grid colours for charts that follow the active theme. */
export function useChartColors() {
  const { theme } = useTheme();
  return theme === 'dark'
    ? { text: 'rgba(255,255,255,0.45)', grid: 'rgba(255,255,255,0.06)', axis: 'rgba(255,255,255,0.1)', tooltipBg: 'rgba(9,9,11,0.85)', tooltipText: '#fff' }
    : { text: 'rgba(15,23,42,0.55)', grid: 'rgba(15,23,42,0.08)', axis: 'rgba(15,23,42,0.15)', tooltipBg: 'rgba(255,255,255,0.95)', tooltipText: '#0f172a' };
}
