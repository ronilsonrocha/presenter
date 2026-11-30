import { Building2, LogIn, Mail, ShieldCheck } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { requestPasswordReset } from '../api/accounts';
import { ApiError } from '../api/client';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Panel } from '../components/ui/Panel';
import { PasswordField } from '../components/ui/PasswordField';
import { StatusBanner } from '../components/ui/StatusBanner';
import { TextField } from '../components/ui/TextField';

interface ChurchLoginPageProps {
  defaultEmail: string;
  onLoginSuccess: (email: string, password: string, stayConnected: boolean) => Promise<void>;
}

/**
 * Etapa 1 do acesso SaaS: login da Igreja usando e-mail e senha validados na API Django,
 * com opção de permanecer conectado e recuperação de senha por e-mail.
 */
export function ChurchLoginPage({ defaultEmail, onLoginSuccess }: ChurchLoginPageProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [stayConnected, setStayConnected] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(defaultEmail);
  const [resetSent, setResetSent] = useState(false);
  const [isResetSubmitting, setIsResetSubmitting] = useState(false);

  const emailId = useId();
  const stayConnectedId = useId();
  const titleId = useId();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Informe um e-mail válido da igreja.');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Digite a senha da conta da igreja.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      await onLoginSuccess(trimmedEmail, password, stayConnected);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível conectar ao servidor. Verifique se o backend está ativo.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenReset = () => {
    setResetEmail(email.trim() || defaultEmail);
    setResetSent(false);
    setIsResetModalOpen(true);
  };

  const handleSendResetLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = resetEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      return;
    }
    setIsResetSubmitting(true);
    try {
      await requestPasswordReset({ email: trimmed });
      setResetSent(true);
    } finally {
      setIsResetSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-(--bg-app) text-(--text-primary) flex items-center justify-center p-4 xl:p-8">
      <Panel className="w-full max-w-md xl:max-w-lg bg-(--bg-panel) p-6 sm:p-7 xl:p-8 shadow-xl">
        <div className="flex flex-col items-center text-center gap-2 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-(--bg-selected) border border-(--accent-primary)/40 flex items-center justify-center">
            <Building2 className="w-6 h-6 text-(--accent-primary)" aria-hidden="true" />
          </div>
          <h1 id={titleId} className="text-lg font-bold text-(--text-primary)">
            Church Presenter
          </h1>
          <p className="text-xs text-(--text-muted)">
            Entre com o e-mail e a senha cadastrados para a sua igreja
          </p>
        </div>

        <form
          method="POST"
          onSubmit={(e) => void handleSubmit(e)}
          aria-labelledby={titleId}
          className="space-y-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={emailId} className="text-xs font-medium text-(--text-secondary)">
              E-mail da igreja <span aria-hidden="true">*</span>
            </label>
            <input
              id={emailId}
              name="church_email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errorMessage) {
                  setErrorMessage('');
                }
              }}
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="igreja@exemplo.com"
              required
              className="w-full bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-sm text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none focus:border-(--accent-primary)"
            />
          </div>

          <div className="space-y-1.5">
            <PasswordField
              label="Senha da igreja"
              name="church_password"
              value={password}
              onChange={(value) => {
                setPassword(value);
                if (errorMessage) {
                  setErrorMessage('');
                }
              }}
              autoComplete="current-password"
              placeholder="Digite a senha de acesso..."
            />

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-2">
                <input
                  id={stayConnectedId}
                  name="stay_connected"
                  type="checkbox"
                  checked={stayConnected}
                  onChange={(event) => setStayConnected(event.target.checked)}
                  className="w-3.5 h-3.5 accent-(--accent-primary) cursor-pointer"
                />
                <label
                  htmlFor={stayConnectedId}
                  className="inline-flex items-center gap-1 text-xs text-(--text-secondary) hover:text-(--text-primary) cursor-pointer select-none"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-(--accent-primary)" aria-hidden="true" />
                  <span>Permanecer conectado</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleOpenReset}
                className="text-[11px] font-medium text-(--accent-primary-text) hover:underline cursor-pointer"
              >
                Esqueci minha senha
              </button>
            </div>
          </div>

          {errorMessage ? (
            <p role="alert" aria-live="polite" className="text-xs text-rose-500">
              {errorMessage}
            </p>
          ) : null}

          <Button type="submit" variant="accent" size="md" className="w-full" disabled={isSubmitting}>
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>{isSubmitting ? 'Entrando...' : 'Entrar na Igreja'}</span>
          </Button>
        </form>
      </Panel>

      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Recuperar acesso da igreja"
        maxWidthClassName="max-w-sm"
      >
        {resetSent ? (
          <div className="space-y-4">
            <StatusBanner
              title="Link de recuperação enviado"
              message={
                <>
                  Se o cadastro existir, enviamos instruções para <strong>{resetEmail}</strong>.
                </>
              }
            />

            <div className="flex justify-end">
              <Button variant="accent" size="sm" onClick={() => setIsResetModalOpen(false)}>
                Entendi
              </Button>
            </div>
          </div>
        ) : (
          <form method="POST" onSubmit={(e) => void handleSendResetLink(e)} className="space-y-4">
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              Informe o e-mail de acesso cadastrado para receber um link de redefinição de senha.
            </p>

            <TextField
              label="E-mail da conta"
              name="church_reset_email"
              type="email"
              value={resetEmail}
              onChange={(event) => setResetEmail(event.target.value)}
              placeholder="igreja@exemplo.com"
              autoFocus
              required
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
              <Button variant="ghost" size="sm" onClick={() => setIsResetModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="accent" size="sm" disabled={isResetSubmitting}>
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isResetSubmitting ? 'Enviando...' : 'Enviar link'}</span>
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
