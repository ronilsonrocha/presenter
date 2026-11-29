import { Monitor, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconButton } from './Button';

interface MediaCardProps {
  spatialId?: string;
  title: string;
  isSelected: boolean;
  isRovingTarget?: boolean;
  badge?: string;
  thumbnail: ReactNode;
  onSelect: () => void;
  onProject?: () => void;
  onRemove: () => void;
}

/**
 * Card reutilizável de miniatura 16:9 com suporte a navegação espacial (roving tabindex),
 * seleção, projeção direta e remoção.
 */
export function MediaCard({
  spatialId,
  title,
  isSelected,
  isRovingTarget = isSelected,
  badge,
  thumbnail,
  onSelect,
  onProject,
  onRemove,
}: MediaCardProps) {
  return (
    <div
      className={`rounded-lg border p-1.5 flex flex-col gap-1.5 transition-colors duration-150 ${
        isSelected
          ? 'bg-(--bg-verse-selected) border-(--accent-primary)'
          : 'bg-(--bg-panel) border-(--border-subtle) hover:bg-(--bg-control-subtle)'
      }`}
    >
      <button
        type="button"
        role={spatialId ? 'option' : undefined}
        aria-selected={spatialId ? isSelected : undefined}
        data-spatial-item={spatialId}
        tabIndex={spatialId ? (isRovingTarget ? 0 : -1) : undefined}
        onClick={onSelect}
        className="relative aspect-video w-full rounded-md overflow-hidden bg-(--bg-input) cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-(--accent-primary) focus-visible:outline-offset-2"
      >
        {thumbnail}

        {badge ? (
          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium text-white tabular-nums">
            {badge}
          </span>
        ) : null}
      </button>

      <div className="flex items-center justify-between gap-1 px-0.5">
        <button
          type="button"
          tabIndex={spatialId ? -1 : undefined}
          onClick={onSelect}
          className="min-w-0 flex-1 text-left cursor-pointer"
          title={title}
        >
          <p className="text-[11px] font-medium text-(--text-primary) truncate">{title}</p>
        </button>

        {onProject ? (
          <IconButton
            variant="accent"
            tabIndex={spatialId ? -1 : undefined}
            label={`Projetar ${title}`}
            onClick={onProject}
            className="h-6 w-6 shrink-0"
          >
            <Monitor className="w-3 h-3" aria-hidden="true" />
          </IconButton>
        ) : null}

        <IconButton
          variant="danger"
          tabIndex={spatialId ? -1 : undefined}
          label={`Remover ${title}`}
          onClick={onRemove}
          className="h-6 w-6 shrink-0"
        >
          <Trash2 className="w-3 h-3" aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  );
}
