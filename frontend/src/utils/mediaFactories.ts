import type {
  ImageItem,
  MusicTrackItem,
  PresentationItem,
  VideoItem,
} from '../types/presenter';

export function stripFileExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '');
}

/**
 * Revoga URLs `blob:` criadas localmente para evitar acúmulo de memória no navegador.
 */
export function revokeBlobUrl(url: string | null | undefined): void {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

/**
 * Valida tipo MIME e tamanho máximo de uma imagem antes de criar URL local.
 */
export function validateImageUpload(file: File, maxSizeMb: number): string | null {
  if (!file.type.startsWith('image/')) {
    return 'Selecione um arquivo de imagem válido (JPG, PNG, WebP...).';
  }
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return `A imagem ultrapassa o limite de ${maxSizeMb} MB.`;
  }
  return null;
}

function buildLocalMediaId(file: File, index: number): string {
  return `${Date.now()}-${index}-${file.name}`;
}

export function createTrackFromFile(file: File, index: number): MusicTrackItem {
  return {
    id: buildLocalMediaId(file, index),
    title: stripFileExtension(file.name),
    artist: 'Arquivo local',
    durationSeconds: 0,
    fileUrl: URL.createObjectURL(file),
  };
}

export function createVideoFromFile(file: File, index: number): VideoItem {
  return {
    id: buildLocalMediaId(file, index),
    title: file.name,
    durationSeconds: 0,
    fileUrl: URL.createObjectURL(file),
  };
}

export function createImageFromFile(
  file: File,
  index: number,
  folder: string = 'Igreja',
): ImageItem {
  return {
    id: buildLocalMediaId(file, index),
    title: file.name,
    folder,
    fileUrl: URL.createObjectURL(file),
  };
}

export function createPresentationFromFile(file: File, index: number): PresentationItem {
  return {
    id: buildLocalMediaId(file, index),
    title: file.name,
    fileUrl: URL.createObjectURL(file),
  };
}
