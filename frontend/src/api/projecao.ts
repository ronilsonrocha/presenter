import type {
  BackgroundKind,
  ProjectionBackground,
  ProjectionFontSettings,
  ScheduleItem,
  ScheduleItemKind,
  SchedulePlan,
  TextAlignment,
} from '../types/presenter';
import { apiRequest, buildWsUrl, getAccessToken, normalizeMediaUrl } from './client';

export interface ProjectionSettingsDto {
  font_family: string;
  font_size_scale: number;
  text_color: string;
  is_bold: boolean;
  is_italic: boolean;
  is_underline: boolean;
  is_uppercase: boolean;
  text_align: TextAlignment;
  has_shadow: boolean;
  default_bg_kind: BackgroundKind;
  default_bg_color: string;
  default_bg_image: string | null;
  default_bg_image_name: string;
  bible_bg_kind: BackgroundKind;
  bible_bg_color: string;
  bible_bg_image: string | null;
  bible_bg_image_name: string;
}

export interface ProjectionStateDto {
  is_cleared: boolean;
  content_kind: 'none' | 'bible' | 'image' | 'presentation' | 'video';
  active_payload: Record<string, unknown>;
}

interface ScheduleItemDto {
  id: number;
  schedule: number;
  order: number;
  kind: ScheduleItemKind;
  target_id: string;
  title: string;
  subtitle: string;
  bible_version: string;
  bible_verse_number: number | null;
}

interface SchedulePlanDto {
  id: number;
  name: string;
  date: string | null;
  items: ScheduleItemDto[];
}

export interface MappedProjectionSettings {
  fontSettings: ProjectionFontSettings;
  defaultBackground: ProjectionBackground;
  bibleBackground: ProjectionBackground;
}

export function mapProjectionSettingsDto(dto: ProjectionSettingsDto): MappedProjectionSettings {
  return {
    fontSettings: {
      fontFamily: dto.font_family,
      fontSizeScale: dto.font_size_scale,
      textColor: dto.text_color,
      isBold: dto.is_bold,
      isItalic: dto.is_italic,
      isUnderline: dto.is_underline,
      isUppercase: dto.is_uppercase,
      textAlign: dto.text_align,
      hasShadow: dto.has_shadow,
    },
    defaultBackground: {
      kind: dto.default_bg_kind,
      color: dto.default_bg_color,
      imageUrl: normalizeMediaUrl(dto.default_bg_image),
      imageName: dto.default_bg_image_name || null,
    },
    bibleBackground: {
      kind: dto.bible_bg_kind,
      color: dto.bible_bg_color,
      imageUrl: normalizeMediaUrl(dto.bible_bg_image),
      imageName: dto.bible_bg_image_name || null,
    },
  };
}

function mapScheduleItemDto(dto: ScheduleItemDto): ScheduleItem {
  return {
    id: String(dto.id),
    kind: dto.kind,
    targetId: dto.target_id,
    title: dto.title,
    subtitle: dto.subtitle || undefined,
    bibleVersion: dto.bible_version || undefined,
    bibleVerseNumber: dto.bible_verse_number ?? undefined,
  };
}

function mapSchedulePlanDto(dto: SchedulePlanDto): SchedulePlan {
  return {
    id: String(dto.id),
    name: dto.name,
    date: dto.date,
    items: (dto.items ?? []).map(mapScheduleItemDto),
  };
}

export async function fetchProjectionSettings(): Promise<MappedProjectionSettings> {
  const data = await apiRequest<ProjectionSettingsDto>('/api/projecao/settings/');
  return mapProjectionSettingsDto(data);
}

export async function saveProjectionSettings(
  fontSettings: ProjectionFontSettings,
  defaultBackground: ProjectionBackground,
  bibleBackground: ProjectionBackground,
  files?: {
    defaultBgFile?: File | null;
    bibleBgFile?: File | null;
  },
): Promise<MappedProjectionSettings> {
  const formData = new FormData();
  formData.append('font_family', fontSettings.fontFamily);
  formData.append('font_size_scale', String(fontSettings.fontSizeScale));
  formData.append('text_color', fontSettings.textColor);
  formData.append('is_bold', String(fontSettings.isBold));
  formData.append('is_italic', String(fontSettings.isItalic));
  formData.append('is_underline', String(fontSettings.isUnderline));
  formData.append('is_uppercase', String(fontSettings.isUppercase));
  formData.append('text_align', fontSettings.textAlign);
  formData.append('has_shadow', String(fontSettings.hasShadow));

  formData.append('default_bg_kind', defaultBackground.kind);
  formData.append('default_bg_color', defaultBackground.color);
  formData.append('default_bg_image_name', defaultBackground.imageName ?? '');
  if (files?.defaultBgFile instanceof File) {
    formData.append('default_bg_image', files.defaultBgFile);
  }

  formData.append('bible_bg_kind', bibleBackground.kind);
  formData.append('bible_bg_color', bibleBackground.color);
  formData.append('bible_bg_image_name', bibleBackground.imageName ?? '');
  if (files?.bibleBgFile instanceof File) {
    formData.append('bible_bg_image', files.bibleBgFile);
  }

  const data = await apiRequest<ProjectionSettingsDto>('/api/projecao/settings/', {
    method: 'PATCH',
    body: formData,
  });
  return mapProjectionSettingsDto(data);
}

