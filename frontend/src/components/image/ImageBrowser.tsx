import { Check, Folder, FolderPlus, Image as ImageIcon, Plus, X } from 'lucide-react';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createImageFolder, fetchImageFolders } from '../../api/midias';
import type { ImageItem } from '../../types/presenter';
import { createImageFromFile } from '../../utils/mediaFactories';
import { Button, IconButton } from '../ui/Button';
import { MediaGalleryBrowser } from '../ui/MediaGalleryBrowser';
import { Panel, PanelHeader } from '../ui/Panel';

const ALL_FOLDERS = 'Todas as Imagens';

interface ImageBrowserProps {
  images: readonly ImageItem[];
  selectedImageId?: string | null;
  selectedFolder?: string;
  onSelectImageId?: (id: string | null) => void;
  onSelectFolder?: (folder: string) => void;
  onImagesChange: (updater: (prev: readonly ImageItem[]) => readonly ImageItem[]) => void;
  onUploadImages?: (files: FileList, folderName: string) => Promise<void>;
  onProjectImage: (image: ImageItem) => void;
  onAddToSchedule: (image: ImageItem) => void;
  onImageRemoved: (imageId: string) => void;
}

/**
 * Área principal da aba "Imagens".
 * Combina organização por pastas (criação manual ou importação de pasta do PC),
 * navegação espacial com setas (← ↑ ↓ →) e reutilização de <MediaGalleryBrowser>.
 */
