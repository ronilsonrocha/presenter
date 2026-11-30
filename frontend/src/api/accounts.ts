import type { ChurchProfile, PreacherGender, PreacherProfile } from '../types/presenter';
import {
  apiRequest,
  normalizeMediaUrl,
  saveAuthTokens,
  saveChurchSession,
} from './client';

/** Contratos JSON retornados pelo app `apps/accounts` do Django. */
interface ChurchDto {
  id: number;
  name: string;
  email: string;
  street: string;
  number: string;
  reference_point: string;
  city: string;
  phone: string;
  pastor_lead: string;
  plan_label: string;
  background_image: string | null;
}

interface PreacherAddressDto {
  street?: string;
  number?: string;
  neighborhood?: string;
  postal_code?: string;
  city?: string;
  state?: string;
  country?: string;
  reference_point?: string;
}

interface PreacherDto {
  id: number;
  first_name: string;
  last_name: string;
  name: string;
  email?: string;
  role_label: string;
  gender?: PreacherGender;
  age?: number | null;
  phone?: string;
  address?: PreacherAddressDto;
  avatar_color: string;
  photo: string | null;
  has_password: boolean;
}

interface ChurchLoginResponseDto {
  church_token: string;
  admin_email: string | null;
  church: ChurchDto;
  profiles: PreacherDto[];
}

interface ChurchSessionResponseDto {
  admin_email: string | null;
  church: ChurchDto;
  profiles: PreacherDto[];
}

interface TokenResponseDto {
  access: string;
  refresh: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: 'admin' | 'preacher';
    role_label: string;
    church_id: number;
    photo: string | null;
  };
}

export function mapChurchDto(dto: ChurchDto): ChurchProfile {
  return {
    name: dto.name,
    email: dto.email,
    street: dto.street ?? '',
    number: dto.number ?? '',
    referencePoint: dto.reference_point ?? '',
    city: dto.city ?? '',
    phone: dto.phone ?? '',
    pastorLead: dto.pastor_lead ?? '',
    planLabel: dto.plan_label || 'Plano Igreja Pro',
    backgroundImageUrl: normalizeMediaUrl(dto.background_image),
  };
}

export function mapPreacherDto(dto: PreacherDto): PreacherProfile {
  const fullName =
    dto.name?.trim() || `${dto.first_name ?? ''} ${dto.last_name ?? ''}`.trim() || 'Pregador';
  return {
    id: String(dto.id),
    firstName: dto.first_name ?? '',
    lastName: dto.last_name ?? '',
    name: fullName,
    email: dto.email ?? '',
    roleLabel: dto.role_label ?? 'Pregador',
    gender: dto.gender ?? 'Masculino',
    age: dto.age ?? null,
    phone: dto.phone ?? '',
    address: {
      street: dto.address?.street ?? '',
      number: dto.address?.number ?? '',
      neighborhood: dto.address?.neighborhood ?? '',
      postalCode: dto.address?.postal_code ?? '',
      city: dto.address?.city ?? '',
      state: dto.address?.state ?? '',
      country: dto.address?.country ?? 'Brasil',
      referencePoint: dto.address?.reference_point ?? '',
    },
    avatarColor: dto.avatar_color || '#45586e',
    photoUrl: normalizeMediaUrl(dto.photo),
    hasPassword: Boolean(dto.has_password),
    password: null,
  };
}

function toPreacherWritePayload(profile: Omit<PreacherProfile, 'id'> | PreacherProfile) {
  return {
    first_name: profile.firstName,
    last_name: profile.lastName,
    email: profile.email,
    phone: profile.phone,
    role_label: profile.roleLabel,
    gender: profile.gender,
    age: profile.age,
    avatar_color: profile.avatarColor,
    address: {
      street: profile.address.street,
      number: profile.address.number,
      neighborhood: profile.address.neighborhood,
      postal_code: profile.address.postalCode,
      city: profile.address.city,
      state: profile.address.state,
      country: profile.address.country,
      reference_point: profile.address.referencePoint,
    },
  };
}

export async function loginChurch(email: string, password: string, stayConnected: boolean) {
  const data = await apiRequest<ChurchLoginResponseDto>('/api/accounts/church/login/', {
    method: 'POST',
    withAuth: false,
    body: { email, password, stay_connected: stayConnected },
  });
  saveChurchSession(data.church_token, data.church.email, stayConnected);
  return {
    church: mapChurchDto(data.church),
    profiles: data.profiles.map(mapPreacherDto),
    adminEmail: data.admin_email,
  };
}

export async function fetchChurchSessionProfiles() {
  const data = await apiRequest<ChurchSessionResponseDto>('/api/accounts/church/profiles/', {
    method: 'GET',
    withAuth: false,
    withChurchToken: true,
  });
  return {
    church: mapChurchDto(data.church),
    profiles: data.profiles.map(mapPreacherDto),
    adminEmail: data.admin_email,
  };
}

