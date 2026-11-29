import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  Plus,
  Trash2,
} from 'lucide-react';
import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import type { ScheduleItem, ScheduleItemKind } from '../../types/presenter';
import { Button, IconButton } from '../ui/Button';
import { Panel } from '../ui/Panel';

interface ScheduleSidebarProps {
  items: readonly ScheduleItem[];
  activeItemId: string | null;
  onAddFiles: (files: FileList) => void;
  onSelectItem: (item: ScheduleItem) => void;
  onMoveItem: (itemId: string, direction: -1 | 1) => void;
  onRemoveItem: (itemId: string) => void;
}

const KIND_META: Record<ScheduleItemKind, { label: string; icon: typeof ImageIcon }> = {
  bible: { label: 'Bíblia', icon: BookOpen },
  image: { label: 'Imagem', icon: ImageIcon },
  presentation: { label: 'PDF', icon: FileText },
  video: { label: 'Vídeo', icon: Film },
  music: { label: 'Música', icon: Music },
};

/**
 * Painel lateral esquerdo ("Roteiro").
 * Mantém referências internas (links) ordenadas para imagens, PDFs, vídeos, músicas e versículos,
 * permitindo arrastar arquivos do PC, reordenar a sequência e clicar para projetar.
 */
export function ScheduleSidebar({
  items,
  activeItemId,
  onAddFiles,
  onSelectItem,
  onMoveItem,
  onRemoveItem,
}: ScheduleSidebarProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onAddFiles(files);
    }
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDraggingOver) {
      setIsDraggingOver(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingOver(false);
    if (event.dataTransfer.files.length > 0) {
      onAddFiles(event.dataTransfer.files);
    }
  };

  return (
    <aside className="w-60 shrink-0 flex flex-col min-h-0" aria-label="Roteiro do culto">
      <Panel
        className={`flex-1 bg-(--bg-panel) transition-colors duration-150 ${
          isDraggingOver ? 'border-(--accent-primary) ring-1 ring-(--accent-primary)' : ''
        }`}
      >
        {/* Cabeçalho centralizado */}
        <div className="px-3 py-2.5 border-b border-(--border-subtle) flex items-center justify-center shrink-0">
          <h2 className="text-sm font-bold text-(--text-primary)">Roteiro</h2>
        </div>

        {/* Lista ordenada ou área para arrastar arquivos */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="flex-1 min-h-0 flex flex-col"
        >
          {items.length > 0 ? (
            <ol
              className="flex-1 overflow-y-auto custom-scrollbar p-1.5 space-y-1"
              aria-label="Ordem da apresentação"
            >
              {items.map((item, index) => {
                const meta = KIND_META[item.kind];
                const Icon = meta.icon;
                const isActive = item.id === activeItemId;

                return (
                  <li
                    key={item.id}
                    className={`rounded-lg border p-1.5 flex items-center gap-1.5 transition-colors duration-150 ${
                      isActive
                        ? 'bg-(--bg-verse-selected) border-(--accent-primary)'
                        : 'bg-(--bg-control-subtle) border-(--border-subtle) hover:bg-(--bg-control)'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
                      title={item.title}
                    >
                      <span className="text-[10px] font-bold text-(--text-muted) tabular-nums w-4 text-center shrink-0">
                        {index + 1}
                      </span>
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-(--accent-primary)' : 'text-(--text-secondary)'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-medium text-(--text-primary) truncate">
                          {item.title}
                        </span>
                        <span className="block text-[10px] text-(--text-muted) truncate">
                          {item.subtitle ?? meta.label}
                        </span>
                      </span>
                    </button>

                    <div className="flex items-center shrink-0">
                      <IconButton
                        label={`Mover ${item.title} para cima`}
                        disabled={index === 0}
                        onClick={() => onMoveItem(item.id, -1)}
                        className="h-5 w-5 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronUp className="w-3 h-3" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={`Mover ${item.title} para baixo`}
                        disabled={index === items.length - 1}
                        onClick={() => onMoveItem(item.id, 1)}
                        className="h-5 w-5 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronDown className="w-3 h-3" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        variant="danger"
                        label={`Remover ${item.title} do roteiro`}
                        onClick={() => onRemoveItem(item.id)}
                        className="h-5 w-5"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </IconButton>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="flex-1 flex items-center justify-center p-5 text-center">
              <p className="text-xs leading-relaxed text-(--text-muted)">
                Arraste arquivos aqui para adicionar ao roteiro
              </p>
            </div>
          )}
        </div>
      </Panel>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf,.pdf,video/*,audio/*"
        multiple
        onChange={handleFileInput}
        className="sr-only"
        aria-label="Selecionar arquivos para o roteiro"
      />

      {/* Ação inferior fixa fora do card principal, conforme layout */}
      <Button
        variant="default"
        size="md"
        onClick={() => fileInputRef.current?.click()}
        className="w-full mt-2 bg-(--bg-panel) border-(--border-subtle) text-xs font-medium"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Adicionar Arquivos...</span>
      </Button>
    </aside>
  );
}
