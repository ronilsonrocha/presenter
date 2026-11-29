import { Monitor, Moon, Sun } from 'lucide-react';
import type { ColorSchemePreference } from '../../hooks/useColorScheme';
import { Modal } from '../ui/Modal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  colorScheme: ColorSchemePreference;
  systemScheme: 'dark' | 'light';
  onChangeColorScheme: (next: ColorSchemePreference) => void;
}

interface ThemeOption {
  id: ColorSchemePreference;
  label: string;
  description: string;
  icon: typeof Moon;
}

/**
 * Modal de Configurações com seletor de tema em 3 estados (Escuro, Claro, Sistema).
 * Utiliza o componente reutilizável <Modal> com animação top-layer.
 */
export function SettingsModal({
  isOpen,
  onClose,
  colorScheme,
  systemScheme,
  onChangeColorScheme,
}: SettingsModalProps) {
  const options: readonly ThemeOption[] = [
    {
      id: 'dark',
      label: 'Escuro',
      description: 'Ideal para ambientes com pouca luz',
      icon: Moon,
    },
    {
      id: 'light',
      label: 'Claro',
      description: 'Interface clara de alto contraste',
      icon: Sun,
    },
    {
      id: 'system',
      label: 'Sistema',
      description: `Automático (${systemScheme === 'dark' ? 'Escuro' : 'Claro'})`,
      icon: Monitor,
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Configurações" maxWidthClassName="max-w-md">
      <div className="space-y-4">
        <section aria-labelledby="theme-section-title" className="space-y-2.5">
          <div>
            <h2
              id="theme-section-title"
              className="text-xs font-semibold tracking-wider uppercase text-(--text-muted)"
            >
              Aparência
            </h2>
            <p className="text-xs text-(--text-secondary) mt-0.5">
              Escolha o esquema de cores da interface do operador.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-labelledby="theme-section-title"
            className="grid grid-cols-3 gap-2"
          >
            {options.map((option) => {
              const Icon = option.icon;
              const isSelected = colorScheme === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChangeColorScheme(option.id)}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1.5 cursor-pointer transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none ${
                    isSelected
                      ? 'bg-(--bg-selected) border-(--accent-primary) text-(--accent-primary-text)'
                      : 'bg-(--bg-control-subtle) border-(--border-subtle) text-(--text-primary) hover:bg-(--bg-control)'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold">{option.label}</span>
                  <span className="text-[10px] leading-tight text-(--text-muted)">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </Modal>
  );
}
