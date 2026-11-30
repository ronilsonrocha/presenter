import { FileText } from 'lucide-react';
import type { PresentationItem } from '../../types/presenter';
import { createPresentationFromFile } from '../../utils/mediaFactories';
import { MediaGalleryBrowser } from '../ui/MediaGalleryBrowser';

interface PresentationBrowserProps {
  presentations: readonly PresentationItem[];
  selectedPresentationId?: string | null;
  onSelectPresentationId?: (id: string | null) => void;
  onPresentationsChange: (
    updater: (prev: readonly PresentationItem[]) => readonly PresentationItem[],
  ) => void;
  onUploadPresentations?: (files: FileList) => Promise<void>;
  onProjectPresentation: (presentation: PresentationItem) => void;
  onAddToSchedule: (presentation: PresentationItem) => void;
  onPresentationRemoved: (presentationId: string) => void;
}

/**
 * Área principal da aba "Apresentação".
 * Reutiliza integralmente <MediaGalleryBrowser> para pesquisa, upload de PDF, prévia e projeção.
 */
export function PresentationBrowser({
  presentations,
  selectedPresentationId,
  onSelectPresentationId,
  onPresentationsChange,
  onUploadPresentations,
  onProjectPresentation,
  onAddToSchedule,
  onPresentationRemoved,
}: PresentationBrowserProps) {
  return (
    <MediaGalleryBrowser
      tabLabel="Apresentação"
      previewLabel="Pré-visualização da apresentação"
      emptyPreviewText="Selecione um PDF abaixo para visualizar antes de projetar."
      searchPlaceholder="Pesquisar apresentação pelo nome..."
      addButtonLabel="Adicionar PDF"
      fileInputLabel="Selecionar arquivos PDF do computador"
      accept="application/pdf,.pdf"
      listTitle="Apresentações Salvas"
      emptyListText="Nenhuma apresentação encontrada."
      projectButtonLabel="Projetar apresentação"
      addToScheduleLabel="Adicionar apresentação ao roteiro"
      badgeText="PDF"
      items={presentations}
      onItemsChange={onPresentationsChange}
      selectedId={selectedPresentationId}
      onSelectId={onSelectPresentationId}
      initialItems={presentations}
      createItemFromFile={createPresentationFromFile}
      renderPreview={(item) =>
        item.fileUrl ? (
          <iframe
            src={`${item.fileUrl}#toolbar=0&navpanes=0&scrollbar=0`}
            title={`Pré-visualização de ${item.title}`}
            className="w-full h-full bg-white border-0"
          />
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center gap-1 p-2 text-center"
            style={{ background: item.accentColor ?? '#1e293b' }}
          >
            <FileText className="w-6 h-6 text-white/85" aria-hidden="true" />
            <span className="text-[10px] font-medium text-white/80">Prévia do PDF</span>
          </div>
        )
      }
      renderThumbnail={(item) => (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ background: item.accentColor ?? '#1e293b' }}
        >
          <FileText className="w-6 h-6 text-white/80" aria-hidden="true" />
        </div>
      )}
      onProject={onProjectPresentation}
      onAddToSchedule={onAddToSchedule}
      onRemoved={onPresentationRemoved}
      onUploadFiles={onUploadPresentations}
    />
  );
}
