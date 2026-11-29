import { type FormEvent, useId, useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface ScheduleFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialName: string;
  initialDate: string | null;
  onClose: () => void;
  onSubmit: (name: string, date: string | null) => void;
}

/**
 * Formulário reutilizável para criar ou editar um roteiro (nome + data opcional).
 * Separado em subcomponente interno montado apenas quando aberto para manter o estado limpo sem efeitos.
 */
export function ScheduleFormModal({
  isOpen,
  mode,
  initialName,
  initialDate,
  onClose,
  onSubmit,
}: ScheduleFormModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'create' ? 'Novo Roteiro' : 'Editar Roteiro'}
      maxWidthClassName="max-w-sm"
    >
      {isOpen ? (
        <ScheduleFormContent
          key={`${mode}-${initialName}-${initialDate ?? ''}`}
          mode={mode}
          initialName={initialName}
          initialDate={initialDate}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}

interface ScheduleFormContentProps {
  mode: 'create' | 'edit';
  initialName: string;
  initialDate: string | null;
  onClose: () => void;
  onSubmit: (name: string, date: string | null) => void;
}

function ScheduleFormContent({
  mode,
  initialName,
  initialDate,
  onClose,
  onSubmit,
}: ScheduleFormContentProps) {
  const [name, setName] = useState(initialName);
  const [date, setDate] = useState(initialDate ?? '');
  const nameInputId = useId();
  const dateInputId = useId();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }
    onSubmit(trimmed, date.trim() !== '' ? date : null);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={nameInputId} className="text-xs font-medium text-(--text-secondary)">
          Nome do roteiro
        </label>
        <input
          id={nameInputId}
          type="text"
          autoFocus
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ex.: Domingo à noite, Quarta-feira..."
          className="bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none focus:border-(--accent-primary)"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={dateInputId} className="text-xs font-medium text-(--text-secondary)">
            Data (opcional)
          </label>
          {date ? (
            <button
              type="button"
              onClick={() => setDate('')}
              className="text-[11px] text-(--text-muted) hover:text-(--text-primary) cursor-pointer"
            >
              Limpar data
            </button>
          ) : null}
        </div>
        <input
          id={dateInputId}
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) focus:outline-none focus:border-(--accent-primary)"
        />
      </div>

      <div className="pt-2 border-t border-(--border-subtle) flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" variant="accent" size="sm" disabled={name.trim() === ''}>
          {mode === 'create' ? 'Criar Roteiro' : 'Salvar Alterações'}
        </Button>
      </div>
    </form>
  );
}
