import {
  Building2,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Phone,
  ShieldCheck,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import {
  authenticateProfile,
  changeAuthenticatedPassword,
  requestFirstAccessLink,
  requestPasswordReset,
} from '../api/accounts';
import { ApiError, clearAuthTokens } from '../api/client';
import { Button } from '../components/ui/Button';
import { ChangePasswordForm } from '../components/ui/ChangePasswordForm';
import { Modal } from '../components/ui/Modal';
import { Panel } from '../components/ui/Panel';
import { PasswordField } from '../components/ui/PasswordField';
import { ProfileAvatar } from '../components/ui/ProfileAvatar';
import { StatusBanner } from '../components/ui/StatusBanner';
import type { ColorSchemePreference } from '../hooks/useColorScheme';
import type { ChurchProfile, PreacherProfile } from '../types/presenter';
import { getPreacherInitials } from '../utils/preacher';

interface ProfileSelectionPageProps {
  church: ChurchProfile;
  preachers: readonly PreacherProfile[];
  colorScheme: ColorSchemePreference;
  systemScheme: 'dark' | 'light';
  onChangeColorScheme: (next: ColorSchemePreference) => void;
  onEnterAdmin: () => Promise<void> | void;
  onSelectPreacher: (preacher: PreacherProfile) => Promise<void> | void;
  onLogoutChurch: () => void;
}

type PendingAuthTarget =
  | { kind: 'admin' }
  | { kind: 'preacher'; preacherId: string };

type ModalViewMode =
  | 'password'
  | 'first-access-sent'
  | 'change-password'
  | 'forgot-confirm'
  | 'forgot-sent';

/**
 * Etapa 2 do acesso: exibe à esquerda os dados da igreja conectada e na área principal
 * os perfis dos pregadores + perfil Admin autenticados via SimpleJWT no backend Django.
 */
export function ProfileSelectionPage({
  church,
  preachers,
  colorScheme,
  systemScheme,
  onChangeColorScheme,
  onEnterAdmin,
  onSelectPreacher,
  onLogoutChurch,
}: ProfileSelectionPageProps) {
  const effectiveScheme = colorScheme === 'system' ? systemScheme : colorScheme;
  const isDark = effectiveScheme === 'dark';
  const [authTarget, setAuthTarget] = useState<PendingAuthTarget | null>(null);
  const [modalMode, setModalMode] = useState<ModalViewMode>('password');
  const [profilePassword, setProfilePassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [statusBanner, setStatusBanner] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const targetPreacher =
    authTarget?.kind === 'preacher'
      ? (preachers.find((item) => item.id === authTarget.preacherId) ?? null)
      : null;

  const handleOpenAuth = (target: PendingAuthTarget) => {
    setProfilePassword('');
    setPasswordError('');
    setStatusBanner('');

    if (target.kind === 'preacher') {
      const clickedPreacher = preachers.find((item) => item.id === target.preacherId);
      if (clickedPreacher && !clickedPreacher.hasPassword) {
        setModalMode('first-access-sent');
        setAuthTarget(target);
        void requestFirstAccessLink(clickedPreacher.id).catch(() => {
          // Mantém feedback visual amigável mesmo em caso de limite de envio
        });
        return;
      }
    }

    setModalMode('password');
    setAuthTarget(target);
  };

  const handleConfirmProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authTarget || !profilePassword.trim()) {
      setPasswordError('Digite a senha do perfil.');
      return;
    }

    setPasswordError('');
    setIsSubmitting(true);
    try {
      await authenticateProfile(authTarget, profilePassword);
      const currentTarget = authTarget;
      const resolvedPreacher = targetPreacher;
      setAuthTarget(null);
      setProfilePassword('');
      setStatusBanner('');

      if (currentTarget.kind === 'admin') {
        await onEnterAdmin();
      } else if (resolvedPreacher) {
        await onSelectPreacher(resolvedPreacher);
      }
    } catch (error) {
      setPasswordError(
        error instanceof ApiError
          ? error.message
          : 'Senha incorreta. Tente novamente ou use Trocar/Esqueci minha senha.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!authTarget) {
      return;
    }
    setIsSubmitting(true);
    try {
      await requestPasswordReset(
        authTarget.kind === 'admin'
          ? { isAdmin: true }
          : { preacherId: authTarget.preacherId },
      );
      setModalMode('forgot-sent');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeProfileName = targetPreacher ? targetPreacher.name : 'Admin';
  const recoveryEmail = targetPreacher?.email ? targetPreacher.email : 'e-mail cadastrado deste perfil';

  const getModalTitle = (): string => {
    switch (modalMode) {
      case 'first-access-sent':
        return `Primeiro acesso — ${activeProfileName}`;
      case 'change-password':
        return `Trocar senha — ${activeProfileName}`;
      case 'forgot-confirm':
      case 'forgot-sent':
        return `Redefinir senha — ${activeProfileName}`;
      default:
        return authTarget?.kind === 'admin'
          ? 'Acesso Administrativo'
          : `Entrar como ${activeProfileName}`;
    }
  };

  const hasCustomBackground = Boolean(church.backgroundImageUrl);
  const panelSurfaceClass = hasCustomBackground
    ? 'bg-(--bg-panel)/90 backdrop-blur-md shadow-2xl'
    : 'bg-(--bg-panel)';
  const churchStreetLine = [church.street.trim(), church.number.trim()].filter(Boolean).join(', ');
  const churchLocationLine = [churchStreetLine, church.city.trim()].filter(Boolean).join(' · ');

  return (
    <div className="relative min-h-screen w-full bg-(--bg-app) text-(--text-primary) p-4 sm:p-6 xl:p-8 flex items-center justify-center overflow-hidden">
      {church.backgroundImageUrl ? (
        <>
          <img
            src={church.backgroundImageUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-slate-950/45 pointer-events-none"
          />
        </>
      ) : null}

      <div className="relative z-10 w-full max-w-6xl 2xl:max-w-7xl flex flex-col md:flex-row gap-4 xl:gap-5 min-h-120">
        <aside className="w-full md:w-72 xl:w-80 2xl:w-88 shrink-0 flex flex-col" aria-label="Dados da igreja">
          <Panel className={`flex-1 ${panelSurfaceClass} p-5 justify-between gap-5`}>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-(--bg-selected) border border-(--accent-primary)/40 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-(--accent-primary)" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block text-[10px] font-semibold tracking-wider uppercase text-(--accent-primary-text) bg-(--bg-selected) px-2 py-0.5 rounded-full">
                    {church.planLabel}
                  </span>
                  <h1 className="text-base font-bold text-(--text-primary) mt-1 leading-snug">
                    {church.name}
                  </h1>
                </div>
              </div>

              <dl className="space-y-2.5 pt-3 border-t border-(--border-subtle) text-xs">
                <div className="flex items-center gap-2 text-(--text-secondary)">
                  <Mail className="w-3.5 h-3.5 text-(--text-muted) shrink-0" aria-hidden="true" />
                  <dd className="truncate">{church.email}</dd>
                </div>
                <div className="flex items-start gap-2 text-(--text-secondary)">
                  <MapPin className="w-3.5 h-3.5 text-(--text-muted) shrink-0 mt-0.5" aria-hidden="true" />
                  <dd className="min-w-0 space-y-0.5">
                    <span className="block leading-snug">{churchLocationLine || church.city}</span>
                    {church.referencePoint.trim() ? (
                      <span className="block text-[11px] text-(--text-muted)">
                        Ref.: {church.referencePoint.trim()}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div className="flex items-center gap-2 text-(--text-secondary)">
                  <Phone className="w-3.5 h-3.5 text-(--text-muted) shrink-0" aria-hidden="true" />
                  <dd className="truncate">{church.phone}</dd>
                </div>
                <div className="flex items-center gap-2 text-(--text-secondary)">
                  <User className="w-3.5 h-3.5 text-(--text-muted) shrink-0" aria-hidden="true" />
                  <dd className="truncate">{church.pastorLead}</dd>
                </div>
                <div className="flex items-center gap-2 text-(--text-secondary)">
                  <Users className="w-3.5 h-3.5 text-(--text-muted) shrink-0" aria-hidden="true" />
                  <dd>
                    {preachers.length}{' '}
                    {preachers.length === 1 ? 'pregador cadastrado' : 'pregadores cadastrados'}
                  </dd>
                </div>
              </dl>
            </div>

            <Button variant="default" size="md" onClick={onLogoutChurch} className="w-full text-xs">
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sair</span>
            </Button>
          </Panel>
        </aside>

        <main className="flex-1 flex flex-col">
          <Panel className={`flex-1 ${panelSurfaceClass} p-6`}>
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-(--text-primary)">Selecione o seu perfil</h2>
                <p className="text-xs text-(--text-muted) mt-1">
                  Escolha um perfil de pregador para abrir a projeção ou acesse o{' '}
                  <strong>Admin</strong> para gerenciar a igreja.
                </p>
              </div>

              {/* Alternador rápido de tema (Dia/Sol vs Noite/Lua) acessível para todos na tela de perfis */}
              <div
                role="group"
                aria-label="Tema de aparência da tela"
                className="inline-flex items-center rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-0.5 shrink-0"
              >
                <button
                  type="button"
                  aria-label="Modo claro (Dia)"
                  aria-pressed={!isDark}
                  title="Modo claro"
                  onClick={() => onChangeColorScheme('light')}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors duration-150 ${
                    !isDark
                      ? 'bg-(--accent-primary) text-(--accent-primary-contrast) shadow-sm'
                      : 'text-(--text-muted) hover:text-(--text-primary)'
                  }`}
                >
                  <Sun className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Modo escuro (Noite)"
                  aria-pressed={isDark}
                  title="Modo escuro"
                  onClick={() => onChangeColorScheme('dark')}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors duration-150 ${
                    isDark
                      ? 'bg-(--accent-primary) text-(--accent-primary-contrast) shadow-sm'
                      : 'text-(--text-muted) hover:text-(--text-primary)'
                  }`}
                >
                  <Moon className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5 xl:gap-4">
              <button
                type="button"
                onClick={() => handleOpenAuth({ kind: 'admin' })}
                className="rounded-2xl border-2 border-dashed border-(--accent-primary)/70 bg-(--bg-selected)/50 hover:bg-(--bg-selected) p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer transition-colors duration-150"
              >
                <div className="w-16 h-16 rounded-2xl bg-(--accent-primary) text-(--accent-primary-contrast) flex items-center justify-center shadow-sm">
                  <ShieldCheck className="w-8 h-8" aria-hidden="true" />
                </div>
                <div>
                  <span className="block text-sm font-bold text-(--text-primary)">Admin</span>
                  <span className="block text-[11px] text-(--accent-primary-text) font-medium">
                    Gerenciar igreja
                  </span>
                </div>
              </button>

              {preachers.map((preacher) => (
                <button
                  key={preacher.id}
                  type="button"
                  onClick={() => handleOpenAuth({ kind: 'preacher', preacherId: preacher.id })}
                  className="rounded-2xl border border-(--border-subtle) bg-(--bg-control-subtle) hover:bg-(--bg-control) hover:border-(--accent-primary) p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer transition-colors duration-150"
                >
                  <ProfileAvatar
                    photoUrl={preacher.photoUrl}
                    alt={preacher.name}
                    initials={getPreacherInitials(preacher.firstName, preacher.lastName)}
                    backgroundColor={preacher.avatarColor}
                    className="w-16 h-16 rounded-2xl text-lg shadow-sm"
                  />
                  <div className="min-w-0 w-full space-y-0.5">
                    <span className="block text-sm font-semibold text-(--text-primary) truncate">
                      {preacher.name}
                    </span>
                    <span className="block text-[11px] text-(--text-muted) truncate">
                      {preacher.roleLabel}
                    </span>
                    {!preacher.hasPassword ? (
                      <span className="inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                        1º acesso
                      </span>
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          </Panel>
        </main>
      </div>

      <Modal
        isOpen={authTarget !== null}
        onClose={() => setAuthTarget(null)}
        title={getModalTitle()}
        maxWidthClassName="max-w-sm"
      >
        {modalMode === 'password' ? (
          <form method="POST" onSubmit={(e) => void handleConfirmProfile(e)} className="space-y-4">
            {statusBanner ? <StatusBanner message={statusBanner} /> : null}

            <div className="space-y-2">
              <PasswordField
                label={authTarget?.kind === 'admin' ? 'Senha do Admin' : 'Senha do perfil'}
                name="profile_password"
                value={profilePassword}
                onChange={(value) => {
                  setProfilePassword(value);
                  if (passwordError) {
                    setPasswordError('');
                  }
                }}
                autoComplete="current-password"
                autoFocus
                errorMessage={passwordError}
              />

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordError('');
                    setStatusBanner('');
                    setModalMode('change-password');
                  }}
                  className="text-[11px] font-medium text-(--text-secondary) hover:text-(--text-primary) hover:underline cursor-pointer"
                >
                  Trocar senha
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPasswordError('');
                    setStatusBanner('');
                    setModalMode('forgot-confirm');
                  }}
                  className="text-[11px] font-medium text-(--accent-primary-text) hover:underline cursor-pointer"
                >
                  Esqueci minha senha
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
              <Button variant="ghost" size="sm" onClick={() => setAuthTarget(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="accent" size="sm" disabled={isSubmitting}>
                {isSubmitting ? 'Verificando...' : 'Entrar'}
              </Button>
            </div>
          </form>
        ) : modalMode === 'first-access-sent' ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-(--accent-primary)/30 bg-(--bg-selected)/60 p-3 flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-(--accent-primary) shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-(--text-primary)">Primeiro acesso detectado</p>
                <p className="text-(--text-secondary) leading-relaxed">
                  Enviamos automaticamente um link de criação de senha para{' '}
                  <strong>{recoveryEmail}</strong>.
                </p>
              </div>
            </div>

            <p className="text-[11px] text-(--text-muted) leading-relaxed">
              Abra o link recebido no seu e-mail (ou no console do servidor em desenvolvimento) para
              definir sua senha pessoal com segurança.
            </p>

            <div className="flex justify-end pt-2 border-t border-(--border-subtle)">
              <Button variant="accent" size="sm" onClick={() => setAuthTarget(null)}>
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Entendi</span>
              </Button>
            </div>
          </div>
        ) : modalMode === 'change-password' ? (
          <ChangePasswordForm
            profileLabel={activeProfileName}
            fieldNamePrefix="modal_profile"
            submitLabel="Salvar nova senha"
            onSavePassword={async (currentPwd, nextPwd, confirmPwd) => {
              if (!authTarget) {
                return;
              }
              await authenticateProfile(authTarget, currentPwd);
              await changeAuthenticatedPassword(currentPwd, nextPwd, confirmPwd);
              clearAuthTokens();
              setProfilePassword('');
              setPasswordError('');
              setStatusBanner('Senha alterada com sucesso! Entre com sua nova senha.');
              setModalMode('password');
            }}
            onCancel={() => {
              setPasswordError('');
              setModalMode('password');
            }}
          />
        ) : modalMode === 'forgot-confirm' ? (
          <div className="space-y-4">
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              Enviaremos um link exclusivo de redefinição de senha para o e-mail cadastrado deste
              perfil, sem interferir em outros usuários:
            </p>

            <div className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) px-3 py-2.5 flex items-center gap-2">
              <Mail className="w-4 h-4 text-(--accent-primary) shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-(--text-primary) truncate">
                {recoveryEmail}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
              <Button variant="ghost" size="sm" onClick={() => setModalMode('password')}>
                Voltar
              </Button>
              <Button
                variant="accent"
                size="sm"
                disabled={isSubmitting}
                onClick={() => void handleSendResetEmail()}
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSubmitting ? 'Enviando...' : 'Enviar link de redefinição'}</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <StatusBanner
              title="Link enviado com sucesso"
              message={
                <>
                  Verifique <strong>{recoveryEmail}</strong> e acesse o link para criar sua nova senha.
                </>
              }
            />

            <div className="flex justify-end pt-2 border-t border-(--border-subtle)">
              <Button variant="accent" size="sm" onClick={() => setAuthTarget(null)}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
