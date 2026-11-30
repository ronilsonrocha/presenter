import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';

interface PasswordFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
  required?: boolean;
  autoFocus?: boolean;
  errorMessage?: string;
}

/**
 * Campo de senha acessível reutilizável (padrão DRY).
 * Segue as diretrizes modernas de formulários com <label> associado, autocomplete adequado
 * e botão com aria-pressed para alternar visibilidade sem bloquear colagem.
 */
export function PasswordField({
  label,
  name,
  value,
  onChange,
  autoComplete,
  placeholder = 'Digite sua senha...',
  required = true,
  autoFocus = false,
  errorMessage,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const inputId = useId();
  const errorId = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-medium text-(--text-secondary)">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>

      <div className="relative flex items-center">
        <input
          id={inputId}
          name={name}
          type={isVisible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
          aria-invalid={errorMessage ? 'true' : undefined}
          aria-describedby={errorMessage ? errorId : undefined}
          className="w-full bg-(--bg-input) border border-(--border-subtle) rounded-lg pl-3 pr-10 py-2 text-sm text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none focus:border-(--accent-primary)"
        />

        <button
          type="button"
          aria-pressed={isVisible}
          aria-label={isVisible ? 'Ocultar senha' : 'Mostrar senha'}
          onClick={() => setIsVisible((prev) => !prev)}
          className="absolute right-1.5 h-7 w-7 rounded-md inline-flex items-center justify-center text-(--text-muted) hover:text-(--text-primary) hover:bg-(--bg-control) cursor-pointer transition-colors duration-150"
        >
          {isVisible ? (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {errorMessage ? (
        <p id={errorId} role="alert" className="text-[11px] text-rose-500">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
