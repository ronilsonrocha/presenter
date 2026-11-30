import { type InputHTMLAttributes, useId } from 'react';

export const FORM_INPUT_CLASS =
  'bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none focus:border-(--accent-primary)';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  containerClassName?: string;
  inputClassName?: string;
}

/**
 * Campo de formulário acessível reutilizável (DRY) com `<label>` associado via `useId()`,
 * sinalização visual de campo obrigatório (`*`) e classe visual padronizada.
 */
export function TextField({
  label,
  required,
  containerClassName = '',
  inputClassName = '',
  ...inputProps
}: TextFieldProps) {
  const inputId = useId();

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`.trim()}>
      <label htmlFor={inputId} className="text-xs font-medium text-(--text-secondary)">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <input
        id={inputId}
        required={required}
        className={`${FORM_INPUT_CLASS} ${inputClassName}`.trim()}
        {...inputProps}
      />
    </div>
  );
}