export async function authenticateProfile(
  target: { kind: 'admin' } | { kind: 'preacher'; preacherId: string },
  password: string,
) {
  const body =
    target.kind === 'admin'
      ? { is_admin: true, password }
      : { profile_id: Number(target.preacherId), password };

  const data = await apiRequest<TokenResponseDto>('/api/accounts/token/', {
    method: 'POST',
    withAuth: false,
    withChurchToken: true,
    body,
  });
  saveAuthTokens(data.access, data.refresh);
  return data.user;
}

export async function updateChurchDetail(church: ChurchProfile): Promise<ChurchProfile> {
  const data = await apiRequest<ChurchDto>('/api/accounts/church/', {
    method: 'PATCH',
    body: {
      name: church.name,
      email: church.email,
      street: church.street,
      number: church.number,
      reference_point: church.referencePoint,
      city: church.city,
      phone: church.phone,
      pastor_lead: church.pastorLead,
    },
  });
  return mapChurchDto(data);
}

export async function uploadChurchBackground(file: File | null): Promise<ChurchProfile> {
  if (file === null) {
    const data = await apiRequest<ChurchDto>('/api/accounts/church/', {
      method: 'PATCH',
      body: { background_image: null },
    });
    return mapChurchDto(data);
  }

  const formData = new FormData();
  formData.append('background_image', file);
  const data = await apiRequest<ChurchDto>('/api/accounts/church/', {
    method: 'PATCH',
    body: formData,
  });
  return mapChurchDto(data);
}

export async function fetchAdminPreachers(): Promise<PreacherProfile[]> {
  const data = await apiRequest<PreacherDto[]>('/api/accounts/preachers/');
  return data.map(mapPreacherDto);
}

export async function createAdminPreacher(
  draft: Omit<PreacherProfile, 'id'>,
): Promise<PreacherProfile> {
  const data = await apiRequest<PreacherDto>('/api/accounts/preachers/', {
    method: 'POST',
    body: toPreacherWritePayload(draft),
  });
  return mapPreacherDto(data);
}

export async function updateAdminPreacher(profile: PreacherProfile): Promise<PreacherProfile> {
  const data = await apiRequest<PreacherDto>(`/api/accounts/preachers/${profile.id}/`, {
    method: 'PATCH',
    body: toPreacherWritePayload(profile),
  });
  return mapPreacherDto(data);
}

export async function deleteAdminPreacher(preacherId: string): Promise<void> {
  await apiRequest<void>(`/api/accounts/preachers/${preacherId}/`, {
    method: 'DELETE',
  });
}

export async function uploadPreacherSelfPhoto(file: File | null): Promise<string | null> {
  if (file === null) {
    const data = await apiRequest<{ id: number; photo: string | null }>('/api/accounts/me/photo/', {
      method: 'PATCH',
      body: { photo: null },
    });
    return normalizeMediaUrl(data.photo);
  }

  const formData = new FormData();
  formData.append('photo', file);
  const data = await apiRequest<{ id: number; photo: string | null }>('/api/accounts/me/photo/', {
    method: 'PATCH',
    body: formData,
  });
  return normalizeMediaUrl(data.photo);
}

export async function changeAuthenticatedPassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<void> {
  await apiRequest('/api/accounts/password/change/', {
    method: 'POST',
    body: {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    },
  });
}

export async function requestFirstAccessLink(preacherId: string): Promise<string> {
  const data = await apiRequest<{ detail: string }>('/api/accounts/password/first-access/', {
    method: 'POST',
    withAuth: false,
    withChurchToken: true,
    body: { preacher_id: Number(preacherId) },
  });
  return data.detail;
}

export async function requestPasswordReset(payload: {
  email?: string;
  preacherId?: string;
  isAdmin?: boolean;
}): Promise<string> {
  const data = await apiRequest<{ detail: string }>('/api/accounts/password/reset/', {
    method: 'POST',
    withAuth: false,
    withChurchToken: Boolean(payload.preacherId || payload.isAdmin),
    body: {
      email: payload.email,
      preacher_id: payload.preacherId ? Number(payload.preacherId) : undefined,
      is_admin: payload.isAdmin,
    },
  });
  return data.detail;
}

export async function confirmPasswordToken(
  uid: string,
  token: string,
  newPassword: string,
  confirmPassword: string,
): Promise<string> {
  const data = await apiRequest<{ detail: string }>('/api/accounts/password/confirm/', {
    method: 'POST',
    withAuth: false,
    body: {
      uid,
      token,
      new_password: newPassword,
      confirm_password: confirmPassword,
    },
  });
  return data.detail;
}
