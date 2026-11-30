import { KeyRound } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ApiError } from '../../api/client';
import { useTransientMessage } from '../../hooks/useTransientMessage';
import { Button } from './Button';
import { PasswordField } from './PasswordField';
import { StatusBanner } from './StatusBanner';

interface ChangePasswordFormProps {
  profileLabel: string;
  fieldNamePrefix: string;
  submitLabel?: string;
  columnsClassName?: string;
  onSavePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string,
  ) => Promise<void> | void;
  onCancel?: () => void;
}

/**
 * Formulário reutilizável (padrão DRY) para troca de senha com 3 campos
 * (senha atual, nova senha e confirmar nova senha) validado pela API Django.
 */
export function ChangePasswordForm({
  profileLabel,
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useTransientMessage(5000);

  const clearFeedback = () => {
    if (errorMessage) {
      setErrorMessage('');
    }
    if (successMessage) {
      setSuccessMessage(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccessMessage(null);

    if (!currentPassword.trim()) {
      setErrorMessage('Informe a senha atual.');
      return;
    }

    if (newPassword.trim().length < 6) {
      setErrorMessage('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('A confirmação da nova senha não confere.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      await onSavePassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage(`Senha de ${profileLabel} atualizada com sucesso.`);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Não foi possível atualizar a senha. Tente novamente.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form method="POST" onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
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
          placeholder="Mín. 6 caracteres..."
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

      {successMessage ? <StatusBanner message={successMessage} /> : null}

      <div className="flex items-center justify-end gap-2">
        {onCancel ? (
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" variant="accent" size="sm" disabled={isSubmitting}>
          <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isSubmitting ? 'Salvando...' : submitLabel}</span>
        </Button>
      </div>
    </form>
  );
}
