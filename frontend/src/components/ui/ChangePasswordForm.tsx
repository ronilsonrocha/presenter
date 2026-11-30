import { CheckCircle2, KeyRound } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useTransientMessage } from '../../hooks/useTransientMessage';
import { verifyStoredPassword } from '../../utils/preacher';
import { Button } from './Button';
import { PasswordField } from './PasswordField';

interface ChangePasswordFormProps {
  profileLabel: string;
  storedPassword: string | null;
  fieldNamePrefix: string;
  submitLabel?: string;
  columnsClassName?: string;
  onSavePassword: (newPassword: string) => void;
  onCancel?: () => void;
}

/**
 * Formulário reutilizável (padrão DRY) para troca de senha com 3 campos
 * (senha atual, nova senha e confirmar nova senha) mantendo toggle de visualização.
 */
export function ChangePasswordForm({
  profileLabel,
  storedPassword,
  fieldNamePrefix,
  submitLabel = 'Salvar nova senha',
  columnsClassName = 'space-y-3',
  onSavePassword,
  onCancel,
}: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useTransientMessage(5000);

  const clearFeedback = () => {
    if (errorMessage) {
      setErrorMessage('');
    }
    if (successMessage) {
      setSuccessMessage(null);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccessMessage(null);

    if (!verifyStoredPassword(storedPassword, currentPassword)) {
      setErrorMessage('A senha atual não confere.');
      return;
    }

    const trimmedNew = newPassword.trim();
    if (trimmedNew.length < 4) {
      setErrorMessage('A nova senha deve ter pelo menos 4 caracteres.');
      return;
    }

    if (trimmedNew !== confirmPassword.trim()) {
      setErrorMessage('A confirmação da nova senha não confere.');
      return;
    }

    setErrorMessage('');
    onSavePassword(trimmedNew);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSuccessMessage(`Senha de ${profileLabel} atualizada com sucesso.`);
  };

  return (
    <form method="POST" onSubmit={handleSubmit} className="space-y-3">
      <div className={columnsClassName}>
        <PasswordField
          label="Senha atual"
          name={`${fieldNamePrefix}_current_password`}
          value={currentPassword}
          onChange={(value) => {
            setCurrentPassword(value);
            clearFeedback();
          }}
          autoComplete="current-password"
          placeholder="Sua senha atual..."
        />

        <PasswordField
          label="Nova senha"
          name={`${fieldNamePrefix}_new_password`}
          value={newPassword}
          onChange={(value) => {
            setNewPassword(value);
            clearFeedback();
          }}
          autoComplete="new-password"
          placeholder="Mín. 4 caracteres..."
        />

        <PasswordField
          label="Confirmar nova senha"
          name={`${fieldNamePrefix}_confirm_password`}
          value={confirmPassword}
          onChange={(value) => {
            setConfirmPassword(value);
            clearFeedback();
          }}
          autoComplete="new-password"
          placeholder="Repita a nova senha..."
        />
      </div>

      {errorMessage ? (
        <p role="alert" aria-live="polite" className="text-[11px] text-rose-500">
          {errorMessage}
        </p>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 flex items-center gap-2 text-xs text-(--text-primary)"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2 pt-1">
        {onCancel ? (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Voltar
          </Button>
        ) : null}
        <Button type="submit" variant="accent" size="sm">
          <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{submitLabel}</span>
        </Button>
      </div>
    </form>
  );
}
