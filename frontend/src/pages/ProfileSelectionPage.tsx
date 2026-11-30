import {
  Building2,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Button } from '../components/ui/Button';
import { ChangePasswordForm } from '../components/ui/ChangePasswordForm';
import { Modal } from '../components/ui/Modal';
import { Panel } from '../components/ui/Panel';
import { PasswordField } from '../components/ui/PasswordField';
import { ProfileAvatar } from '../components/ui/ProfileAvatar';
import type { ChurchProfile, PreacherProfile } from '../types/presenter';
import { getPreacherInitials, verifyStoredPassword } from '../utils/preacher';

interface ProfileSelectionPageProps {
  church: ChurchProfile;
  preachers: readonly PreacherProfile[];
  adminPassword: string | null;
  onEnterAdmin: () => void;
  onSelectPreacher: (preacher: PreacherProfile) => void;
  onUpdateAdminPassword: (newPassword: string) => void;
  onUpdatePreacherPassword: (preacherId: string, newPassword: string) => void;
  onLogoutChurch: () => void;
}

type PendingAuthTarget =
  | { kind: 'admin' }
  | { kind: 'preacher'; preacherId: string };

type ModalViewMode =
  | 'password'
  | 'first-access-sent'
  | 'create-password'
  | 'change-password'
  | 'forgot-confirm'
  | 'forgot-sent';

/**
 * Etapa 2 do acesso: exibe à esquerda os dados da igreja conectada e na área principal
 * os perfis dos pregadores + perfil Admin com foto personalizada, detecção automática de
 * primeiro acesso por e-mail, troca de senha e redefinição individual por perfil.
 */
