import type {
  BibleHistoryEntry,
  BibleVersionCode,
  BibleVersionOption,
  ChurchProfile,
  ImageItem,
  MusicTrackItem,
  PreacherProfile,
  PresentationItem,
  VideoItem,
} from '../types/presenter';

export const INITIAL_CHURCH: ChurchProfile = {
  name: 'Igreja Batista Central',
  email: 'contato@igrejabatista.com',
  street: 'Av. Paulista',
  number: '1000',
  referencePoint: 'Próximo ao metrô',
  city: 'São Paulo - SP',
  phone: '(11) 99999-0000',
  pastorLead: 'Pr. João Silva',
  planLabel: 'Plano Igreja Pro',
  backgroundImageUrl: null,
};

export const INITIAL_PREACHERS: readonly PreacherProfile[] = [
  {
    id: 'pr-1',
    firstName: 'João',
    lastName: 'Silva',
    name: 'Pr. João Silva',
    email: 'joao.silva@igrejabatista.com',
    roleLabel: 'Pastor Titular',
    gender: 'Masculino',
    age: 42,
    phone: '(11) 99999-0001',
    address: {
      street: 'Rua das Oliveiras',
      number: '120',
      neighborhood: 'Centro',
      postalCode: '01001-000',
      city: 'São Paulo',
      state: 'SP',
      country: 'Brasil',
      referencePoint: 'Próximo à Praça Central',
    },
    avatarColor: '#2563eb',
    photoUrl: null,
    hasPassword: true,
    password: null,
  },
  {
    id: 'pr-2',
    firstName: 'Marcos',
    lastName: 'Lima',
    name: 'Pr. Marcos Lima',
    email: 'marcos.lima@igrejabatista.com',
    roleLabel: 'Co-pastor',
    gender: 'Masculino',
    age: 37,
    phone: '(11) 99999-0002',
    address: {
      street: 'Av. Central',
      number: '450',
      neighborhood: 'Pituba',
      postalCode: '41830-450',
      city: 'Salvador',
      state: 'BA',
      country: 'Brasil',
      referencePoint: 'Ao lado do mercado',
    },
    avatarColor: '#059669',
    photoUrl: null,
    hasPassword: true,
    password: null,
  },
  {
    id: 'pr-3',
    firstName: 'Lucas',
    lastName: 'Souza',
    name: 'Ev. Lucas Souza',
    email: 'lucas.souza@igrejabatista.com',
    roleLabel: 'Pregador',
    gender: 'Masculino',
    age: 29,
    phone: '(11) 99999-0003',
    address: {
      street: 'Rua Esperança',
      number: '85',
      neighborhood: 'Bela Vista',
      postalCode: '01310-100',
      city: 'São Paulo',
      state: 'SP',
      country: 'Brasil',
      referencePoint: 'Em frente à escola',
    },
    avatarColor: '#d97706',
    photoUrl: null,
    hasPassword: false,
    password: null,
  },
];

export const ALL_BIBLE_VERSIONS: readonly BibleVersionOption[] = [
  { code: 'ACF', name: 'ACF — Almeida Corrigida Fiel', source: 'builtin' },
  { code: 'ARA', name: 'ARA — Almeida Revista e Atualizada', source: 'builtin' },
  { code: 'NVI', name: 'NVI — Nova Versão Internacional', source: 'builtin' },
  { code: 'NVT', name: 'NVT — Nova Versão Transformadora', source: 'builtin' },
  { code: 'NTLH', name: 'NTLH — Nova Tradução na Linguagem de Hoje', source: 'builtin' },
];

export const DOWNLOADABLE_BIBLE_CATALOG: readonly BibleVersionOption[] = [
  { code: 'ARC', name: 'ARC — Almeida Revista e Corrigida', source: 'downloaded' },
  { code: 'NAA', name: 'NAA — Nova Almeida Atualizada', source: 'downloaded' },
  { code: 'KJA', name: 'KJA — King James Atualizada', source: 'downloaded' },
  { code: 'TB', name: 'TB — Tradução Brasileira', source: 'downloaded' },
  { code: 'OL', name: 'OL — O Livro', source: 'downloaded' },
];

