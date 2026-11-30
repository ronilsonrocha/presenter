import type { PreacherAddress, PreacherGender, PreacherProfile } from '../types/presenter';

export interface PreacherFormDraft {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  roleLabel: string;
  gender: PreacherGender;
  age: string;
  address: PreacherAddress;
}

export const EMPTY_PREACHER_ADDRESS: PreacherAddress = {
  street: '',
  number: '',
  neighborhood: '',
  postalCode: '',
  city: '',
  state: '',
  country: 'Brasil',
  referencePoint: '',
};

export const EMPTY_PREACHER_DRAFT: PreacherFormDraft = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  roleLabel: 'Pregador',
  gender: 'Masculino',
  age: '',
  address: EMPTY_PREACHER_ADDRESS,
};

/**
 * Converte um pregador existente para o rascunho editável no modal do Admin.
 */
export function preacherToFormDraft(preacher: PreacherProfile): PreacherFormDraft {
  return {
    firstName: preacher.firstName,
    lastName: preacher.lastName,
    email: preacher.email,
    phone: preacher.phone,
    roleLabel: preacher.roleLabel,
    gender: preacher.gender,
    age: preacher.age !== null ? String(preacher.age) : '',
    address: { ...preacher.address },
  };
}

/**
 * Normaliza os dados do formulário antes de criar ou atualizar um pregador.
 */
export function normalizePreacherDraft(draft: PreacherFormDraft) {
  const firstName = draft.firstName.trim();
  const lastName = draft.lastName.trim();
  const parsedAge = draft.age.trim() !== '' ? Number(draft.age) : null;

  return {
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    roleLabel: draft.roleLabel.trim(),
    gender: draft.gender,
    age: parsedAge && Number.isFinite(parsedAge) && parsedAge > 0 ? parsedAge : null,
    address: {
      street: draft.address.street.trim(),
      number: draft.address.number.trim(),
      neighborhood: draft.address.neighborhood.trim(),
      postalCode: draft.address.postalCode.trim(),
      city: draft.address.city.trim(),
      state: draft.address.state.trim(),
      country: draft.address.country.trim(),
      referencePoint: draft.address.referencePoint.trim(),
    },
  };
}

/**
 * Valida se todos os campos obrigatórios do pregador (exceto ponto de referência) foram preenchidos.
 */
export function hasAllRequiredPreacherFields(
  normalized: ReturnType<typeof normalizePreacherDraft>,
): boolean {
  return Boolean(
    normalized.firstName &&
      normalized.lastName &&
      normalized.email &&
      normalized.phone &&
      normalized.roleLabel &&
      normalized.gender &&
      normalized.age !== null &&
      normalized.address.street &&
      normalized.address.number &&
      normalized.address.neighborhood &&
      normalized.address.postalCode &&
      normalized.address.city &&
      normalized.address.state &&
      normalized.address.country,
  );
}

/**
 * Formata o endereço residencial completo do pregador para exibição resumida nas listagens.
 */
export function formatPreacherAddress(address: PreacherAddress): string {
  const streetLine = [address.street.trim(), address.number.trim()].filter(Boolean).join(', ');
  const cityState = [address.city.trim(), address.state.trim()].filter(Boolean).join('/');
  const cepPart = address.postalCode.trim() ? `CEP ${address.postalCode.trim()}` : '';
  const mainParts = [
    streetLine,
    address.neighborhood.trim(),
    cepPart,
    cityState,
    address.country.trim(),
  ].filter(Boolean);

  const base = mainParts.join(' · ');
  const ref = address.referencePoint.trim();
  if (!ref) {
    return base;
  }
  return base ? `${base} (Ref.: ${ref})` : `Ref.: ${ref}`;
}

/**
 * Gera as iniciais do avatar usando a primeira letra do nome e a primeira letra do sobrenome.
 */
export function getPreacherInitials(firstName: string, lastName: string): string {
  const firstInitial = firstName.trim()[0] ?? '';
  const lastInitial = lastName.trim()[0] ?? '';
  const combined = `${firstInitial}${lastInitial}`.toUpperCase();
  return combined || 'PR';
}

/**
 * Valida a senha informada contra a senha armazenada.
 * Enquanto `storedPassword` for `null` em contas demo pré-ativadas, qualquer senha não vazia
 * é aceita até que o usuário defina ou troque sua senha explícita.
 */
export function verifyStoredPassword(storedPassword: string | null, candidate: string): boolean {
  if (!candidate.trim()) {
    return false;
  }
  return storedPassword === null ? true : candidate === storedPassword;
}
