import { Camera, Trash2 } from 'lucide-react';
import { type ChangeEvent, type ReactNode, useRef, useState } from 'react';
import { revokeBlobUrl, validateImageUpload } from '../../utils/mediaFactories';
import { Button } from './Button';
import { ProfileAvatar } from './ProfileAvatar';

const MAX_AVATAR_SIZE_MB = 5;

interface AvatarPhotoFieldProps {
  label: string;
  description?: string;
  photoUrl: string | null;
  alt: string;
  initials?: string;
  fallbackIcon?: ReactNode;
  backgroundColor?: string;
  onChangePhoto: (nextUrl: string | null) => void;
  onSelectFile?: (file: File | null) => Promise<void> | void;
}

/**
 * Controle reutilizável (padrão DRY) para escolher ou remover a foto de perfil do Pregador,
 * enviando o arquivo para a API quando `onSelectFile` é fornecido.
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
  onSelectFile,
}: AvatarPhotoFieldProps) {
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validationError = validateImageUpload(file, MAX_AVATAR_SIZE_MB);
      if (validationError) {
        setUploadError(validationError);
      } else {
        setUploadError('');
        if (onSelectFile) {
          void onSelectFile(file);
        } else {
          revokeBlobUrl(photoUrl);
          onChangePhoto(URL.createObjectURL(file));
        }
      }
    }
    event.target.value = '';
  };

  const handleRemove = () => {
    setUploadError('');
    if (onSelectFile) {
      void onSelectFile(null);
    } else {
      revokeBlobUrl(photoUrl);
      onChangePhoto(null);
    }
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
              onClick={handleRemove}
              className="text-rose-400 hover:text-rose-300"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Remover foto</span>
            </Button>
          ) : null}
        </div>

        {uploadError ? (
          <p role="alert" aria-live="polite" className="text-[11px] text-rose-500">
            {uploadError}
          </p>
        ) : null}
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
