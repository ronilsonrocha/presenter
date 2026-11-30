import { FileText, Film, Image as ImageIcon } from 'lucide-react';
import type {
  ProjectedContent,
  ProjectionBackground,
  ProjectionFontSettings,
} from '../../types/presenter';
import { IconButton } from '../ui/Button';
import { Panel } from '../ui/Panel';
import { ProjectionPreviewCanvas } from './ProjectionPreviewCanvas';

interface QuickBackgroundsSidebarProps {
  fontSettings: ProjectionFontSettings;
  defaultBackground: ProjectionBackground;
  bibleBackground: ProjectionBackground;
  activeVerseText: string;
  activeVerseReference: string;
  projectedContent: ProjectedContent | null;
  isProjectionCleared: boolean;
  onClearProjection: () => void;
}

/**
 * Painel lateral direito de limpeza rápida e pré-visualização da projeção.
 * Ao clicar em "Limpar tela do projetor", volta imediatamente para o Fundo Padrão (cor ou imagem padrão).
 */
export function QuickBackgroundsSidebar({
  fontSettings,
  defaultBackground,
  bibleBackground,
  activeVerseText,
  activeVerseReference,
  projectedContent,
  isProjectionCleared,
  onClearProjection,
}: QuickBackgroundsSidebarProps) {
  return (
    <aside
      className="w-56 lg:w-64 xl:w-76 2xl:w-96 shrink-0 flex flex-col min-h-0"
      aria-label="Controles de projeção e visualização"
    >
      <Panel className="flex-1 bg-(--bg-panel)">
        {/* Barra superior com limpeza imediata para a tela padrão */}
        <div className="px-3 py-2 border-b border-(--border-subtle) flex items-center gap-2 shrink-0">
          <IconButton
            label="Limpar tela do projetor"
            variant="danger"
            onClick={onClearProjection}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
              aria-hidden="true"
            >
              <path d="M12 17v4" className="stroke-(--text-secondary)" />
              <path
                d="M17 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 1.184-1.826"
                className="stroke-(--text-secondary)"
              />
              <path d="M8 21h8" className="stroke-(--text-secondary)" />
              <path
                d="M8.656 3H20a2 2 0 0 1 2 2v10a2 2 0 0 1-.293 1.042"
                className="stroke-(--text-secondary)"
              />
              <path d="m2 2 20 20" className="stroke-rose-500" />
            </svg>
          </IconButton>
        </div>

        {/* Seção fixa de Pré-visualização 16:9 */}
        <div className="flex-1 p-3 flex flex-col min-h-0">
          <h2 className="text-[11px] font-semibold tracking-wider text-(--text-muted) uppercase shrink-0">
            Visualização
          </h2>

          <div className="flex-1 flex items-center justify-center min-h-0 py-3">
            {projectedContent?.kind === 'video' ? (
              <div
                role="region"
                aria-label={`Vídeo projetado: ${projectedContent.item.title}`}
                className="relative aspect-video w-full rounded-lg overflow-hidden border border-(--border-strong) bg-black flex items-center justify-center"
              >
                {projectedContent.item.fileUrl ? (
                  <video
                    src={projectedContent.item.fileUrl}
                    autoPlay
                    loop
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-3 text-center"
                    style={{ background: projectedContent.item.previewGradient ?? '#0f172a' }}
                  >
                    <Film className="w-6 h-6 text-white/85" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-white truncate max-w-full">
                      {projectedContent.item.title}
                    </span>
                  </div>
                )}
              </div>
            ) : projectedContent?.kind === 'presentation' ? (
              <div
                role="region"
                aria-label={`Apresentação projetada: ${projectedContent.item.title}`}
                className="relative aspect-video w-full rounded-lg overflow-hidden border border-(--border-strong) bg-white flex items-center justify-center"
              >
                {projectedContent.item.fileUrl ? (
                  <iframe
                    src={`${projectedContent.item.fileUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                    title={`Projeção de ${projectedContent.item.title}`}
                    className="w-full h-full border-0 bg-white"
                  />
                ) : (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-3 text-center"
                    style={{ background: projectedContent.item.accentColor ?? '#1e293b' }}
                  >
                    <FileText className="w-6 h-6 text-white/85" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-white truncate max-w-full">
                      {projectedContent.item.title}
                    </span>
                  </div>
                )}
              </div>
            ) : projectedContent?.kind === 'image' ? (
              <div
                role="region"
                aria-label={`Imagem projetada: ${projectedContent.item.title}`}
                className="relative aspect-video w-full rounded-lg overflow-hidden border border-(--border-strong) bg-black flex items-center justify-center"
              >
                {projectedContent.item.fileUrl ? (
                  <img
                    src={projectedContent.item.fileUrl}
                    alt={projectedContent.item.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-3 text-center"
                    style={{ background: projectedContent.item.previewGradient ?? '#1e293b' }}
                  >
                    <ImageIcon className="w-6 h-6 text-white/85" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-white truncate max-w-full">
                      {projectedContent.item.title}
                    </span>
                  </div>
                )}
              </div>
            ) : isProjectionCleared ? (
              <ProjectionPreviewCanvas
                fontSettings={fontSettings}
                background={defaultBackground}
                showText={false}
              />
            ) : (
              <ProjectionPreviewCanvas
                fontSettings={fontSettings}
                background={bibleBackground}
                showText={Boolean(activeVerseText)}
                verseText={activeVerseText}
                referenceLabel={activeVerseReference}
              />
            )}
          </div>
        </div>
      </Panel>
    </aside>
  );
}