export async function clearProjectionBackgroundImage(
  slot: 'default' | 'bible',
): Promise<MappedProjectionSettings> {
  const body =
    slot === 'default'
      ? { default_bg_image: null, default_bg_image_name: '' }
      : { bible_bg_image: null, bible_bg_image_name: '' };
  const data = await apiRequest<ProjectionSettingsDto>('/api/projecao/settings/', {
    method: 'PATCH',
    body,
  });
  return mapProjectionSettingsDto(data);
}

export async function updateProjectionState(payload: {
  isCleared: boolean;
  contentKind: ProjectionStateDto['content_kind'];
  activePayload: Record<string, unknown>;
}): Promise<ProjectionStateDto> {
  return apiRequest<ProjectionStateDto>('/api/projecao/state/', {
    method: 'PATCH',
    body: {
      is_cleared: payload.isCleared,
      content_kind: payload.contentKind,
      active_payload: payload.activePayload,
    },
  });
}

export async function clearProjectionState(): Promise<ProjectionStateDto> {
  return apiRequest<ProjectionStateDto>('/api/projecao/state/clear/', {
    method: 'POST',
  });
}

export async function fetchSchedules(): Promise<SchedulePlan[]> {
  const data = await apiRequest<SchedulePlanDto[]>('/api/projecao/schedules/');
  return data.map(mapSchedulePlanDto);
}

export async function createSchedule(name: string, date: string | null): Promise<SchedulePlan> {
  const data = await apiRequest<SchedulePlanDto>('/api/projecao/schedules/', {
    method: 'POST',
    body: { name, date },
  });
  return mapSchedulePlanDto(data);
}

export async function updateSchedule(
  scheduleId: string,
  name: string,
  date: string | null,
): Promise<SchedulePlan> {
  const data = await apiRequest<SchedulePlanDto>(`/api/projecao/schedules/${scheduleId}/`, {
    method: 'PATCH',
    body: { name, date },
  });
  return mapSchedulePlanDto(data);
}

export async function deleteSchedule(scheduleId: string): Promise<void> {
  await apiRequest<void>(`/api/projecao/schedules/${scheduleId}/`, {
    method: 'DELETE',
  });
}

export async function addScheduleItem(
  scheduleId: string,
  item: Omit<ScheduleItem, 'id'>,
): Promise<ScheduleItem> {
  const data = await apiRequest<ScheduleItemDto>(`/api/projecao/schedules/${scheduleId}/items/`, {
    method: 'POST',
    body: {
      kind: item.kind,
      target_id: item.targetId,
      title: item.title,
      subtitle: item.subtitle ?? '',
      bible_version: item.bibleVersion ?? '',
      bible_verse_number: item.bibleVerseNumber ?? null,
    },
  });
  return mapScheduleItemDto(data);
}

export async function reorderScheduleItems(
  scheduleId: string,
  itemIds: string[],
): Promise<SchedulePlan> {
  const data = await apiRequest<SchedulePlanDto>(
    `/api/projecao/schedules/${scheduleId}/reorder/`,
    {
      method: 'POST',
      body: { item_ids: itemIds.map(Number) },
    },
  );
  return mapSchedulePlanDto(data);
}

export async function deleteScheduleItem(itemId: string): Promise<void> {
  await apiRequest<void>(`/api/projecao/schedule-items/${itemId}/`, {
    method: 'DELETE',
  });
}

export interface ProjectionSocketSnapshot {
  state: ProjectionStateDto;
  settings: ProjectionSettingsDto;
}

export function connectProjectionSocket(
  onSnapshot: (snapshot: ProjectionSocketSnapshot) => void,
): WebSocket | null {
  const token = getAccessToken();
  if (!token) {
    return null;
  }

  const wsUrl = buildWsUrl(`/ws/projecao/?token=${encodeURIComponent(token)}`);
  const socket = new WebSocket(wsUrl);

  socket.addEventListener('message', (event) => {
    try {
      const parsed = JSON.parse(String(event.data)) as {
        type?: string;
        data?: ProjectionSocketSnapshot;
      };
      if (parsed.type === 'projection.snapshot' && parsed.data) {
        onSnapshot(parsed.data);
      }
    } catch {
      // Ignora mensagens malformadas
    }
  });

  return socket;
}
