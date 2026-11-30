import { Camera, Trash2 } from 'lucide-react';
import { type ChangeEvent, type ReactNode, useRef } from 'react';
import { Button } from './Button';
import { ProfileAvatar } from './ProfileAvatar';

interface AvatarPhotoFieldProps {
  label: string;
  description?: string;
  photoUrl: string | null;
  alt: string;
  initials?: string;
  fallbackIcon?: ReactNode;
  backgroundColor?: string;
  onChangePhoto: (nextUrl: string | null) => void;
}

/**
 * Controle reutilizável (padrão DRY) para escolher ou remover a foto de perfil (Admin ou Pregador).
 */
export function AvatarPhotoField({
  label,
  description,
  photoUrl,
  alt,
  initials,
  fallbackIcon,
  backgroundColor,
  onChangePhoto,
}: AvatarPhotoFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onChangePhoto(URL.createObjectURL(file));
    }
    event.target.value = '';
  };

  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-(--border-subtle) bg-(--bg-input)/60 p-3">
      <ProfileAvatar
        photoUrl={photoUrl}
        alt={alt}
        initials={initials}
        fallbackIcon={fallbackIcon}
        backgroundColor={backgroundColor}
        className="w-14 h-14 rounded-2xl text-base bg-(--accent-primary)"
      />

      <div className="min-w-0 flex-1 space-y-1.5">
        <div>
          <p className="text-xs font-medium text-(--text-primary)">{label}</p>
          {description ? (
            <p className="text-[11px] text-(--text-muted)">{description}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="default"
            size="xs"
            onClick={() => fileInputRef.current?.click()}
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{photoUrl ? 'Alterar foto' : 'Escolher foto'}</span>
          </Button>

          {photoUrl ? (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => onChangePhoto(null)}
              className="text-rose-400 hover:text-rose-300"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Remover foto</span>
            </Button>
          ) : null}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        aria-label={label}
      />
    </div>
  );
}
