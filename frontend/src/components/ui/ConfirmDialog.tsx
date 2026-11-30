import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  question: string;
  description: string;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Diálogo reutilizável (DRY) para confirmações destrutivas.
 * Direciona automaticamente o foco inicial para a ação segura ("Não") ao abrir.
 */
export function ConfirmDialog({
  isOpen,
  title,
  question,
  description,
  cancelLabel = 'Não',
  confirmLabel = 'Sim, excluir',
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const frameId = requestAnimationFrame(() => {
      cancelButtonRef.current?.focus();
    });
    return () => cancelAnimationFrame(frameId);
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={title} maxWidthClassName="max-w-sm">
      <div className="space-y-4">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs space-y-1">
            <p className="font-semibold text-(--text-primary)">{question}</p>
            <p className="text-(--text-secondary) leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
          <Button ref={cancelButtonRef} variant="default" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={onConfirm}
            className="bg-rose-600 border-rose-500 text-white font-semibold hover:bg-rose-500"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
