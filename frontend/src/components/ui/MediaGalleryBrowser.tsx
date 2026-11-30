import { ListPlus, Monitor, Plus } from 'lucide-react';
import {
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  useMemo,
  useRef,
  useState,
} from 'react';
import { findSpatialCandidate, type SpatialDirection } from '../../utils/spatialNavigation';
import { Button, IconButton } from './Button';
import { MediaCard } from './MediaCard';
import { Panel, PanelHeader } from './Panel';
import { SearchToolbar } from './SearchToolbar';

export interface BaseMediaItem {
  id: string;
  title: string;
  fileUrl: string | null;
}

interface MediaGalleryBrowserProps<T extends BaseMediaItem> {
  tabLabel: string;
  previewLabel: string;
  emptyPreviewText: string;
  searchPlaceholder: string;
  addButtonLabel: string;
  fileInputLabel: string;
  accept: string;
  listTitle: string;
  emptyListText: string;
  projectButtonLabel: string;
  addToScheduleLabel?: string;
  badgeText: string;
  items?: readonly T[];
  onItemsChange?: (updater: (prev: readonly T[]) => readonly T[]) => void;
  selectedId?: string | null;
  onSelectId?: (id: string | null) => void;
  initialItems: readonly T[];
  filterItem?: (item: T) => boolean;
  leftSidebar?: ReactNode;
  extraToolbarActions?: ReactNode;
  createItemFromFile: (file: File, index: number) => T;
  renderPreview: (item: T) => ReactNode;
  renderThumbnail: (item: T) => ReactNode;
  onProject: (item: T) => void;
  onAddToSchedule?: (item: T) => void;
  onRemoved: (itemId: string) => void;
  onUploadFiles?: (files: FileList) => Promise<void>;
}

function isSpatialDirection(key: string): key is SpatialDirection {
  return key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown';
}

/**
 * Navegador genérico de galeria de mídia (<T extends BaseMediaItem>).
 * Reaproveitado por Apresentação (PDF) e Imagens com suporte a pastas opcionais,
 * navegação espacial via setas do teclado (← ↑ ↓ →), Enter para projetar, busca e remoção.
 */
