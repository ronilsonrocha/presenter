import type {
  ImageItem,
  MusicTrackItem,
  PresentationItem,
  VideoItem,
} from '../types/presenter';
import { apiRequest, normalizeMediaUrl } from './client';

interface ImageAssetDto {
  id: number;
  title: string;
  folder: number | null;
  folder_name: string;
  file: string | null;
  preview_gradient: string;
}

interface PresentationAssetDto {
  id: number;
  title: string;
  file: string | null;
  accent_color: string;
}

interface VideoAssetDto {
  id: number;
  title: string;
  duration_seconds: number;
  file: string | null;
  preview_gradient: string;
}

interface MusicTrackDto {
  id: number;
  title: string;
  artist: string;
  duration_seconds: number;
  file: string | null;
}

interface ImageFolderDto {
  id: number;
  name: string;
}

function mapImageDto(dto: ImageAssetDto): ImageItem {
  return {
    id: String(dto.id),
    title: dto.title,
    folder: dto.folder_name || 'Geral',
    fileUrl: normalizeMediaUrl(dto.file),
    previewGradient: dto.preview_gradient || undefined,
  };
}

function mapPresentationDto(dto: PresentationAssetDto): PresentationItem {
  return {
    id: String(dto.id),
    title: dto.title,
    fileUrl: normalizeMediaUrl(dto.file),
    accentColor: dto.accent_color || undefined,
  };
}

function mapVideoDto(dto: VideoAssetDto): VideoItem {
  return {
    id: String(dto.id),
    title: dto.title,
    durationSeconds: dto.duration_seconds,
    fileUrl: normalizeMediaUrl(dto.file),
    previewGradient: dto.preview_gradient || undefined,
  };
}

function mapTrackDto(dto: MusicTrackDto): MusicTrackItem {
  return {
    id: String(dto.id),
    title: dto.title,
    artist: dto.artist || 'Artista Desconhecido',
    durationSeconds: dto.duration_seconds,
    fileUrl: normalizeMediaUrl(dto.file),
  };
}

export async function fetchImageFolders(): Promise<string[]> {
  const data = await apiRequest<ImageFolderDto[]>('/api/midias/folders/');
  return data.map((folder) => folder.name);
}

export async function createImageFolder(name: string): Promise<string> {
  const data = await apiRequest<ImageFolderDto>('/api/midias/folders/', {
    method: 'POST',
    body: { name },
  });
  return data.name;
}

export async function fetchImages(): Promise<ImageItem[]> {
  const data = await apiRequest<ImageAssetDto[]>('/api/midias/images/');
  return data.map(mapImageDto);
}

export async function uploadImage(
  file: File,
  folderName = 'Geral',
  previewGradient?: string,
): Promise<ImageItem> {
  const formData = new FormData();
  formData.append('title', file.name);
  formData.append('folder_name', folderName);
  formData.append('file', file);
  if (previewGradient) {
    formData.append('preview_gradient', previewGradient);
  }
  const data = await apiRequest<ImageAssetDto>('/api/midias/images/', {
    method: 'POST',
    body: formData,
  });
  return mapImageDto(data);
}

export async function deleteImage(imageId: string): Promise<void> {
  await apiRequest<void>(`/api/midias/images/${imageId}/`, { method: 'DELETE' });
}

export async function fetchPresentations(): Promise<PresentationItem[]> {
  const data = await apiRequest<PresentationAssetDto[]>('/api/midias/presentations/');
  return data.map(mapPresentationDto);
}

export async function uploadPresentation(
  file: File,
  accentColor?: string,
): Promise<PresentationItem> {
  const formData = new FormData();
  formData.append('title', file.name);
  formData.append('file', file);
  if (accentColor) {
    formData.append('accent_color', accentColor);
  }
  const data = await apiRequest<PresentationAssetDto>('/api/midias/presentations/', {
    method: 'POST',
    body: formData,
  });
  return mapPresentationDto(data);
}

export async function deletePresentation(presentationId: string): Promise<void> {
  await apiRequest<void>(`/api/midias/presentations/${presentationId}/`, { method: 'DELETE' });
}

export async function fetchVideos(): Promise<VideoItem[]> {
  const data = await apiRequest<VideoAssetDto[]>('/api/midias/videos/');
  return data.map(mapVideoDto);
}

export async function uploadVideo(
  file: File,
  durationSeconds = 0,
  previewGradient?: string,
): Promise<VideoItem> {
  const formData = new FormData();
  formData.append('title', file.name);
  formData.append('duration_seconds', String(durationSeconds));
  formData.append('file', file);
  if (previewGradient) {
    formData.append('preview_gradient', previewGradient);
  }
  const data = await apiRequest<VideoAssetDto>('/api/midias/videos/', {
    method: 'POST',
    body: formData,
  });
  return mapVideoDto(data);
}

export async function deleteVideo(videoId: string): Promise<void> {
  await apiRequest<void>(`/api/midias/videos/${videoId}/`, { method: 'DELETE' });
}

export async function fetchMusicTracks(): Promise<MusicTrackItem[]> {
  const data = await apiRequest<MusicTrackDto[]>('/api/midias/musics/');
  return data.map(mapTrackDto);
}

export async function uploadMusicTrack(file: File, durationSeconds = 0): Promise<MusicTrackItem> {
  const baseName = file.name.replace(/\.[^/.]+$/, '');
  const parts = baseName.split(' - ');
  const title = parts.length > 1 ? parts.slice(1).join(' - ').trim() : baseName;
  const artist = parts.length > 1 ? parts[0].trim() : 'Arquivo Local';

  const formData = new FormData();
  formData.append('title', title);
  formData.append('artist', artist);
  formData.append('duration_seconds', String(durationSeconds));
  formData.append('file', file);

  const data = await apiRequest<MusicTrackDto>('/api/midias/musics/', {
    method: 'POST',
    body: formData,
  });
  return mapTrackDto(data);
}

export async function deleteMusicTrack(trackId: string): Promise<void> {
  await apiRequest<void>(`/api/midias/musics/${trackId}/`, { method: 'DELETE' });
}
