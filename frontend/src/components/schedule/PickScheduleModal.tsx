import { Calendar, Check, ListPlus, Plus } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import type { SchedulePlan } from '../../types/presenter';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface PickScheduleModalProps {
  isOpen: boolean;
  itemLabel: string;
  schedules: readonly SchedulePlan[];
  onClose: () => void;
  onConfirmSchedule: (scheduleId: string) => void;
  onCreateAndAdd: (name: string, date: string | null) => void;
}

function formatDateBr(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Modal de seleção de destino ao clicar em "+ Roteiro" (em Bíblia, Vídeos, Apresentação, Imagens ou Músicas).
 * Lista todos os roteiros criados para o usuário escolher exatamente em qual salvar, com opção de criar um novo na hora.
 */
export function PickScheduleModal({
  isOpen,
  itemLabel,
  schedules,
  onClose,
  onConfirmSchedule,
  onCreateAndAdd,
}: PickScheduleModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Adicionar ao Roteiro"
      maxWidthClassName="max-w-sm"
    >
      {isOpen ? (
        <PickScheduleContent
          itemLabel={itemLabel}
          schedules={schedules}
          onClose={onClose}
          onConfirmSchedule={onConfirmSchedule}
          onCreateAndAdd={onCreateAndAdd}
        />
      ) : null}
    </Modal>
  );
}

interface PickScheduleContentProps {
  itemLabel: string;
  schedules: readonly SchedulePlan[];
  onClose: () => void;
  onConfirmSchedule: (scheduleId: string) => void;
  onCreateAndAdd: (name: string, date: string | null) => void;
}

function PickScheduleContent({
  itemLabel,
  schedules,
  onClose,
  onConfirmSchedule,
  onCreateAndAdd,
}: PickScheduleContentProps) {
  const [isCreating, setIsCreating] = useState(schedules.length === 0);
  const [newName, setNewName] = useState('');
  const [newDate, setNewDate] = useState('');
  const nameId = useId();
  const dateId = useId();

  const handleCreateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      return;
    }
    onCreateAndAdd(trimmed, newDate.trim() !== '' ? newDate : null);
    onClose();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-(--border-subtle) bg-(--bg-control-subtle) px-3 py-2">
        <span className="block text-[10px] font-semibold tracking-wider uppercase text-(--text-muted)">
          Item selecionado
        </span>
        <p className="text-xs font-semibold text-(--text-primary) truncate mt-0.5">{itemLabel}</p>
      </div>

      {!isCreating ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-(--text-secondary)">
              Escolha o roteiro de destino:
            </span>
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-(--accent-primary-text) hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" aria-hidden="true" />
              <span>Novo roteiro</span>
            </button>
          </div>

          <ul className="space-y-1.5 max-h-56 overflow-y-auto custom-scrollbar pr-0.5">
            {schedules.map((schedule) => (
              <li key={schedule.id}>
                <button
                  type="button"
                  onClick={() => {
                    onConfirmSchedule(schedule.id);
                    onClose();
                  }}
                  className="w-full text-left rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) hover:bg-(--bg-selected) hover:border-(--accent-primary) px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors duration-150"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-(--text-primary) truncate">
                      {schedule.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-(--text-muted)">
                      {schedule.date ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          <span>{formatDateBr(schedule.date)}</span>
                        </span>
                      ) : null}
                      <span>
                        {schedule.items.length}{' '}
                        {schedule.items.length === 1 ? 'item' : 'itens'}
                      </span>
                    </div>
                  </div>

                  <ListPlus className="w-4 h-4 text-(--accent-primary) shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <form onSubmit={handleCreateSubmit} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-(--text-primary)">
              Criar roteiro e adicionar item
            </span>
            {schedules.length > 0 ? (
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="text-[11px] text-(--text-muted) hover:text-(--text-primary) cursor-pointer"
              >
                Voltar à lista
              </button>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={nameId} className="text-xs font-medium text-(--text-secondary)">
              Nome do roteiro
            </label>
            <input
              id={nameId}
              type="text"
              autoFocus
              required
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Ex.: Culto de Quarta, Domingo..."
              className="bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none focus:border-(--accent-primary)"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={dateId} className="text-xs font-medium text-(--text-secondary)">
              Data (opcional)
            </label>
            <input
              id={dateId}
              type="date"
              value={newDate}
              onChange={(event) => setNewDate(event.target.value)}
              className="bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) focus:outline-none focus:border-(--accent-primary)"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="accent" size="sm" disabled={newName.trim() === ''}>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Criar e Adicionar</span>
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
