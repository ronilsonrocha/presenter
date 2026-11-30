import type { ProjectionBackground, ProjectionFontSettings } from '../../types/presenter';

interface ProjectionPreviewCanvasProps {
  fontSettings: ProjectionFontSettings;
  background: ProjectionBackground;
  showText?: boolean;
  verseText?: string;
  referenceLabel?: string;
  className?: string;
}

const DEFAULT_BOKEH_GRADIENT =
  'radial-gradient(circle at 22% 65%, rgba(251, 191, 36, 0.85) 0%, transparent 18%), radial-gradient(circle at 42% 72%, rgba(245, 158, 11, 0.75) 0%, transparent 14%), radial-gradient(circle at 68% 60%, rgba(253, 224, 71, 0.8) 0%, transparent 16%), radial-gradient(circle at 82% 74%, rgba(249, 115, 22, 0.75) 0%, transparent 18%), linear-gradient(180deg, #1b2845 0%, #3b2d4a 52%, #19131d 100%)';

/**
 * Prévia 16:9 reutilizável da saída de projeção (usada na barra lateral e no modal Ajustes de Exibição).
 * Usa `containerType: 'inline-size'` para que `cqw` escale o texto proporcionalmente em qualquer largura.
 */
export function ProjectionPreviewCanvas({
  fontSettings,
  background,
  showText = true,
  verseText = 'NO princípio criou Deus os céus e a terra.',
  referenceLabel = 'Gênesis 1:1',
  className = '',
}: ProjectionPreviewCanvasProps) {
  return (
    <div
      role="region"
      aria-label="Pré-visualização da projeção"
      style={{
        containerType: 'inline-size',
        backgroundColor: background.kind === 'color' ? background.color : '#0d1017',
      }}
      className={`relative aspect-video w-full rounded-lg overflow-hidden border border-(--border-strong) shadow-inner flex items-center justify-center p-[6%] ${className}`.trim()}
    >
      {/* Fundo em imagem personalizada ou gradiente padrão offline */}
      {background.kind === 'image' && background.imageUrl ? (
        <img
          src={background.imageUrl}
          alt={background.imageName ?? 'Imagem de fundo'}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : null}

      {background.kind === 'image' && !background.imageUrl ? (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: DEFAULT_BOKEH_GRADIENT }}
        />
      ) : null}

      {/* Camada de contraste suave apenas quando há imagem + texto bíblico */}
      {showText && background.kind === 'image' ? (
        <div aria-hidden="true" className="absolute inset-0 bg-black/35" />
      ) : null}

      {showText ? (
        <div
          className="relative z-10 w-full flex flex-col gap-[2cqw]"
          style={{
            fontFamily: fontSettings.fontFamily,
            color: fontSettings.textColor,
            textAlign: fontSettings.textAlign,
            textShadow: fontSettings.hasShadow ? '0 2px 10px rgba(0, 0, 0, 0.85)' : 'none',
          }}
        >
          <p
            className="leading-snug wrap-break-word"
            style={{
              fontSize: `${fontSettings.fontSizeScale}cqw`,
              fontWeight: fontSettings.isBold ? 700 : 400,
              fontStyle: fontSettings.isItalic ? 'italic' : 'normal',
              textDecoration: fontSettings.isUnderline ? 'underline' : 'none',
              textTransform: fontSettings.isUppercase ? 'uppercase' : 'none',
            }}
          >
            {verseText}
          </p>
          <span
            className="opacity-90"
            style={{
              fontSize: `${Math.max(2.2, fontSettings.fontSizeScale * 0.58)}cqw`,
              fontWeight: 600,
            }}
          >
            {referenceLabel}
          </span>
        </div>
      ) : null}
    </div>
  );
}
