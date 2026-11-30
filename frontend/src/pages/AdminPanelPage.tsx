import {
  ArrowLeft,
  BookOpen,
  Building2,
  FileText,
  Film,
  Image as ImageIcon,
  Mail,
  Music,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { changeAuthenticatedPassword } from '../api/accounts';
import { ApiError } from '../api/client';
import { BibleVersionsSection } from '../components/admin/BibleVersionsSection';
import { ChurchProfileSection } from '../components/admin/ChurchProfileSection';
import { PreacherFormFields } from '../components/admin/PreacherFormFields';
import { Button, IconButton } from '../components/ui/Button';
import { ChangePasswordForm } from '../components/ui/ChangePasswordForm';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { Panel, PanelHeader } from '../components/ui/Panel';
import { ProfileAvatar } from '../components/ui/ProfileAvatar';
import { StatusBanner } from '../components/ui/StatusBanner';
import { useTransientMessage } from '../hooks/useTransientMessage';
import type {
  BibleVersionCode,
  BibleVersionOption,
  ChurchProfile,
  ImageItem,
  MusicTrackItem,
  PreacherProfile,
  PresentationItem,
  VideoItem,
} from '../types/presenter';
import {
  EMPTY_PREACHER_DRAFT,
  type PreacherFormDraft,
  getPreacherInitials,
  hasAllRequiredPreacherFields,
  normalizePreacherDraft,
  preacherToFormDraft,
} from '../utils/preacher';

type AdminSectionId =
  | 'preachers'
  | 'admin-security'
  | 'church'
  | 'bible'
  | 'music'
  | 'videos'
  | 'images'
  | 'presentations';

interface AdminPanelPageProps {
  church: ChurchProfile;
  preachers: readonly PreacherProfile[];
  bibleVersions: readonly BibleVersionOption[];
  enabledBibleVersions: readonly BibleVersionCode[];
  tracks: readonly MusicTrackItem[];
  videos: readonly VideoItem[];
  images: readonly ImageItem[];
  presentations: readonly PresentationItem[];
  onUpdateChurch: (next: ChurchProfile) => void;
  onSaveChurch?: (next: ChurchProfile) => Promise<void>;
  onUploadChurchBackground?: (file: File | null) => Promise<void>;
  onAddPreacher: (preacher: Omit<PreacherProfile, 'id'>) => Promise<void> | void;
  onUpdatePreacher: (preacher: PreacherProfile) => Promise<void> | void;
  onRemovePreacher: (preacherId: string) => Promise<void> | void;
  onToggleBibleVersion: (code: BibleVersionCode) => Promise<void> | void;
  onAddBibleVersion: (
    version: BibleVersionOption & { file?: File | null },
  ) => Promise<void> | void;
  onInstallCatalogVersion?: (version: BibleVersionOption) => Promise<void> | void;
  onRemoveBibleVersion: (code: BibleVersionCode) => Promise<void> | void;
  onAddTracks: (files: FileList) => Promise<void> | void;
  onRemoveTrack: (id: string) => Promise<void> | void;
  onAddVideos: (files: FileList) => Promise<void> | void;
  onRemoveVideo: (id: string) => Promise<void> | void;
  onAddImages: (files: FileList) => Promise<void> | void;
  onRemoveImage: (id: string) => Promise<void> | void;
  onAddPresentations: (files: FileList) => Promise<void> | void;
  onRemovePresentation: (id: string) => Promise<void> | void;
  onBackToProfiles: () => Promise<void> | void;
}

const DEFAULT_AVATAR_COLOR = '#45586e';

/**
 * Painel Administrativo da Igreja ("Admin").
 * Todos os cadastros, edições e uploads são persistidos diretamente no backend Django.
 */
export function AdminPanelPage({
  church,
  preachers,
  bibleVersions,
  enabledBibleVersions,
  tracks,
  videos,
  images,
  presentations,
  onUpdateChurch,
  onSaveChurch,
  onUploadChurchBackground,
  onAddPreacher,
  onUpdatePreacher,
  onRemovePreacher,
  onToggleBibleVersion,
  onAddBibleVersion,
  onInstallCatalogVersion,
  onRemoveBibleVersion,
  onAddTracks,
  onRemoveTrack,
  onAddVideos,
  onRemoveVideo,
  onAddImages,
  onRemoveImage,
  onAddPresentations,
  onRemovePresentation,
  onBackToProfiles,
}: AdminPanelPageProps) {
  const [activeSection, setActiveSection] = useState<AdminSectionId>('preachers');

  const [newPreacherDraft, setNewPreacherDraft] =
    useState<PreacherFormDraft>(EMPTY_PREACHER_DRAFT);
  const [preacherError, setPreacherError] = useState('');
  const [isSavingPreacher, setIsSavingPreacher] = useState(false);

  const [editTarget, setEditTarget] = useState<PreacherProfile | null>(null);
  const [editDraft, setEditDraft] = useState<PreacherFormDraft>(EMPTY_PREACHER_DRAFT);
  const [editError, setEditError] = useState('');
  const [removeTarget, setRemoveTarget] = useState<PreacherProfile | null>(null);
  const [preacherFeedback, setPreacherFeedback] = useTransientMessage(5000);

  const audioInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const navItems: readonly { id: AdminSectionId; label: string; count?: number; icon: typeof Users }[] = [
    { id: 'preachers', label: 'Pregadores', count: preachers.length, icon: Users },
    { id: 'admin-security', label: 'Senha do Admin', icon: ShieldCheck },
    { id: 'church', label: 'Dados da Igreja', icon: Building2 },
    { id: 'bible', label: 'Versões da Bíblia', count: enabledBibleVersions.length, icon: BookOpen },
    { id: 'music', label: 'Músicas', count: tracks.length, icon: Music },
    { id: 'videos', label: 'Vídeos', count: videos.length, icon: Film },
    { id: 'images', label: 'Imagens', count: images.length, icon: ImageIcon },
    { id: 'presentations', label: 'Apresentações (PDF)', count: presentations.length, icon: FileText },
  ];

  const handleCreatePreacher = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = normalizePreacherDraft(newPreacherDraft);
    if (!hasAllRequiredPreacherFields(normalized)) {
      return;
    }

    setPreacherError('');
    setIsSavingPreacher(true);
    try {
      await onAddPreacher({
        ...normalized,
        avatarColor: DEFAULT_AVATAR_COLOR,
        photoUrl: null,
        hasPassword: false,
        password: null,
      });
      setNewPreacherDraft(EMPTY_PREACHER_DRAFT);
      setPreacherFeedback(`Pregador ${normalized.name} cadastrado com sucesso.`);
    } catch (error) {
      setPreacherError(
        error instanceof ApiError ? error.message : 'Não foi possível cadastrar o pregador.',
      );
    } finally {
      setIsSavingPreacher(false);
    }
  };

  const handleOpenEditModal = (preacher: PreacherProfile) => {
    setEditError('');
    setEditDraft(preacherToFormDraft(preacher));
    setEditTarget(preacher);
  };

  const handleSaveEditedPreacher = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editTarget) {
      return;
    }
    const normalized = normalizePreacherDraft(editDraft);
    if (!hasAllRequiredPreacherFields(normalized)) {
      return;
    }

    setEditError('');
    setIsSavingPreacher(true);
    try {
      await onUpdatePreacher({
        ...editTarget,
        ...normalized,
      });
      setEditTarget(null);
      setPreacherFeedback(`Dados de ${normalized.name} atualizados com sucesso.`);
    } catch (error) {
      setEditError(
        error instanceof ApiError ? error.message : 'Não foi possível atualizar o pregador.',
      );
    } finally {
      setIsSavingPreacher(false);
    }
  };

  const handleFilePick = (
    event: ChangeEvent<HTMLInputElement>,
    handler: (files: FileList) => Promise<void> | void,
  ) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      void handler(files);
    }
    event.target.value = '';
  };

  return (
    <div className="h-screen w-full bg-(--bg-app) text-(--text-primary) flex flex-col overflow-hidden">
      <header className="px-4 py-2.5 bg-(--bg-panel) border-b border-(--border-subtle) flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-(--accent-primary) text-(--accent-primary-contrast) flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-(--text-primary) truncate">
              Painel Admin — {church.name}
            </h1>
            <p className="text-[11px] text-(--text-muted) truncate">{church.email}</p>
          </div>
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={() => void onBackToProfiles()}
          className="shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Voltar aos Perfis</span>
        </Button>
      </header>

      <main className="flex-1 min-h-0 p-2.5 xl:p-3.5 flex flex-col md:flex-row gap-2.5 xl:gap-3.5 overflow-hidden">
        <aside
          className="w-full md:w-56 lg:w-64 xl:w-72 2xl:w-80 shrink-0 flex flex-col min-h-0"
          aria-label="Menu do administrador"
        >
          <Panel className="bg-(--bg-panel) flex-1">
            <PanelHeader title="Gerenciar Sistema" />
            <nav className="p-2 space-y-1 overflow-y-auto custom-scrollbar">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isSelected = activeSection === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full px-3 py-2 rounded-lg text-xs cursor-pointer flex items-center justify-between gap-2 text-left transition-colors duration-150 ${
                      isSelected
                        ? 'bg-(--bg-selected) text-(--accent-primary-text) font-semibold border-l-2 border-(--accent-primary)'
                        : 'text-(--text-primary) border-l-2 border-transparent hover:bg-(--bg-control-subtle)'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined ? (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-(--bg-pill) text-(--text-muted) tabular-nums">
                        {item.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </Panel>
        </aside>

        <section className="flex-1 min-w-0 min-h-0 flex flex-col">
          <Panel className="flex-1 bg-(--bg-panel) p-4 xl:p-6 overflow-y-auto custom-scrollbar">
            {activeSection === 'preachers' ? (
              <div className="space-y-5 max-w-3xl xl:max-w-4xl 2xl:max-w-5xl">
                <div>
                  <h2 className="text-sm font-bold text-(--text-primary)">
                    Adicionar Novo Pregador
                  </h2>
                  <p className="text-xs text-(--text-muted)">
                    Todos os campos com * são obrigatórios (apenas o ponto de referência é
                    opcional). O pregador cria a própria senha no primeiro acesso por e-mail.
                  </p>
                </div>

                <form
                  method="POST"
                  onSubmit={(e) => void handleCreatePreacher(e)}
                  className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-4 space-y-3"
                >
                  <PreacherFormFields value={newPreacherDraft} onChange={setNewPreacherDraft} />

                  <div className="rounded-lg border border-(--border-subtle) bg-(--bg-input)/50 px-3 py-2 text-[11px] text-(--text-muted) flex items-start gap-2">
                    <Mail className="w-3.5 h-3.5 text-(--accent-primary) shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>Primeiro acesso automático:</strong> ao clicar no perfil pela primeira
                      vez, o sistema enviará um link para o e-mail cadastrado para que o pregador
                      crie a própria senha com segurança.
                    </span>
                  </div>

                  {preacherError ? (
                    <p role="alert" aria-live="polite" className="text-xs text-rose-500">
                      {preacherError}
                    </p>
                  ) : null}

                  <div className="flex justify-end pt-1">
                    <Button type="submit" variant="accent" size="sm" disabled={isSavingPreacher}>
                      {isSavingPreacher ? 'Salvando...' : 'Adicionar Pregador'}
                    </Button>
                  </div>
                </form>

                {preacherFeedback ? <StatusBanner message={preacherFeedback} /> : null}

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
                    Pregadores Cadastrados ({preachers.length})
                  </h3>
                  <ul className="grid grid-cols-1 2xl:grid-cols-2 gap-2.5">
                    {preachers.map((preacher) => (
                      <li
                        key={preacher.id}
                        className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) px-3 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ProfileAvatar
                            photoUrl={preacher.photoUrl}
                            alt={preacher.name}
                            initials={getPreacherInitials(preacher.firstName, preacher.lastName)}
                            backgroundColor={preacher.avatarColor}
                            className="w-9 h-9 rounded-lg text-xs"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-(--text-primary) truncate">
                              {`${preacher.firstName} ${preacher.lastName}`.trim() || preacher.name}
                            </p>
                            <p className="text-[11px] text-(--text-muted) truncate">
                              {preacher.roleLabel}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <IconButton
                            label={`Editar pregador ${preacher.name}`}
                            onClick={() => handleOpenEditModal(preacher)}
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </IconButton>

                          <IconButton
                            variant="danger"
                            label={`Remover pregador ${preacher.name}`}
                            onClick={() => setRemoveTarget(preacher)}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {activeSection === 'admin-security' ? (
              <div className="space-y-5 max-w-xl xl:max-w-2xl">
                <div>
                  <h2 className="text-sm font-bold text-(--text-primary)">
                    Senha do Administrador
                  </h2>
                  <p className="text-xs text-(--text-muted)">
                    Atualize a senha usada para acessar o painel Admin da igreja.
                  </p>
                </div>

                <div className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-4 space-y-3">
                  <ChangePasswordForm
                    profileLabel="Admin"
                    fieldNamePrefix="admin_settings"
                    submitLabel="Trocar senha do Admin"
                    onSavePassword={(currentPwd, nextPwd, confirmPwd) =>
                      changeAuthenticatedPassword(currentPwd, nextPwd, confirmPwd)
                    }
                  />
                </div>
              </div>
            ) : null}

            {activeSection === 'church' ? (
              <ChurchProfileSection
                church={church}
                onUpdateChurch={onUpdateChurch}
                onSaveChurch={onSaveChurch}
                onUploadBackground={onUploadChurchBackground}
              />
            ) : null}

            {activeSection === 'bible' ? (
              <BibleVersionsSection
                bibleVersions={bibleVersions}
                enabledBibleVersions={enabledBibleVersions}
                onToggleBibleVersion={onToggleBibleVersion}
                onAddBibleVersion={onAddBibleVersion}
                onInstallCatalogVersion={onInstallCatalogVersion}
                onRemoveBibleVersion={onRemoveBibleVersion}
              />
            ) : null}

            {activeSection === 'music' ? (
              <AdminMediaListSection
                title="Músicas da Igreja"
                description="Adicione faixas de áudio que ficarão disponíveis na aba Músicas para os pregadores."
                addLabel="Adicionar Música"
                items={tracks.map((t) => ({ id: t.id, title: t.title, subtitle: t.artist }))}
                onTriggerUpload={() => audioInputRef.current?.click()}
                onRemove={(id) => void onRemoveTrack(id)}
              />
            ) : null}

            {activeSection === 'videos' ? (
              <AdminMediaListSection
                title="Vídeos da Igreja"
                description="Adicione vídeos MP4 disponíveis para projeção na aba Vídeos."
                addLabel="Adicionar Vídeos"
                items={videos.map((v) => ({ id: v.id, title: v.title, subtitle: 'Vídeo' }))}
                onTriggerUpload={() => videoInputRef.current?.click()}
                onRemove={(id) => void onRemoveVideo(id)}
              />
            ) : null}

            {activeSection === 'images' ? (
              <AdminMediaListSection
                title="Imagens da Igreja"
                description="Adicione imagens disponíveis na aba Imagens para os pregadores."
                addLabel="Adicionar Imagem"
                items={images.map((img) => ({ id: img.id, title: img.title, subtitle: img.folder }))}
                onTriggerUpload={() => imageInputRef.current?.click()}
                onRemove={(id) => void onRemoveImage(id)}
              />
            ) : null}

            {activeSection === 'presentations' ? (
              <AdminMediaListSection
                title="Apresentações (PDF)"
                description="Adicione arquivos PDF disponíveis na aba Apresentação."
                addLabel="Adicionar PDF"
                items={presentations.map((pdf) => ({
                  id: pdf.id,
                  title: pdf.title,
                  subtitle: 'Documento PDF',
                }))}
                onTriggerUpload={() => pdfInputRef.current?.click()}
                onRemove={(id) => void onRemovePresentation(id)}
              />
            ) : null}
          </Panel>
        </section>
      </main>

      <Modal
        isOpen={editTarget !== null}
        onClose={() => setEditTarget(null)}
        title={`Editar pregador — ${editTarget?.name ?? ''}`}
        maxWidthClassName="max-w-2xl"
      >
        {editTarget ? (
          <form method="POST" onSubmit={(e) => void handleSaveEditedPreacher(e)} className="space-y-4">
            <PreacherFormFields value={editDraft} onChange={setEditDraft} />

            {editError ? (
              <p role="alert" aria-live="polite" className="text-xs text-rose-500">
                {editError}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
              <Button variant="ghost" size="sm" onClick={() => setEditTarget(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="accent" size="sm" disabled={isSavingPreacher}>
                {isSavingPreacher ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <ConfirmDialog
        isOpen={removeTarget !== null}
        title="Confirmar remoção do pregador"
        question={`Deseja realmente remover ${removeTarget?.name ?? ''}?`}
        description="Ao confirmar, este perfil será excluído da igreja e não poderá mais entrar no sistema."
        confirmLabel="Sim, remover"
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (!removeTarget) {
            return;
          }
          const removedId = removeTarget.id;
          const removedName = removeTarget.name;
          setRemoveTarget(null);
          void Promise.resolve(onRemovePreacher(removedId))
            .then(() => {
              setPreacherFeedback(`Pregador ${removedName} removido com sucesso.`);
            })
            .catch((error: unknown) => {
              setPreacherError(
                error instanceof ApiError ? error.message : 'Erro ao remover pregador.',
              );
            });
        }}
      />

      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        multiple
        onChange={(event) => handleFilePick(event, onAddTracks)}
        className="sr-only"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        multiple
        onChange={(event) => handleFilePick(event, onAddVideos)}
        className="sr-only"
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(event) => handleFilePick(event, onAddImages)}
        className="sr-only"
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        onChange={(event) => handleFilePick(event, onAddPresentations)}
        className="sr-only"
      />
    </div>
  );
}

interface AdminMediaListSectionProps {
  title: string;
  description: string;
  addLabel: string;
  items: readonly { id: string; title: string; subtitle: string }[];
  onTriggerUpload: () => void;
  onRemove: (id: string) => void;
}

function AdminMediaListSection({
  title,
  description,
  addLabel,
  items,
  onTriggerUpload,
  onRemove,
}: AdminMediaListSectionProps) {
  return (
    <div className="space-y-4 max-w-3xl xl:max-w-4xl 2xl:max-w-5xl">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-bold text-(--text-primary)">{title}</h2>
          <p className="text-xs text-(--text-muted)">{description}</p>
        </div>

        <Button variant="accent" size="sm" onClick={onTriggerUpload}>
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{addLabel}</span>
        </Button>
      </div>

      <ul className="grid grid-cols-1 2xl:grid-cols-2 gap-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) px-3 py-2 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-(--text-primary) truncate">{item.title}</p>
              <p className="text-[11px] text-(--text-muted) truncate">{item.subtitle}</p>
            </div>

            <IconButton
              variant="danger"
              label={`Remover ${item.title}`}
              onClick={() => onRemove(item.id)}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </IconButton>
          </li>
        ))}
      </ul>
    </div>
  );
}