export function ProfileSelectionPage({
  church,
  preachers,
  adminPassword,
  onEnterAdmin,
  onSelectPreacher,
  onUpdateAdminPassword,
  onUpdatePreacherPassword,
  onLogoutChurch,
}: ProfileSelectionPageProps) {
  const [authTarget, setAuthTarget] = useState<PendingAuthTarget | null>(null);
  const [modalMode, setModalMode] = useState<ModalViewMode>('password');
  const [profilePassword, setProfilePassword] = useState('');
  const [newLinkPassword, setNewLinkPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [statusBanner, setStatusBanner] = useState('');

  const targetPreacher =
    authTarget?.kind === 'preacher'
      ? (preachers.find((item) => item.id === authTarget.preacherId) ?? null)
      : null;

  const isFirstAccessFlow =
    authTarget?.kind === 'preacher' && targetPreacher !== null && !targetPreacher.hasPassword;

  const handleOpenAuth = (target: PendingAuthTarget) => {
    setProfilePassword('');
    setNewLinkPassword('');
    setPasswordError('');
    setStatusBanner('');

    if (target.kind === 'preacher') {
      const clickedPreacher = preachers.find((item) => item.id === target.preacherId);
      setModalMode(clickedPreacher && !clickedPreacher.hasPassword ? 'first-access-sent' : 'password');
    } else {
      setModalMode('password');
    }

    setAuthTarget(target);
  };

  const handleConfirmProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const expectedPassword =
      authTarget?.kind === 'admin' ? adminPassword : (targetPreacher?.password ?? null);

    if (!verifyStoredPassword(expectedPassword, profilePassword)) {
      setPasswordError('Senha incorreta. Tente novamente ou use Trocar/Esqueci minha senha.');
      return;
    }

    const currentTarget = authTarget;
    const resolvedPreacher = targetPreacher;
    setAuthTarget(null);
    setProfilePassword('');
    setPasswordError('');
    setStatusBanner('');

    if (currentTarget?.kind === 'admin') {
      onEnterAdmin();
    } else if (resolvedPreacher) {
      onSelectPreacher(resolvedPreacher);
    }
  };

  const handleSavePasswordFromLink = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newLinkPassword.trim();
    if (trimmed.length < 4) {
      setPasswordError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }

    if (authTarget?.kind === 'admin') {
      onUpdateAdminPassword(trimmed);
    } else if (targetPreacher) {
      onUpdatePreacherPassword(targetPreacher.id, trimmed);
    }

    setNewLinkPassword('');
    setProfilePassword('');
    setPasswordError('');
    setStatusBanner(
      isFirstAccessFlow
        ? 'Senha criada com sucesso! Agora você já pode entrar normalmente no seu perfil.'
        : 'Senha redefinida com sucesso! Entre com a sua nova senha.',
    );
    setModalMode('password');
  };

  const recoveryEmail = targetPreacher ? targetPreacher.email : church.email;
  const activeProfileName = targetPreacher ? targetPreacher.name : 'Admin';
  const storedPasswordForTarget =
    authTarget?.kind === 'admin' ? adminPassword : (targetPreacher?.password ?? null);

  const getModalTitle = (): string => {
    switch (modalMode) {
      case 'first-access-sent':
        return `Primeiro acesso — ${activeProfileName}`;
      case 'create-password':
        return isFirstAccessFlow
          ? `Criar senha — ${activeProfileName}`
          : `Nova senha — ${activeProfileName}`;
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
        {/* Telinha lateral com nome e dados da igreja */}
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

        {/* Área principal com todos os perfis da igreja + card Admin */}
        <main className="flex-1 flex flex-col">
          <Panel className={`flex-1 ${panelSurfaceClass} p-6`}>
            <div className="mb-6">
              <h2 className="text-lg font-bold text-(--text-primary)">Selecione o seu perfil</h2>
              <p className="text-xs text-(--text-muted) mt-1">
                Escolha um perfil de pregador para abrir a projeção ou acesse o{' '}
                <strong>Admin</strong> para gerenciar a igreja.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5 xl:gap-4">
              {/* Perfil Admin destacado (representa a igreja, sem foto) */}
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

              {/* Cards de todos os pregadores cadastrados na igreja */}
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

      {/* Modal de autenticação, primeiro acesso automático, troca de senha e redefinição por e-mail */}
      <Modal
        isOpen={authTarget !== null}
        onClose={() => setAuthTarget(null)}
        title={getModalTitle()}
        maxWidthClassName="max-w-sm"
      >
        {modalMode === 'password' ? (
          <form method="POST" onSubmit={handleConfirmProfile} className="space-y-4">
            {statusBanner ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2 text-xs text-(--text-primary)"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{statusBanner}</span>
              </div>
            ) : null}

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
              <Button type="submit" variant="accent" size="sm">
                Entrar
              </Button>
            </div>
          </form>
        ) : modalMode === 'first-access-sent' ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-(--accent-primary)/30 bg-(--bg-selected)/60 p-3 flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-(--accent-primary) shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-(--text-primary)">
                  Primeiro acesso detectado
                </p>
                <p className="text-(--text-secondary) leading-relaxed">
                  Como este perfil ainda não tem senha, enviamos automaticamente um link de criação
                  de senha para <strong>{recoveryEmail}</strong>.
                </p>
              </div>
            </div>

            <p className="text-[11px] text-(--text-muted) leading-relaxed">
              Ao abrir o link no seu e-mail e criar sua senha, basta voltar ao seu perfil e entrar
              normalmente.
            </p>

            <div className="flex flex-col gap-2 pt-2 border-t border-(--border-subtle)">
              <Button
                variant="accent"
                size="sm"
                className="w-full"
                onClick={() => {
                  setPasswordError('');
                  setNewLinkPassword('');
                  setModalMode('create-password');
                }}
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Abrir link do e-mail para criar senha</span>
              </Button>
              <Button variant="ghost" size="sm" className="w-full" onClick={() => setAuthTarget(null)}>
                Fechar
              </Button>
            </div>
          </div>
        ) : modalMode === 'create-password' ? (
          <form method="POST" onSubmit={handleSavePasswordFromLink} className="space-y-4">
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              {isFirstAccessFlow
                ? `Crie sua senha de acesso para ${activeProfileName} (${recoveryEmail}).`
                : `Defina a nova senha para ${activeProfileName} (${recoveryEmail}).`}
            </p>

            <PasswordField
              label="Nova senha"
              name="created_profile_password"
              value={newLinkPassword}
              onChange={(value) => {
                setNewLinkPassword(value);
                if (passwordError) {
                  setPasswordError('');
                }
              }}
              autoComplete="new-password"
              placeholder="Mínimo de 4 caracteres"
              autoFocus
              errorMessage={passwordError}
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setModalMode(isFirstAccessFlow ? 'first-access-sent' : 'forgot-sent')
                }
              >
                Voltar
              </Button>
              <Button type="submit" variant="accent" size="sm">
                Salvar senha e voltar ao perfil
              </Button>
            </div>
          </form>
        ) : modalMode === 'change-password' ? (
          <ChangePasswordForm
            profileLabel={activeProfileName}
            storedPassword={storedPasswordForTarget}
            fieldNamePrefix="modal_profile"
            submitLabel="Salvar nova senha"
            onSavePassword={(nextPassword) => {
              if (authTarget?.kind === 'admin') {
                onUpdateAdminPassword(nextPassword);
              } else if (targetPreacher) {
                onUpdatePreacherPassword(targetPreacher.id, nextPassword);
              }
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
              perfil, sem alterar a senha atual até a confirmação e sem interferir em outros
              pregadores:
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
              <Button variant="accent" size="sm" onClick={() => setModalMode('forgot-sent')}>
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enviar link de redefinição</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-(--text-primary)">Link enviado com sucesso</p>
                <p className="text-(--text-secondary)">
                  Verifique o e-mail <strong>{recoveryEmail}</strong> para criar sua nova senha.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-(--border-subtle)">
              <Button
                variant="accent"
                size="sm"
                className="w-full"
                onClick={() => {
                  setPasswordError('');
                  setNewLinkPassword('');
                  setModalMode('create-password');
                }}
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Abrir link do e-mail para redefinir</span>
              </Button>
              <Button variant="ghost" size="sm" className="w-full" onClick={() => setAuthTarget(null)}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
