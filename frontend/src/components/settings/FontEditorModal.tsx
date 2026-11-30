import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  RotateCcw,
  Sparkles,
  Underline,
} from 'lucide-react';
import { useId } from 'react';
import type {
  ProjectionBackground,
  ProjectionFontSettings,
  TextAlignment,
} from '../../types/presenter';
import { ProjectionPreviewCanvas } from '../projection/ProjectionPreviewCanvas';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { BackgroundPickerField } from './BackgroundPickerField';

interface FontEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  fontSettings: ProjectionFontSettings;
  defaultBackground: ProjectionBackground;
  bibleBackground: ProjectionBackground;
  onChangeFont: (next: ProjectionFontSettings) => void;
  onChangeDefaultBackground: (next: ProjectionBackground, file?: File | null) => void;
  onChangeBibleBackground: (next: ProjectionBackground, file?: File | null) => void;
  onResetAll: () => void;
}

interface FontOption {
  label: string;
  value: string;
}

const FONT_OPTIONS: readonly FontOption[] = [
  { label: 'Padrão (Sans-serif)', value: 'Inter, system-ui, -apple-system, sans-serif' },
  { label: 'Serif Clássica (Georgia)', value: 'Georgia, Cambria, "Times New Roman", serif' },
  { label: 'Moderna (Verdana / Segoe)', value: '"Segoe UI", Verdana, sans-serif' },
  { label: 'Editorial (Trebuchet MS)', value: '"Trebuchet MS", Tahoma, sans-serif' },
  { label: 'Monoespaçada (Courier)', value: '"Courier New", ui-monospace, monospace' },
];

const TEXT_COLOR_PRESETS: readonly string[] = [
  '#ffffff',
  '#f8fafc',
  '#fde047',
  '#fbbf24',
  '#93c5fd',
  '#fca5a5',
];

const ALIGNMENT_OPTIONS: readonly { value: TextAlignment; label: string; icon: typeof AlignLeft }[] = [
  { value: 'left', label: 'Alinhar à esquerda', icon: AlignLeft },
  { value: 'center', label: 'Centralizar', icon: AlignCenter },
  { value: 'right', label: 'Alinhar à direita', icon: AlignRight },
];

/**
 * Modal de Ajustes de Exibição: permite configurar a tipografia de saída da Bíblia
 * e os dois fundos de projeção (Fundo Padrão sem texto e Fundo da Bíblia).
 */
