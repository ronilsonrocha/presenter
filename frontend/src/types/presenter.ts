import type { LucideIcon } from 'lucide-react';

/**
 * Define os identificadores válidos das abas principais do painel.
 * Usar union type literal impede passar strings inválidas em tempo de compilação.
 */
export type WorkspaceTabId =
  | 'biblia'
  | 'musicas'
  | 'imagens'
  | 'apresentacao'
  | 'videos';

/**
 * Representa uma aba de navegação do workspace central.
 */
export interface WorkspaceTab {
  id: WorkspaceTabId;
  label: string;
  icon: LucideIcon;
}

/**
 * Representa um versículo exibido na coluna de versículos.
 */
export interface BibleVerseItem {
  number: number;
  text: string;
  metricBadge: number;
}

/**
 * Código identificador de uma versão bíblica (padrão, baixada ou personalizada).
 */
export type BibleVersionCode = string;

export interface BibleVersionOption {
  id?: number;
  code: BibleVersionCode;
  name: string;
  source?: 'builtin' | 'downloaded' | 'custom';
  fileName?: string | null;
  isEnabled?: boolean;
}

/**
 * Telas principais do fluxo SaaS (Login da Igreja -> Perfis -> Admin ou Projeção).
 */
export type AppScreen = 'church-login' | 'profiles' | 'admin' | 'workspace';

/**
 * Dados cadastrais da igreja conectada.
 */
export interface ChurchProfile {
  name: string;
  email: string;
  street: string;
  number: string;
  referencePoint: string;
  city: string;
  phone: string;
  pastorLead: string;
  planLabel: string;
  backgroundImageUrl: string | null;
}

export type PreacherGender = 'Masculino' | 'Feminino';

/**
 * Endereço residencial completo do pregador.
 */
export interface PreacherAddress {
  street: string;
  number: string;
  neighborhood: string;
  postalCode: string;
  city: string;
  state: string;
  country: string;
  referencePoint: string;
}

/**
 * Perfil de um pregador/operador pertencente à igreja.
 */
export interface PreacherProfile {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  roleLabel: string;
  gender: PreacherGender;
  age: number | null;
  phone: string;
  address: PreacherAddress;
  avatarColor: string;
  photoUrl: string | null;
  /** False até o pregador criar sua própria senha no 1º acesso via link por e-mail */
  hasPassword: boolean;
  /** Null para contas demo ainda sem senha explícita ou aguardando 1º acesso */
  password: string | null;
}

/**
 * Representa um versículo registrado no histórico recente de leitura/projeção.
 */
export interface BibleHistoryEntry {
  id: string;
  reference: string;
  version: BibleVersionCode;
  verseNumber: number;
  text: string;
}

/**
 * Representa uma faixa musical salva no acervo da igreja.
 */
export interface MusicTrackItem {
  id: string;
  title: string;
  artist: string;
  durationSeconds: number;
  fileUrl: string | null;
}

/**
 * Representa um vídeo salvo no acervo do aplicativo.
 */
export interface VideoItem {
  id: string;
  title: string;
  durationSeconds: number;
  fileUrl: string | null;
  previewGradient?: string;
}

/**
 * Representa uma apresentação em PDF salva no acervo do aplicativo.
 */
export interface PresentationItem {
  id: string;
  title: string;
  fileUrl: string | null;
  accentColor?: string;
}

/**
 * Representa uma imagem salva no acervo do aplicativo.
 */
export interface ImageItem {
  id: string;
  title: string;
  folder: string;
  fileUrl: string | null;
  previewGradient?: string;
}

/**
 * Conteúdo ativo na tela de pré-visualização/projeção lateral (vídeo, PDF ou imagem).
 */
export type ProjectedContent =
  | { kind: 'video'; item: VideoItem }
  | { kind: 'presentation'; item: PresentationItem }
  | { kind: 'image'; item: ImageItem };

/**
 * Tipos de itens aceitos na fila ordenada do Roteiro.
 */
export type ScheduleItemKind = 'bible' | 'image' | 'presentation' | 'video' | 'music';

/**
 * Referência interna (link) dentro do Roteiro para um item salvo no aplicativo ou versículo.
 * Não duplica o arquivo físico: aponta para `targetId` na biblioteca correspondente.
 */
export interface ScheduleItem {
  id: string;
  kind: ScheduleItemKind;
  targetId: string;
  title: string;
  subtitle?: string;
  bibleVersion?: BibleVersionCode;
  bibleVerseNumber?: number;
}

/**
 * Representa um roteiro nomeado com data opcional (ex.: Culto de Domingo, Quarta-feira).
 */
export interface SchedulePlan {
  id: string;
  name: string;
  date: string | null;
  items: readonly ScheduleItem[];
}

/**
 * Alinhamento horizontal aceito para os textos de saída na projeção.
 */
export type TextAlignment = 'left' | 'center' | 'right';

/**
 * Configuração tipográfica aplicada a todos os textos de saída da Bíblia.
 * Utiliza escala relativa (`fontSizeScale` em cqw/vw) para manter proporção fiel entre prévia e telão.
 */
export interface ProjectionFontSettings {
  fontFamily: string;
  fontSizeScale: number;
  textColor: string;
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  isUppercase: boolean;
  textAlign: TextAlignment;
  hasShadow: boolean;
}

/**
 * Tipo de preenchimento aceito para fundos de projeção (cor sólida ou imagem).
 */
export type BackgroundKind = 'color' | 'image';

/**
 * Configuração de um fundo de projeção (usada tanto no Fundo Padrão quanto no Fundo da Bíblia).
 */
export interface ProjectionBackground {
  kind: BackgroundKind;
  color: string;
  imageUrl: string | null;
  imageName: string | null;
}

export const DEFAULT_PROJECTION_FONT_SETTINGS: ProjectionFontSettings = {
  fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  fontSizeScale: 4.8,
  textColor: '#ffffff',
  isBold: true,
  isItalic: false,
  isUnderline: false,
  isUppercase: false,
  textAlign: 'center',
  hasShadow: true,
};

export const DEFAULT_IDLE_BACKGROUND: ProjectionBackground = {
  kind: 'color',
  color: '#0f172a',
  imageUrl: null,
  imageName: null,
};

export const DEFAULT_BIBLE_BACKGROUND: ProjectionBackground = {
  kind: 'image',
  color: '#111827',
  imageUrl: null,
  imageName: null,
};
