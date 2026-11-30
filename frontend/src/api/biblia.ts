import type {
  BibleHistoryEntry,
  BibleVerseItem,
  BibleVersionOption,
} from '../types/presenter';
import { apiRequest } from './client';

interface BibleVersionDto {
  id: number;
  code: string;
  name: string;
  source: 'builtin' | 'downloaded' | 'custom';
  file_name: string;
  is_enabled?: boolean;
}

export interface BibleBookDto {
  id: number;
  order: number;
  name: string;
  abbrev: string;
  testament: 'AT' | 'NT';
  chapters_count: number;
}

interface BibleVerseDto {
  id: number;
  version_code: string;
  book: number;
  book_name: string;
  chapter: number;
  number: number;
  text: string;
  metric_badge: number;
}

interface BibleHistoryDto {
  id: number;
  version_code: string;
  book: number;
  book_name: string;
  chapter: number;
  verse_number: number;
  reference: string;
  text: string;
}

function mapVersionDto(dto: BibleVersionDto): BibleVersionOption {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    source: dto.source,
    fileName: dto.file_name || null,
    isEnabled: dto.is_enabled ?? true,
  };
}

function mapVerseDto(dto: BibleVerseDto): BibleVerseItem {
  return {
    number: dto.number,
    text: dto.text,
    metricBadge: dto.metric_badge,
  };
}

function mapHistoryDto(dto: BibleHistoryDto): BibleHistoryEntry {
  return {
    id: String(dto.id),
    reference: dto.reference,
    version: dto.version_code,
    verseNumber: dto.verse_number,
    text: dto.text,
  };
}

export async function fetchInstalledBibleVersions(
  enabledOnly = false,
): Promise<BibleVersionOption[]> {
  const query = enabledOnly ? '?enabled_only=1' : '';
  const data = await apiRequest<BibleVersionDto[]>(`/api/biblia/versions/${query}`);
  return data.map(mapVersionDto);
}

export async function fetchDownloadableBibleCatalog(): Promise<BibleVersionOption[]> {
  const data = await apiRequest<BibleVersionDto[]>('/api/biblia/versions/catalog/');
  return data.map(mapVersionDto);
}

export async function installCatalogBibleVersion(versionId: number): Promise<BibleVersionOption> {
  const data = await apiRequest<BibleVersionDto>(`/api/biblia/versions/${versionId}/install/`, {
    method: 'POST',
  });
  return mapVersionDto(data);
}

export async function importCustomBibleVersion(payload: {
  code: string;
  name: string;
  file?: File | null;
}): Promise<BibleVersionOption> {
  if (payload.file) {
    const formData = new FormData();
    formData.append('code', payload.code);
    formData.append('name', payload.name);
    formData.append('file', payload.file);
    const data = await apiRequest<BibleVersionDto>('/api/biblia/versions/', {
      method: 'POST',
      body: formData,
    });
    return mapVersionDto(data);
  }

  const data = await apiRequest<BibleVersionDto>('/api/biblia/versions/', {
    method: 'POST',
    body: { code: payload.code, name: payload.name },
  });
  return mapVersionDto(data);
}

export async function toggleBibleVersion(
  versionId: number,
  isEnabled: boolean,
): Promise<BibleVersionOption> {
  const data = await apiRequest<BibleVersionDto>(`/api/biblia/versions/${versionId}/`, {
    method: 'PATCH',
    body: { is_enabled: isEnabled },
  });
  return mapVersionDto(data);
}

export async function deleteBibleVersion(versionId: number): Promise<void> {
  await apiRequest<void>(`/api/biblia/versions/${versionId}/`, {
    method: 'DELETE',
  });
}

export async function exportBibleVersionJson(versionId: number): Promise<unknown> {
  return apiRequest<unknown>(`/api/biblia/versions/${versionId}/export/`);
}

export async function fetchBibleBooks(): Promise<BibleBookDto[]> {
  return apiRequest<BibleBookDto[]>('/api/biblia/books/');
}

export async function fetchBibleVerses(params: {
  version: string;
  book?: number | string;
  chapter?: number;
  search?: string;
}): Promise<BibleVerseItem[]> {
  const query = new URLSearchParams({ version: params.version });
  if (params.book !== undefined) {
    query.set('book', String(params.book));
  }
  if (params.chapter !== undefined) {
    query.set('chapter', String(params.chapter));
  }
  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }
  const data = await apiRequest<BibleVerseDto[]>(`/api/biblia/verses/?${query.toString()}`);
  return data.map(mapVerseDto);
}

export async function fetchBibleHistory(): Promise<BibleHistoryEntry[]> {
  const data = await apiRequest<BibleHistoryDto[]>('/api/biblia/history/');
  return data.map(mapHistoryDto);
}

export async function createBibleHistoryEntry(payload: {
  versionCode: string;
  bookId: number;
  chapter: number;
  verseNumber: number;
  reference: string;
  text: string;
}): Promise<BibleHistoryEntry> {
  const data = await apiRequest<BibleHistoryDto>('/api/biblia/history/', {
    method: 'POST',
    body: {
      version_code: payload.versionCode,
      book: payload.bookId,
      chapter: payload.chapter,
      verse_number: payload.verseNumber,
      reference: payload.reference,
      text: payload.text,
    },
  });
  return mapHistoryDto(data);
}

export async function deleteBibleHistoryEntry(entryId: string): Promise<void> {
  await apiRequest<void>(`/api/biblia/history/${entryId}/`, {
    method: 'DELETE',
  });
}