export function FontEditorModal({
  isOpen,
  onClose,
  fontSettings,
  defaultBackground,
  bibleBackground,
  onChangeFont,
  onChangeDefaultBackground,
  onChangeBibleBackground,
  onResetAll,
}: FontEditorModalProps) {
  const fontSelectId = useId();
  const fontSizeId = useId();
  const customColorId = useId();

  const updateFontField = <K extends keyof ProjectionFontSettings>(
    key: K,
    value: ProjectionFontSettings[K],
  ) => {
    onChangeFont({ ...fontSettings, [key]: value });
  };

  const handleReset = () => {
    if (defaultBackground.imageUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(defaultBackground.imageUrl);
    }
    if (bibleBackground.imageUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(bibleBackground.imageUrl);
    }
    onResetAll();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ajustes de Exibição"
      maxWidthClassName="max-w-xl"
    >
      <div className="space-y-4">
        {/* Prévia 16:9 refletindo exatamente o resultado nos textos de saída */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold tracking-wider uppercase text-(--text-muted)">
            Pré-visualização da saída
          </span>

          <div className="max-w-md mx-auto">
            <ProjectionPreviewCanvas
              fontSettings={fontSettings}
              background={bibleBackground}
            />
          </div>
        </div>

        {/* Família da fonte e Tamanho da letra */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={fontSelectId}
              className="text-xs font-medium text-(--text-secondary)"
            >
              Fonte
            </label>
            <select
              id={fontSelectId}
              value={fontSettings.fontFamily}
              onChange={(event) => updateFontField('fontFamily', event.target.value)}
              className="bg-(--bg-input) border border-(--border-subtle) rounded-lg px-2.5 py-2 text-xs text-(--text-primary) focus:outline-none focus:border-(--accent-primary)"
            >
              {FONT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={fontSizeId}
                className="text-xs font-medium text-(--text-secondary)"
              >
                Tamanho da letra
              </label>
              <span className="text-[11px] font-semibold text-(--accent-primary-text) tabular-nums">
                {fontSettings.fontSizeScale.toFixed(1)} vw
              </span>
            </div>
            <input
              id={fontSizeId}
              type="range"
              min={2.6}
              max={7.4}
              step={0.2}
              value={fontSettings.fontSizeScale}
              aria-valuetext={`${fontSettings.fontSizeScale.toFixed(1)} vw`}
              onChange={(event) => updateFontField('fontSizeScale', Number(event.target.value))}
              className="w-full h-8 cursor-pointer accent-(--accent-primary)"
            />
          </div>
        </div>

        {/* Cor da letra */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-(--text-secondary)">Cor da letra</span>
          <div className="flex items-center flex-wrap gap-2">
            {TEXT_COLOR_PRESETS.map((color) => {
              const isSelected = fontSettings.textColor.toLowerCase() === color.toLowerCase();

              return (
                <button
                  key={color}
                  type="button"
                  aria-label={`Cor ${color}`}
                  aria-pressed={isSelected}
                  onClick={() => updateFontField('textColor', color)}
                  style={{ backgroundColor: color }}
                  className={`w-7 h-7 rounded-lg border cursor-pointer transition-transform duration-150 active:scale-95 ${
                    isSelected
                      ? 'border-(--accent-primary) ring-2 ring-(--accent-primary)/50 scale-105'
                      : 'border-(--border-strong)'
                  }`}
                />
              );
            })}

            <label
              htmlFor={customColorId}
              className="inline-flex items-center gap-2 bg-(--bg-control-subtle) border border-(--border-subtle) rounded-lg px-2.5 py-1 text-xs text-(--text-secondary) cursor-pointer"
            >
              <input
                id={customColorId}
                type="color"
                value={fontSettings.textColor}
                aria-label="Escolher cor personalizada da letra"
                onChange={(event) => updateFontField('textColor', event.target.value)}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] uppercase">{fontSettings.textColor}</span>
            </label>
          </div>
        </div>

        {/* Formatos */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-(--text-secondary)">Formatos</span>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5" role="group" aria-label="Estilos de texto">
              <Button
                variant={fontSettings.isBold ? 'accent' : 'default'}
                size="sm"
                aria-pressed={fontSettings.isBold}
                onClick={() => updateFontField('isBold', !fontSettings.isBold)}
                title="Negrito"
              >
                <Bold className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>

              <Button
                variant={fontSettings.isItalic ? 'accent' : 'default'}
                size="sm"
                aria-pressed={fontSettings.isItalic}
                onClick={() => updateFontField('isItalic', !fontSettings.isItalic)}
                title="Itálico"
              >
                <Italic className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>

              <Button
                variant={fontSettings.isUnderline ? 'accent' : 'default'}
                size="sm"
                aria-pressed={fontSettings.isUnderline}
                onClick={() => updateFontField('isUnderline', !fontSettings.isUnderline)}
                title="Sublinhado"
              >
                <Underline className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>

              <Button
                variant={fontSettings.isUppercase ? 'accent' : 'default'}
                size="sm"
                aria-pressed={fontSettings.isUppercase}
                onClick={() => updateFontField('isUppercase', !fontSettings.isUppercase)}
                title="Tudo em maiúsculas"
              >
                <span className="text-[11px] font-bold">AA</span>
              </Button>

              <Button
                variant={fontSettings.hasShadow ? 'accent' : 'default'}
                size="sm"
                aria-pressed={fontSettings.hasShadow}
                onClick={() => updateFontField('hasShadow', !fontSettings.hasShadow)}
                title="Sombra no texto"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sombra</span>
              </Button>
            </div>

            <div className="flex items-center gap-1" role="group" aria-label="Alinhamento do texto">
              {ALIGNMENT_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = fontSettings.textAlign === option.value;

                return (
                  <Button
                    key={option.value}
                    variant={isSelected ? 'accent' : 'default'}
                    size="sm"
                    aria-label={option.label}
                    aria-pressed={isSelected}
                    title={option.label}
                    onClick={() => updateFontField('textAlign', option.value)}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dois campos de fundo: Fundo Padrão (tela vazia) e Fundo da Bíblia */}
        <div className="pt-2 border-t border-(--border-subtle) space-y-2.5">
          <BackgroundPickerField
            title="Fundo Padrão"
            description="Exibido no telão quando não houver versículo ou mídia ativa."
            value={defaultBackground}
            fallbackImageLabel="Imagem padrão do sistema"
            onChange={onChangeDefaultBackground}
          />

          <BackgroundPickerField
            title="Fundo da Bíblia"
            description="Exibido atrás do versículo quando um texto bíblico for projetado."
            value={bibleBackground}
            fallbackImageLabel="Fundo padrão da Bíblia"
            onChange={onChangeBibleBackground}
          />
        </div>

        {/* Rodapé de ações */}
        <div className="pt-3 border-t border-(--border-subtle) flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restaurar padrão</span>
          </Button>

          <Button variant="accent" size="sm" onClick={onClose}>
            Concluir
          </Button>
        </div>
      </div>
    </Modal>
  );
}
