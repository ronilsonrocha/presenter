import { useCallback, useEffect, useState } from 'react';

const DEFAULT_DURATION_MS = 5000;

/**
 * Gerencia mensagens temporárias de feedback que desaparecem automaticamente após `durationMs`.
 * Usa identificador único por exibição para reiniciar a contagem mesmo com texto idêntico.
 */
export function useTransientMessage(durationMs: number = DEFAULT_DURATION_MS) {
  const [entry, setEntry] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    if (!entry) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setEntry(null);
    }, durationMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [entry, durationMs]);

  const showMessage = useCallback((text: string | null) => {
    setEntry(text ? { id: Date.now() + Math.random(), text } : null);
  }, []);

  return [entry?.text ?? null, showMessage] as const;
}
