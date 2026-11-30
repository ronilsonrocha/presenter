import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

type ButtonVariant = 'default' | 'primary' | 'accent' | 'success' | 'live' | 'ghost' | 'danger';
type ButtonSize = 'xs' | 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

/**
 * Mapa tipado de variantes visuais usando variáveis CSS de tema para alternar Claro/Escuro.
 */
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default:
    'bg-(--bg-control) border border-(--border-strong) text-(--text-primary) hover:bg-(--bg-control-hover)',
  primary: 'bg-[#224eb8] border border-[#3464d4] text-white font-semibold hover:bg-[#2a5cd1]',
  accent:
    'bg-(--accent-primary) border border-(--accent-primary-border) text-(--accent-primary-contrast) font-semibold hover:brightness-105',
  success: 'bg-[#2e8555] border border-[#3aa068] text-white hover:bg-[#359661]',
  live: 'bg-[#224eb8] border border-[#396ae0] text-white font-semibold hover:bg-[#2a5cd1]',
  ghost:
    'bg-transparent border border-transparent text-(--text-secondary) hover:bg-(--bg-control)',
  danger:
    'bg-transparent border border-transparent text-rose-500 hover:bg-rose-500/10',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'px-2 py-1 text-xs rounded',
  sm: 'px-2.5 py-1.5 text-xs rounded-md',
  md: 'px-3.5 py-2 text-sm rounded-lg',
};

const MOTION_CLASSES =
  'transition-[background-color,border-color,color,transform,filter] duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100';

/**
 * Botão reutilizável base (padrão DRY).
 * Estende ButtonHTMLAttributes para aceitar nativamente type, aria-label, disabled, etc., sem usar `any`.
 */
export function Button({
  ref,
  variant = 'default',
  size = 'sm',
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 cursor-pointer select-none ${MOTION_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  label: string;
  children: ReactNode;
}

const ICON_SIZE_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'h-7 w-7 rounded-md',
  md: 'h-9 w-9 rounded-lg',
};

/**
 * Botão quadrado apenas com ícone.
 * Exige a prop `label` para preencher aria-label e title, garantindo acessibilidade sem esquecer leitores de tela.
 */
export function IconButton({
  variant = 'ghost',
  size = 'sm',
  label,
  type = 'button',
  className = '',
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center cursor-pointer select-none ${MOTION_CLASSES} ${VARIANT_CLASSES[variant]} ${ICON_SIZE_CLASSES[size]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
