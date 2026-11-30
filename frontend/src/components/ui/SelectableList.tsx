import type { ReactNode } from 'react';
import { Panel, PanelHeader } from './Panel';

interface SelectableListProps<T> {
  title: string;
  items: readonly T[];
  selectedKey: string | number;
  getKey: (item: T) => string | number;
  renderLabel: (item: T) => ReactNode;
  onSelect?: (item: T) => void;
  centered?: boolean;
  className?: string;
}

/**
 * Coluna de lista selecionável genérica (<T>).
 * O uso de TypeScript Generics permite reaproveitar o mesmo componente para strings (livros)
 * e números (capítulos) com segurança total de tipos e sem recorrer a `any`.
 */
export function SelectableList<T>({
  title,
  items,
  selectedKey,
  getKey,
  renderLabel,
  onSelect,
  centered = false,
  className = '',
}: SelectableListProps<T>) {
  return (
    <Panel className={className}>
      <PanelHeader title={title} centered={centered} />
      <ul
        className="flex-1 overflow-y-auto custom-scrollbar py-1"
        role="listbox"
        aria-label={title}
      >
        {items.map((item) => {
          const key = getKey(item);
          const isSelected = key === selectedKey;

          return (
            <li key={key} role="option" aria-selected={isSelected}>
              <button
                type="button"
                onClick={() => onSelect?.(item)}
                className={`w-full px-3 py-1.5 text-[13px] cursor-pointer flex items-center transition-colors duration-150 ${
                  centered ? 'justify-center' : 'justify-start text-left'
                } ${
                  isSelected
                    ? 'bg-(--bg-selected) text-(--accent-primary-text) font-semibold border-l-2 border-(--accent-primary)'
                    : 'text-(--text-primary) border-l-2 border-transparent hover:bg-(--bg-control-subtle)'
                }`}
              >
                <span className="truncate">{renderLabel(item)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