export const INITIAL_ENABLED_BIBLE_VERSIONS: readonly BibleVersionCode[] = [
  'ACF',
  'ARA',
  'NVI',
  'NVT',
  'NTLH',
];

export const INITIAL_ACTIVE_VERSE: BibleHistoryEntry = {
  id: 'Gênesis-1-1',
  reference: 'Gênesis 1:1',
  version: 'ACF',
  verseNumber: 1,
  text: 'NO princípio criou Deus os céus e a terra.',
};

export const INITIAL_IMAGE_FOLDERS: readonly string[] = [
  'Culto da Família',
  'Santa Ceia',
  'Jovens',
  'Oração',
];

export const INITIAL_IMAGES: readonly ImageItem[] = [
  {
    id: 'img1',
    title: 'Culto_da_Familia_Arte.jpg',
    folder: 'Culto da Família',
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #1e293b 0%, #b45309 65%, #0f172a 100%)',
  },
  {
    id: 'img2',
    title: 'Familia_Abertura.jpg',
    folder: 'Culto da Família',
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #312e81 0%, #c2410c 65%, #1e1b4b 100%)',
  },
  {
    id: 'img3',
    title: 'Santa_Ceia_Domingo.png',
    folder: 'Santa Ceia',
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #450a0a 0%, #7f1d1d 55%, #1c1917 100%)',
  },
  {
    id: 'img4',
    title: 'Congresso_Jovens_Banner.jpg',
    folder: 'Jovens',
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #0f172a 0%, #2563eb 60%, #1e1b4b 100%)',
  },
  {
    id: 'img5',
    title: 'Fundo_Oracao_Manha.png',
    folder: 'Oração',
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #064e3b 0%, #0f766e 55%, #0f172a 100%)',
  },
];

export const INITIAL_PRESENTATIONS: readonly PresentationItem[] = [
  {
    id: 'p1',
    title: 'Estudo_Biblico_Quarta.pdf',
    fileUrl: null,
    accentColor: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
  },
  {
    id: 'p2',
    title: 'Escola_Dominical_Licao_04.pdf',
    fileUrl: null,
    accentColor: 'linear-gradient(135deg, #1e3a8a 0%, #1e1b4b 100%)',
  },
  {
    id: 'p3',
    title: 'Avisos_Congregacao.pdf',
    fileUrl: null,
    accentColor: 'linear-gradient(135deg, #3f2e1d 0%, #1c1917 100%)',
  },
  {
    id: 'p4',
    title: 'Encontro_de_Jovens.pdf',
    fileUrl: null,
    accentColor: 'linear-gradient(135deg, #064e3b 0%, #0f172a 100%)',
  },
];

export const INITIAL_VIDEOS: readonly VideoItem[] = [
  {
    id: 'v1',
    title: 'Abertura_Culto_Domingo.mp4',
    durationSeconds: 135,
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #1e293b 0%, #3b2d4a 55%, #0f172a 100%)',
  },
  {
    id: 'v2',
    title: 'Contagem_Regressiva_5min.mp4',
    durationSeconds: 300,
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%, #1e1b4b 100%)',
  },
  {
    id: 'v3',
    title: 'Avisos_Semana_Igreja.mp4',
    durationSeconds: 88,
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #1f2937 0%, #78350f 60%, #111827 100%)',
  },
  {
    id: 'v4',
    title: 'Fundo_Louvor_Luzes.mp4',
    durationSeconds: 240,
    fileUrl: null,
    previewGradient: 'linear-gradient(135deg, #111827 0%, #065f46 55%, #0f172a 100%)',
  },
];

export const INITIAL_TRACKS: readonly MusicTrackItem[] = [
  { id: '1', title: 'Grandioso És Tu', artist: 'Harpa Cristã', durationSeconds: 254, fileUrl: null },
  { id: '2', title: 'Lugar Secreto', artist: 'Gabriela Rocha', durationSeconds: 318, fileUrl: null },
  { id: '3', title: 'Bondade de Deus', artist: 'Isaías Saad', durationSeconds: 292, fileUrl: null },
  { id: '4', title: 'A Casa É Sua', artist: 'Casa Worship', durationSeconds: 365, fileUrl: null },
  { id: '5', title: 'Porque Ele Vive', artist: 'Harpa Cristã', durationSeconds: 241, fileUrl: null },
];
