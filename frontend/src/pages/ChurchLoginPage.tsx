import { Building2, CheckCircle2, LogIn, Mail, ShieldCheck } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Panel } from '../components/ui/Panel';
import { PasswordField } from '../components/ui/PasswordField';

interface ChurchLoginPageProps {
  defaultEmail: string;
  onLoginSuccess: (email: string, stayConnected: boolean) => void;
}

/**
 * Etapa 1 do acesso SaaS: login da Igreja usando e-mail específico e senha,
 * com opção de permanecer conectado e recuperação de senha por e-mail.
 */
export function ChurchLoginPage({ defaultEmail, onLoginSuccess }: ChurchLoginPageProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [stayConnected, setStayConnected] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(defaultEmail);
  const [resetSent, setResetSent] = useState(false);

  const emailId = useId();
  const stayConnectedId = useId();
  const resetEmailId = useId();
  const titleId = useId();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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
    onLoginSuccess(trimmedEmail, stayConnected);
  };

  const handleOpenReset = () => {
    setResetEmail(email.trim() || defaultEmail);
    setResetSent(false);
    setIsResetModalOpen(true);
  };

  const handleSendResetLink = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      return;
    }
    setResetSent(true);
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

        <form method="POST" onSubmit={handleSubmit} aria-labelledby={titleId} className="space-y-4">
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

          <Button type="submit" variant="accent" size="md" className="w-full py-2.5 text-sm">
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Entrar na Igreja</span>
          </Button>
        </form>

        <p className="mt-5 text-[11px] text-center text-(--text-faint)">
          Prévia frontend: informe o e-mail e qualquer senha para acessar os perfis da igreja.
        </p>
      </Panel>

      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Redefinir senha da igreja"
        maxWidthClassName="max-w-sm"
      >
        {!resetSent ? (
          <form method="POST" onSubmit={handleSendResetLink} className="space-y-4">
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              Informe o e-mail da igreja. Enviaremos um link temporário para redefinir a senha sem
              alterar a senha atual até a confirmação.
            </p>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={resetEmailId} className="text-xs font-medium text-(--text-secondary)">
                E-mail cadastrado
              </label>
              <input
                id={resetEmailId}
                type="email"
                required
                autoFocus
                value={resetEmail}
                onChange={(event) => setResetEmail(event.target.value)}
                autoComplete="email"
                className="bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) focus:outline-none focus:border-(--accent-primary)"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
              <Button variant="ghost" size="sm" onClick={() => setIsResetModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="accent" size="sm">
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enviar link</span>
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-(--text-primary)">Link de redefinição enviado</p>
                <p className="text-(--text-secondary)">
                  Um link temporário foi enviado para <strong>{resetEmail}</strong>.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="accent" size="sm" onClick={() => setIsResetModalOpen(false)}>
                Entendi
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
