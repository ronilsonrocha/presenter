import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { ScheduleItem, ScheduleItemKind, SchedulePlan } from '../../types/presenter';
import { Button, IconButton } from '../ui/Button';
import { Panel } from '../ui/Panel';
import { ScheduleFormModal } from './ScheduleFormModal';

interface ScheduleSidebarProps {
  schedules: readonly SchedulePlan[];
  activeScheduleId: string | null;
  activeItemId: string | null;
  onSelectSchedule: (scheduleId: string) => void;
  onCreateSchedule: (name: string, date: string | null) => void;
  onUpdateSchedule: (scheduleId: string, name: string, date: string | null) => void;
  onDeleteSchedule: (scheduleId: string) => void;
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

function formatDateBr(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Painel lateral esquerdo ("Roteiro").
 * Permite criar, selecionar, editar (nome e data opcional) e excluir roteiros,
 * além de organizar e executar os itens adicionados pelas abas do sistema.
 */
export function ScheduleSidebar({
  schedules,
  activeScheduleId,
  activeItemId,
  onSelectSchedule,
  onCreateSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onSelectItem,
  onMoveItem,
  onRemoveItem,
}: ScheduleSidebarProps) {
  const [formState, setFormState] = useState<{ open: boolean; mode: 'create' | 'edit' }>({
    open: false,
    mode: 'create',
  });

  const activeSchedule =
    schedules.find((schedule) => schedule.id === activeScheduleId) ?? null;
  const items = activeSchedule?.items ?? [];

  return (
    <aside className="w-64 shrink-0 flex flex-col min-h-0" aria-label="Roteiro do culto">
      <Panel className="flex-1 bg-(--bg-panel)">
        {/* Cabeçalho com título e botão Novo */}
        <div className="px-3 py-2 border-b border-(--border-subtle) flex items-center justify-between gap-2 shrink-0">
          <h2 className="text-sm font-bold text-(--text-primary)">Roteiro</h2>
          <Button
            variant="default"
            size="xs"
            onClick={() => setFormState({ open: true, mode: 'create' })}
          >
            <Plus className="w-3 h-3" aria-hidden="true" />
            <span>Novo</span>
          </Button>
        </div>

        {/* Seletor de roteiro ativo + Editar / Excluir */}
        <div className="px-2.5 py-2 border-b border-(--border-subtle) space-y-1.5 shrink-0">
          {schedules.length > 0 ? (
            <>
              <div className="flex items-center gap-1">
                <select
                  value={activeSchedule?.id ?? ''}
                  onChange={(event) => onSelectSchedule(event.target.value)}
                  aria-label="Selecionar roteiro"
                  className="min-w-0 flex-1 bg-(--bg-input) border border-(--border-subtle) rounded-md px-2 py-1 text-xs font-medium text-(--text-primary) focus:outline-none focus:border-(--accent-primary) cursor-pointer"
                >
                  {schedules.map((schedule) => (
                    <option key={schedule.id} value={schedule.id} className="bg-(--bg-panel)">
                      {schedule.name}
                    </option>
                  ))}
                </select>

                <IconButton
                  label="Editar roteiro"
                  disabled={!activeSchedule}
                  onClick={() => setFormState({ open: true, mode: 'edit' })}
                  className="h-7 w-7"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                </IconButton>

                <IconButton
                  variant="danger"
                  label="Excluir roteiro"
                  disabled={!activeSchedule}
                  onClick={() => {
                    if (activeSchedule) {
                      onDeleteSchedule(activeSchedule.id);
                    }
                  }}
                  className="h-7 w-7"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </IconButton>
              </div>

              {activeSchedule?.date ? (
                <div className="flex items-center gap-1.5 text-[11px] text-(--text-muted) px-0.5">
                  <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{formatDateBr(activeSchedule.date)}</span>
                </div>
              ) : null}
            </>
          ) : (
            <p className="text-[11px] text-(--text-muted) text-center py-0.5">
              Nenhum roteiro criado. Clique em <strong>Novo</strong>.
            </p>
          )}
        </div>

        {/* Lista ordenada do roteiro ativo */}
        <div className="flex-1 min-h-0 flex flex-col">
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
                {activeSchedule
                  ? 'Este roteiro está vazio. Use o botão + Roteiro nas abas para adicionar itens.'
                  : 'Crie um roteiro em + Novo para organizar sua programação.'}
              </p>
            </div>
          )}
        </div>
      </Panel>

      <ScheduleFormModal
        isOpen={formState.open}
        mode={formState.mode}
        initialName={formState.mode === 'edit' ? (activeSchedule?.name ?? '') : ''}
        initialDate={formState.mode === 'edit' ? (activeSchedule?.date ?? null) : null}
        onClose={() => setFormState((prev) => ({ ...prev, open: false }))}
        onSubmit={(name, date) => {
          if (formState.mode === 'create') {
            onCreateSchedule(name, date);
          } else if (activeSchedule) {
            onUpdateSchedule(activeSchedule.id, name, date);
          }
        }}
      />
    </aside>
  );
}
