import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconButton } from './Button';

interface SearchToolbarProps {
  value: string;
  onChange?: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  searchButtonLabel: string;
  readOnly?: boolean;
  rightActions?: ReactNode;
}

/**
 * Barra de busca reutilizável (padrão DRY) compartilhada entre Bíblia, Músicas e Vídeos.
 * Permite acoplar botões extras à direita (como "Adicionar Música" e "Adicionar Vídeos").
 */
export function SearchToolbar({
  value,
  onChange,
  placeholder,
  ariaLabel,
  searchButtonLabel,
  readOnly = false,
  rightActions,
}: SearchToolbarProps) {
  return (
    <div className="bg-(--bg-panel) border border-(--border-subtle) rounded-xl p-2 flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
      <div className="flex-1 min-w-44 bg-(--bg-input) border border-(--border-subtle) rounded-lg px-2.5 py-1.5 flex items-center gap-2">
        <Search className="w-3.5 h-3.5 text-(--text-muted) shrink-0" aria-hidden="true" />
        <input
          type="search"
          readOnly={readOnly}
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="w-full bg-transparent text-xs text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none"
        />
      </div>

      <IconButton variant="accent" size="md" label={searchButtonLabel}>
        <Search className="w-4 h-4" aria-hidden="true" />
      </IconButton>

      {rightActions}
    </div>
  );
}
