import { Image as ImageIcon, Palette, RotateCcw, Upload } from 'lucide-react';
import { type ChangeEvent, useId, useRef } from 'react';
import type { BackgroundKind, ProjectionBackground } from '../../types/presenter';
import { Button, IconButton } from '../ui/Button';

interface BackgroundPickerFieldProps {
  title: string;
  description: string;
  value: ProjectionBackground;
  fallbackImageLabel: string;
  onChange: (next: ProjectionBackground, imageFile?: File | null) => void;
}

const COLOR_PRESETS: readonly string[] = [
  '#000000',
  '#0f172a',
  '#1e293b',
  '#1e3a8a',
  '#3b0764',
  '#064e3b',
];

const MODE_OPTIONS: readonly { kind: BackgroundKind; label: string; icon: typeof Palette }[] = [
  { kind: 'color', label: 'Cor', icon: Palette },
  { kind: 'image', label: 'Imagem', icon: ImageIcon },
];

/**
 * Seletor reutilizável de fundo (Cor sólida ou Imagem local).
 * Evita duplicação entre "Fundo Padrão" (sem texto) e "Fundo da Bíblia" (com versículo).
 */
export function BackgroundPickerField({
  title,
  description,
  value,
  fallbackImageLabel,
  onChange,
}: BackgroundPickerFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const colorInputId = useId();
  const titleId = useId();

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (value.imageUrl && value.imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(value.imageUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    onChange(
      {
        ...value,
        kind: 'image',
        imageUrl: objectUrl,
        imageName: file.name,
      },
      file,
    );

    event.target.value = '';
  };

  const handleClearImage = () => {
    if (value.imageUrl && value.imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(value.imageUrl);
    }
    onChange(
      {
        ...value,
        imageUrl: null,
        imageName: null,
      },
      null,
    );
  };

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-3 space-y-2.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id={titleId} className="text-xs font-semibold text-(--text-primary)">
            {title}
          </h3>
          <p className="text-[11px] text-(--text-muted)">{description}</p>
        </div>

        {/* Alternador entre Cor e Imagem */}
        <div
          role="group"
          aria-label={`Tipo de fundo para ${title}`}
          className="inline-flex rounded-lg border border-(--border-subtle) bg-(--bg-panel) p-0.5 shrink-0"
        >
          {MODE_OPTIONS.map((mode) => {
            const Icon = mode.icon;
            const isSelected = value.kind === mode.kind;

            return (
              <button
                key={mode.kind}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onChange({ ...value, kind: mode.kind })}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors duration-150 ${
                  isSelected
                    ? 'bg-(--accent-primary) text-(--accent-primary-contrast)'
                    : 'text-(--text-secondary) hover:text-(--text-primary)'
                }`}
              >
                <Icon className="w-3 h-3" aria-hidden="true" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {value.kind === 'color' ? (
        <div className="flex items-center flex-wrap gap-2">
          {COLOR_PRESETS.map((color) => {
            const isSelected = value.color.toLowerCase() === color.toLowerCase();

            return (
              <button
                key={color}
                type="button"
                aria-label={`Cor de fundo ${color}`}
                aria-pressed={isSelected}
                onClick={() => onChange({ ...value, color })}
                style={{ backgroundColor: color }}
                className={`w-6 h-6 rounded-md border cursor-pointer transition-transform duration-150 active:scale-95 ${
                  isSelected
                    ? 'border-(--accent-primary) ring-2 ring-(--accent-primary)/50 scale-105'
                    : 'border-(--border-strong)'
                }`}
              />
            );
          })}

          <label
            htmlFor={colorInputId}
            className="inline-flex items-center gap-2 bg-(--bg-panel) border border-(--border-subtle) rounded-lg px-2 py-1 text-xs text-(--text-secondary) cursor-pointer"
          >
            <input
              id={colorInputId}
              type="color"
              value={value.color}
              aria-label={`Escolher cor personalizada para ${title}`}
              onChange={(event) => onChange({ ...value, color: event.target.value })}
              className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0"
            />
            <span className="font-mono text-[11px] uppercase">{value.color}</span>
          </label>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
              aria-label={`Selecionar arquivo de imagem para ${title}`}
            />

            <Button
              variant="default"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Trocar Imagem do Fundo</span>
            </Button>

            <span className="text-[11px] text-(--text-muted) truncate max-w-44">
              {value.imageName ?? fallbackImageLabel}
            </span>
          </div>

          {value.imageUrl ? (
            <IconButton
              label="Restaurar imagem padrão"
              onClick={handleClearImage}
              className="text-(--text-muted)"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </IconButton>
          ) : null}
        </div>
      )}
    </section>
  );
}