export function MediaGalleryBrowser<T extends BaseMediaItem>({
  tabLabel,
  previewLabel,
  emptyPreviewText,
  searchPlaceholder,
  addButtonLabel,
  fileInputLabel,
  accept,
  listTitle,
  emptyListText,
  projectButtonLabel,
  addToScheduleLabel = 'Adicionar ao roteiro',
  badgeText,
  items: controlledItems,
  onItemsChange,
  selectedId: controlledSelectedId,
  onSelectId,
  initialItems,
  filterItem,
  leftSidebar,
  extraToolbarActions,
  createItemFromFile,
  renderPreview,
  renderThumbnail,
  onProject,
  onAddToSchedule,
  onRemoved,
  onUploadFiles,
}: MediaGalleryBrowserProps<T>) {
  const [uncontrolledItems, setUncontrolledItems] = useState<readonly T[]>(initialItems);
  const items = controlledItems ?? uncontrolledItems;
  const updateItems = onItemsChange ?? setUncontrolledItems;

  const [searchTerm, setSearchTerm] = useState('');
  const [uncontrolledSelectedId, setUncontrolledSelectedId] = useState<string | null>(
    initialItems[0]?.id ?? null,
  );
  const selectedId = controlledSelectedId !== undefined ? controlledSelectedId : uncontrolledSelectedId;
  const setSelectedId = onSelectId ?? setUncontrolledSelectedId;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (filterItem && !filterItem(item)) {
        return false;
      }
      return query === '' || item.title.toLowerCase().includes(query);
    });
  }, [items, filterItem, searchTerm]);

  // Mantém seleção sincronizada caso a pasta/filtro mude e o item anterior não esteja visível
  const effectiveSelectedId = useMemo(() => {
    if (selectedId && filteredItems.some((item) => item.id === selectedId)) {
      return selectedId;
    }
    return filteredItems[0]?.id ?? null;
  }, [filteredItems, selectedId]);

  const selectedItem = useMemo(
    () => filteredItems.find((item) => item.id === effectiveSelectedId) ?? null,
    [filteredItems, effectiveSelectedId],
  );

  const handleAddFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    if (onUploadFiles) {
      void onUploadFiles(files);
    } else {
      const added = Array.from(files).map(createItemFromFile);
      updateItems((prev) => [...added, ...prev]);
      setSelectedId(added[0].id);
    }
    event.target.value = '';
  };

  const handleRemove = (item: T) => {
    if (item.fileUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(item.fileUrl);
    }

    if (selectedId === item.id) {
      setSelectedId(null);
    }

    onRemoved(item.id);
    updateItems((prev) => prev.filter((entry) => entry.id !== item.id));
  };

  const handleGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const container = gridRef.current;
    if (!container || event.defaultPrevented) {
      return;
    }

    const target = event.nativeEvent.composedPath()[0];
    if (
      target instanceof HTMLElement &&
      target.matches(':read-write, select, input[type="range"], [role="slider"]')
    ) {
      return;
    }

    const activeEl = document.activeElement;
    if (!(activeEl instanceof HTMLElement) || !activeEl.hasAttribute('data-spatial-item')) {
      return;
    }

    if (event.key === 'Enter' && selectedItem) {
      event.preventDefault();
      onProject(selectedItem);
      return;
    }

    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !isSpatialDirection(event.key)
    ) {
      return;
    }

    const candidate = findSpatialCandidate(container, activeEl, event.key);
    if (!candidate) {
      return;
    }

    event.preventDefault();
    const nextId = candidate.getAttribute('data-spatial-item');
    if (nextId) {
      setSelectedId(nextId);
    }
    candidate.focus();
    candidate.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  return (
    <div
      role="tabpanel"
      aria-label={tabLabel}
      className="flex-1 flex flex-col gap-1.5 min-h-0 pt-2"
    >
      {/* Pré-visualização 16:9 + botão de projetar */}
      <Panel className="bg-(--bg-panel) p-2.5 shrink-0">
        {selectedItem ? (
          <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
            <div className="w-40 xl:w-48 2xl:w-64 aspect-video rounded-lg overflow-hidden border border-(--border-strong) bg-(--bg-input) shrink-0 relative flex items-center justify-center">
              {renderPreview(selectedItem)}
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-(--text-muted)">
                  {previewLabel}
                </span>
                <p className="text-xs font-semibold text-(--text-primary) truncate">
                  {selectedItem.title}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] text-(--text-faint)">
                  Use as setas ← ↑ ↓ → para navegar · Enter para projetar
                </span>

                <div className="flex items-center gap-1.5">
                  {onAddToSchedule ? (
                    <IconButton
                      variant="default"
                      label={addToScheduleLabel}
                      onClick={() => onAddToSchedule(selectedItem)}
                    >
                      <ListPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    </IconButton>
                  ) : null}

                  <Button
                    variant="accent"
                    size="xs"
                    onClick={() => onProject(selectedItem)}
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{projectButtonLabel}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-24 flex items-center justify-center text-xs text-(--text-muted)">
            {emptyPreviewText}
          </div>
        )}
      </Panel>

      {/* Barra de pesquisa + botões de adicionar arquivos */}
      <SearchToolbar
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder={searchPlaceholder}
        ariaLabel={searchPlaceholder}
        searchButtonLabel={`Buscar em ${tabLabel}`}
        rightActions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              multiple
              onChange={handleAddFiles}
              className="sr-only"
              aria-label={fileInputLabel}
            />
            <Button
              variant="default"
              size="md"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{addButtonLabel}</span>
            </Button>
            {extraToolbarActions}
          </>
        }
      />

      {/* Área inferior: coluna opcional de pastas + grade de miniaturas 16:9 */}
      <div className="flex-1 flex gap-2 min-h-0">
        {leftSidebar}

        <Panel className="flex-1 min-w-0">
          <PanelHeader
            title={listTitle}
            rightSlot={
              <span className="text-[11px] text-(--text-muted) tabular-nums">
                {filteredItems.length} {filteredItems.length === 1 ? 'arquivo' : 'arquivos'}
              </span>
            }
          />

          <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5">
            {filteredItems.length > 0 ? (
              <div
                ref={gridRef}
                role="listbox"
                aria-label={listTitle}
                onKeyDown={handleGridKeyDown}
                className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] 2xl:grid-cols-[repeat(auto-fill,minmax(195px,1fr))] gap-2.5"
              >
                {filteredItems.map((item) => (
                  <MediaCard
                    key={item.id}
                    spatialId={item.id}
                    title={item.title}
                    isSelected={item.id === effectiveSelectedId}
                    badge={badgeText}
                    thumbnail={renderThumbnail(item)}
                    onSelect={() => setSelectedId(item.id)}
                    onRemove={() => handleRemove(item)}
                  />
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center py-8 text-xs text-(--text-muted)">
                {emptyListText}
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