export function ImageBrowser({
  images,
  selectedImageId,
  selectedFolder: controlledFolder,
  onSelectImageId,
  onSelectFolder,
  onImagesChange,
  onUploadImages,
  onProjectImage,
  onAddToSchedule,
  onImageRemoved,
}: ImageBrowserProps) {
  const [customFolders, setCustomFolders] = useState<readonly string[]>([]);
  const [uncontrolledFolder, setUncontrolledFolder] = useState<string>(ALL_FOLDERS);
  const selectedFolder = controlledFolder ?? uncontrolledFolder;
  const setSelectedFolder = onSelectFolder ?? setUncontrolledFolder;
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    void fetchImageFolders()
      .then((serverFolders) => {
        if (active) {
          setCustomFolders(serverFolders);
        }
      })
      .catch(() => {
        // Ignora erro se sessão ainda não estiver pronta
      });
    return () => {
      active = false;
    };
  }, []);

  // Garante que pastas de imagens importadas diretamente pelo Roteiro também apareçam aqui
  const folders = useMemo(() => {
    const merged = new Set<string>(customFolders);
    for (const img of images) {
      merged.add(img.folder);
    }
    return Array.from(merged);
  }, [customFolders, images]);

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const img of images) {
      counts.set(img.folder, (counts.get(img.folder) ?? 0) + 1);
    }
    return counts;
  }, [images]);

  const targetUploadFolder =
    selectedFolder === ALL_FOLDERS ? (folders[0] ?? 'Geral') : selectedFolder;

  const handleCreateFolder = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      return;
    }

    if (!folders.includes(trimmed)) {
      setCustomFolders((prev) => [...prev, trimmed]);
      void createImageFolder(trimmed).catch(() => {
        // Mantém pasta local se criação no servidor falhar
      });
    }
    setSelectedFolder(trimmed);
    setNewFolderName('');
    setIsCreatingFolder(false);
  };

  const handleImportFolderFromPc = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const imageFiles = Array.from(files).filter((file) => file.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      event.target.value = '';
      return;
    }

    const firstRelativePath = imageFiles[0].webkitRelativePath;
    const importedFolderName = firstRelativePath
      ? firstRelativePath.split('/')[0]
      : 'Pasta Importada';

    setCustomFolders((prev) =>
      prev.includes(importedFolderName) ? prev : [...prev, importedFolderName],
    );

    if (onUploadImages) {
      const transfer = new DataTransfer();
      for (const file of imageFiles) {
        transfer.items.add(file);
      }
      void onUploadImages(transfer.files, importedFolderName);
    } else {
      const newImages = imageFiles.map((file, index) =>
        createImageFromFile(file, index, importedFolderName),
      );
      onImagesChange((prev) => [...newImages, ...prev]);
    }

    setSelectedFolder(importedFolderName);
    event.target.value = '';
  };

  return (
    <MediaGalleryBrowser
      tabLabel="Imagens"
      previewLabel="Pré-visualização da imagem"
      emptyPreviewText="Selecione uma imagem abaixo para visualizar antes de projetar."
      searchPlaceholder="Pesquisar imagem pelo nome..."
      addButtonLabel="Adicionar Imagem"
      fileInputLabel="Selecionar imagens do computador"
      accept="image/*"
      listTitle={selectedFolder === ALL_FOLDERS ? 'Imagens Salvas' : `Pasta: ${selectedFolder}`}
      emptyListText="Nenhuma imagem nesta pasta."
      projectButtonLabel="Projetar imagem"
      addToScheduleLabel="Adicionar imagem ao roteiro"
      badgeText="IMG"
      items={images}
      onItemsChange={onImagesChange}
      selectedId={selectedImageId}
      onSelectId={onSelectImageId}
      initialItems={images}
      filterItem={(item) =>
        selectedFolder === ALL_FOLDERS || item.folder === selectedFolder
      }
      createItemFromFile={(file, index) => createImageFromFile(file, index, targetUploadFolder)}
      onUploadFiles={
        onUploadImages ? (files) => onUploadImages(files, targetUploadFolder) : undefined
      }
      extraToolbarActions={
        <>
          <input
            ref={folderInputRef}
            type="file"
            accept="image/*"
            multiple
            {...({ webkitdirectory: '' } as Record<string, string>)}
            onChange={handleImportFolderFromPc}
            className="sr-only"
            aria-label="Importar pasta de imagens do computador"
          />
          <Button
            variant="default"
            size="md"
            onClick={() => folderInputRef.current?.click()}
            className="text-xs whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Importar Pasta</span>
          </Button>
        </>
      }
      leftSidebar={
        <Panel className="w-40 xl:w-48 2xl:w-56 shrink-0">
          <PanelHeader
            title="Pastas"
            className="py-1.5"
            rightSlot={
              <IconButton
                label="Nova pasta"
                onClick={() => setIsCreatingFolder((prev) => !prev)}
                className="h-6 w-6 text-(--text-secondary)"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </IconButton>
            }
          />

          {isCreatingFolder ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleCreateFolder();
              }}
              className="p-2 border-b border-(--border-subtle) flex items-center gap-1"
            >
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(event) => setNewFolderName(event.target.value)}
                placeholder="Nome da pasta..."
                aria-label="Nome da nova pasta"
                className="min-w-0 flex-1 bg-(--bg-input) border border-(--border-subtle) rounded px-2 py-1 text-xs text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none focus:border-(--accent-primary)"
              />
              <IconButton type="submit" label="Criar pasta" variant="accent" className="h-6 w-6">
                <Check className="w-3 h-3" aria-hidden="true" />
              </IconButton>
              <IconButton
                label="Cancelar"
                onClick={() => {
                  setIsCreatingFolder(false);
                  setNewFolderName('');
                }}
                className="h-6 w-6"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </IconButton>
            </form>
          ) : null}

          <ul
            className="flex-1 overflow-y-auto custom-scrollbar py-1"
            role="listbox"
            aria-label="Pastas de imagens"
          >
            {[ALL_FOLDERS, ...folders].map((folderName) => {
              const isSelected = folderName === selectedFolder;
              const count =
                folderName === ALL_FOLDERS
                  ? images.length
                  : (folderCounts.get(folderName) ?? 0);

              return (
                <li key={folderName} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => setSelectedFolder(folderName)}
                    className={`w-full px-2.5 py-1.5 text-xs cursor-pointer flex items-center justify-between gap-2 text-left transition-colors duration-150 ${
                      isSelected
                        ? 'bg-(--bg-selected) text-(--accent-primary-text) font-semibold border-l-2 border-(--accent-primary)'
                        : 'text-(--text-primary) border-l-2 border-transparent hover:bg-(--bg-control-subtle)'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Folder className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
                      <span className="truncate">{folderName}</span>
                    </span>
                    <span className="text-[10px] text-(--text-muted) tabular-nums shrink-0">
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      }
      renderPreview={(item) =>
        item.fileUrl ? (
          <img src={item.fileUrl} alt={item.title} className="w-full h-full object-cover" />
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center gap-1 p-2 text-center"
            style={{ background: item.previewGradient ?? '#1e293b' }}
          >
            <ImageIcon className="w-6 h-6 text-white/85" aria-hidden="true" />
            <span className="text-[10px] font-medium text-white/80">Prévia da Imagem</span>
          </div>
        )
      }
      renderThumbnail={(item) =>
        item.fileUrl ? (
          <img src={item.fileUrl} alt={item.title} className="w-full h-full object-cover" />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ background: item.previewGradient ?? '#1e293b' }}
          >
            <ImageIcon className="w-6 h-6 text-white/80" aria-hidden="true" />
          </div>
        )
      }
      onProject={onProjectImage}
      onAddToSchedule={onAddToSchedule}
      onRemoved={onImageRemoved}
    />
  );
}
