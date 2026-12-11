import { useCallback, useEffect, useState } from 'react';

export type AManoTheme = 'light' | 'dark';

const STORAGE_KEY_THEME = 'amano_theme_v1';
const EVENT_THEME = 'amano:theme-change';

function leerTemaInicial(): AManoTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    if (document.documentElement.classList.contains('dark')) return 'dark';
    return 'light';
  } catch {
    return 'light';
  }
}

function aplicarTemaDOM(theme: AManoTheme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#0D1726' : '#1456A0');
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState<AManoTheme>(() => leerTemaInicial());

  useEffect(() => {
    aplicarTemaDOM(theme);
  }, [theme]);

  useEffect(() => {
    const handleSync = () => {
      setThemeState(leerTemaInicial());
    };
    window.addEventListener(EVENT_THEME, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(EVENT_THEME, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const setTheme = useCallback((nuevo: AManoTheme) => {
    setThemeState(nuevo);
    aplicarTemaDOM(nuevo);
    try {
      window.localStorage.setItem(STORAGE_KEY_THEME, nuevo);
    } catch {
      // ignorar
    }
    window.dispatchEvent(new CustomEvent(EVENT_THEME));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  };
}
