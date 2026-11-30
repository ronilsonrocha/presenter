import type { ReactNode } from 'react';

interface ProfileAvatarProps {
  photoUrl: string | null;
  alt: string;
  initials?: string;
  fallbackIcon?: ReactNode;
  backgroundColor?: string;
  className?: string;
}

/**
 * Avatar reutilizável (padrão DRY) para Admin e Pregadores.
 * Exibe a foto enviada quando disponível ou recorre às iniciais/ícone padrão.
 */
export function ProfileAvatar({
  photoUrl,
  alt,
  initials,
  fallbackIcon,
  backgroundColor,
  className = 'w-10 h-10 rounded-xl text-sm',
}: ProfileAvatarProps) {
  return (
    <div
      className={`overflow-hidden flex items-center justify-center font-bold text-white shrink-0 ${className}`}
      style={!photoUrl && backgroundColor ? { backgroundColor } : undefined}
    >
      {photoUrl ? (
        <img src={photoUrl} alt={alt} className="w-full h-full object-cover" />
      ) : (
        fallbackIcon ?? <span>{initials}</span>
      )}
    </div>
  );
}
