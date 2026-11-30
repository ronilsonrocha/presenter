import { Monitor, Moon, Sun } from 'lucide-react';
import { changeAuthenticatedPassword } from '../../api/accounts';
import type { ColorSchemePreference } from '../../hooks/useColorScheme';
import type { PreacherProfile } from '../../types/presenter';
import { getPreacherInitials } from '../../utils/preacher';
import { AvatarPhotoField } from '../ui/AvatarPhotoField';
import { ChangePasswordForm } from '../ui/ChangePasswordForm';
import { Modal } from '../ui/Modal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePreacher: PreacherProfile;
  onUpdatePreacherPhoto: (preacherId: string, photoUrl: string | null) => void;
  onUploadPreacherPhotoFile?: (file: File | null) => Promise<void>;
  colorScheme: ColorSchemePreference;
  systemScheme: 'dark' | 'light';
  onChangeColorScheme: (next: ColorSchemePreference) => void;
}

interface ThemeOption {
  id: ColorSchemePreference;
  label: string;
  description: string;
  icon: typeof Moon;
}

/**
 * Modal de Configurações com seletor de tema em 3 estados (Escuro, Claro, Sistema).
 * Utiliza o componente reutilizável <Modal> com animação top-layer.
 */
export function SettingsModal({
  isOpen,
  onClose,
  activePreacher,
  onUpdatePreacherPhoto,
  onUploadPreacherPhotoFile,
  colorScheme,
  systemScheme,
  onChangeColorScheme,
}: SettingsModalProps) {
  const options: readonly ThemeOption[] = [
    {
      id: 'dark',
      label: 'Escuro',
      description: 'Ideal para ambientes com pouca luz',
      icon: Moon,
    },
    {
      id: 'light',
      label: 'Claro',
      description: 'Interface clara de alto contraste',
      icon: Sun,
    },
    {
      id: 'system',
      label: 'Sistema',
      description: `Automático (${systemScheme === 'dark' ? 'Escuro' : 'Claro'})`,
      icon: Monitor,
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Configurações" maxWidthClassName="max-w-md">
      <div className="space-y-4">
        <section aria-labelledby="theme-section-title" className="space-y-2.5">
          <div>
            <h2
              id="theme-section-title"
              className="text-xs font-semibold tracking-wider uppercase text-(--text-muted)"
            >
              Aparência
            </h2>
            <p className="text-xs text-(--text-secondary) mt-0.5">
              Escolha o esquema de cores da interface do operador.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-labelledby="theme-section-title"
            className="grid grid-cols-3 gap-2"
          >
            {options.map((option) => {
              const Icon = option.icon;
              const isSelected = colorScheme === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChangeColorScheme(option.id)}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1.5 cursor-pointer transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none ${
                    isSelected
                      ? 'bg-(--bg-selected) border-(--accent-primary) text-(--accent-primary-text)'
                      : 'bg-(--bg-control-subtle) border-(--border-subtle) text-(--text-primary) hover:bg-(--bg-control)'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold">{option.label}</span>
                  <span className="text-[10px] leading-tight text-(--text-muted)">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="preacher-account-title"
          className="space-y-3 pt-4 border-t border-(--border-subtle)"
        >
          <div>
            <h2
              id="preacher-account-title"
              className="text-xs font-semibold tracking-wider uppercase text-(--text-muted)"
            >
              Meu Perfil e Senha
            </h2>
            <p className="text-xs text-(--text-secondary) mt-0.5">
              Atualize a foto exibida no perfil ou troque a senha de{' '}
              <strong>{activePreacher.name}</strong>.
            </p>
          </div>

          <AvatarPhotoField
            label={`Foto de ${activePreacher.name}`}
            description="Exibida na tela de seleção de perfis e no painel."
            photoUrl={activePreacher.photoUrl}
            alt={activePreacher.name}
            initials={getPreacherInitials(activePreacher.firstName, activePreacher.lastName)}
            backgroundColor={activePreacher.avatarColor}
            onChangePhoto={(nextUrl) => onUpdatePreacherPhoto(activePreacher.id, nextUrl)}
            onSelectFile={onUploadPreacherPhotoFile}
          />

          <div className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-3 space-y-2.5">
            <p className="text-xs font-semibold text-(--text-primary)">Trocar senha do perfil</p>
            <ChangePasswordForm
              profileLabel={activePreacher.name}
              fieldNamePrefix="workspace_preacher"
              submitLabel="Trocar senha"
              onSavePassword={(currentPwd, newPwd, confirmPwd) =>
                changeAuthenticatedPassword(currentPwd, newPwd, confirmPwd)
              }
            />
          </div>
        </section>
      </div>
    </Modal>
  );
}
