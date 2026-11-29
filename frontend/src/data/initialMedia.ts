import type {
  BibleHistoryEntry,
  ImageItem,
  MusicTrackItem,
  PresentationItem,
  VideoItem,
} from '../types/presenter';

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
