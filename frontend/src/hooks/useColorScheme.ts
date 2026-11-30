import { useCallback, useEffect, useState } from 'react';

export type ColorSchemePreference = 'dark' | 'light' | 'system';

const STORAGE_KEY = 'color-scheme';

function readStoredPreference(): ColorSchemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    if (stored === 'light dark') {
      return 'system';
    }
  } catch {
    // Fallback seguro caso localStorage esteja indisponível
  }
  return 'dark';
}

function getSystemScheme(): 'dark' | 'light' {
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function syncMetaColorScheme(preference: ColorSchemePreference): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', preference === 'system' ? 'light dark' : preference);
  }
}

/**
 * Hook para gerenciar a preferência de tema (Escuro, Claro ou Sistema).
 * Sincroniza <meta name="color-scheme">, localStorage e eventos cross-tab (`storage`).
 */
export function useColorScheme(forceLight = false) {
  const [preference, setPreferenceState] = useState<ColorSchemePreference>(readStoredPreference);
  const [systemScheme, setSystemScheme] = useState<'dark' | 'light'>(getSystemScheme);

  useEffect(() => {
    syncMetaColorScheme(forceLight ? 'light' : preference);
  }, [preference, forceLight]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setSystemScheme(event.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setPreferenceState(readStoredPreference());
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setPreference = useCallback(
    (next: ColorSchemePreference) => {
      setPreferenceState(next);
      try {
        if (next === 'system') {
          localStorage.setItem(STORAGE_KEY, 'light dark');
        } else {
          localStorage.setItem(STORAGE_KEY, next);
        }
      } catch {
        // Continua funcionando em memória mesmo se storage estiver bloqueado
      }
      syncMetaColorScheme(forceLight ? 'light' : next);
    },
    [forceLight],
  );

  return {
    preference,
    systemScheme,
    setPreference,
  };
}
