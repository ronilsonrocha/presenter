import { KeyRound } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  confirmPasswordToken,
  createAdminPreacher,
  deleteAdminPreacher,
  fetchAdminPreachers,
  fetchChurchSessionProfiles,
  loginChurch,
  updateAdminPreacher,
  updateChurchDetail,
  uploadChurchBackground,
  uploadPreacherSelfPhoto,
} from './api/accounts';
import {
  deleteBibleVersion,
  fetchInstalledBibleVersions,
  importCustomBibleVersion,
  installCatalogBibleVersion,
  toggleBibleVersion,
} from './api/biblia';
import {
  ApiError,
  clearAuthTokens,
  clearChurchSession,
  getChurchToken,
  getSavedChurchEmail,
} from './api/client';
import {
  deleteImage,
  deleteMusicTrack,
  deletePresentation,
  deleteVideo,
  fetchImages,
  fetchMusicTracks,
  fetchPresentations,
  fetchVideos,
  uploadImage,
  uploadMusicTrack,
  uploadPresentation,
  uploadVideo,
} from './api/midias';
import { Button } from './components/ui/Button';
import { Modal } from './components/ui/Modal';
import { PasswordField } from './components/ui/PasswordField';
import { StatusBanner } from './components/ui/StatusBanner';
import { useColorScheme } from './hooks/useColorScheme';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { ChurchLoginPage } from './pages/ChurchLoginPage';
import { PresenterWorkspace } from './pages/PresenterWorkspace';
import { ProfileSelectionPage } from './pages/ProfileSelectionPage';
import type {
  AppScreen,
  BibleVersionCode,
  BibleVersionOption,
  ChurchProfile,
  ImageItem,
  MusicTrackItem,
  PreacherProfile,
  PresentationItem,
  VideoItem,
} from './types/presenter';

const EMPTY_CHURCH: ChurchProfile = {
  name: '',
  email: '',
  street: '',
  number: '',
  referencePoint: '',
  city: '',
  phone: '',
  pastorLead: '',
  planLabel: 'Plano Igreja Pro',
  backgroundImageUrl: null,
};

function readPasswordResetQueryParams(): { uid: string; token: string } | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const uid = params.get('uid')?.trim() ?? '';
    const token = params.get('token')?.trim() ?? '';
    if (uid && token) {
      return { uid, token };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Componente raiz da aplicação.
 * Coordena autenticação multi-tenant, hidratação das bibliotecas via API Django
 * e navegação entre Login da Igreja -> Perfis (+ Admin) -> Workspace de Projeção.
 */
export function App() {
  const [hasStoredToken] = useState(() => Boolean(getChurchToken()));
  const [screen, setScreen] = useState<AppScreen>(() =>
    hasStoredToken ? 'profiles' : 'church-login',
  );
  const [church, setChurch] = useState<ChurchProfile>(() => ({
    ...EMPTY_CHURCH,
    email: getSavedChurchEmail() ?? '',
  }));
  const [preachers, setPreachers] = useState<readonly PreacherProfile[]>([]);
  const [activePreacherId, setActivePreacherId] = useState<string>('');
  const [bibleVersions, setBibleVersions] = useState<readonly BibleVersionOption[]>([]);
  const [enabledBibleVersions, setEnabledBibleVersions] = useState<readonly BibleVersionCode[]>([]);

  const [images, setImages] = useState<readonly ImageItem[]>([]);
  const [presentations, setPresentations] = useState<readonly PresentationItem[]>([]);
  const [videos, setVideos] = useState<readonly VideoItem[]>([]);
  const [tracks, setTracks] = useState<readonly MusicTrackItem[]>([]);

  // Suporte direto a links `?uid=...&token=...` (1º acesso e redefinição de senha via e-mail)
  const [tokenParams, setTokenParams] = useState(readPasswordResetQueryParams);
  const [tokenNewPassword, setTokenNewPassword] = useState('');
  const [tokenConfirmPassword, setTokenConfirmPassword] = useState('');
  const [tokenError, setTokenError] = useState('');
  const [tokenSuccess, setTokenSuccess] = useState('');
  const [isConfirmingToken, setIsConfirmingToken] = useState(false);

  const { preference, systemScheme, setPreference } = useColorScheme(screen === 'church-login');

  const refreshChurchProfiles = useCallback(async () => {
    const session = await fetchChurchSessionProfiles();
    setChurch(session.church);
    setPreachers(session.profiles);
  }, []);

  useEffect(() => {
    if (!getChurchToken()) {
      return;
    }
    let active = true;
    void fetchChurchSessionProfiles()
      .then((session) => {
        if (!active) {
          return;
        }
        setChurch(session.church);
        setPreachers(session.profiles);
      })
      .catch(() => {
        if (active) {
          clearChurchSession();
          setScreen('church-login');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const loadChurchLibraries = useCallback(async (includeAdminDetails: boolean) => {
    const [versionsRes, imagesRes, pdfsRes, videosRes, tracksRes, adminPreachersRes] =
      await Promise.allSettled([
        fetchInstalledBibleVersions(!includeAdminDetails),
        fetchImages(),
        fetchPresentations(),
        fetchVideos(),
        fetchMusicTracks(),
        includeAdminDetails ? fetchAdminPreachers() : Promise.resolve(null),
      ]);

    if (versionsRes.status === 'fulfilled') {
      setBibleVersions(versionsRes.value);
      setEnabledBibleVersions(
        versionsRes.value.filter((v) => v.isEnabled !== false).map((v) => v.code),
      );
    }
    if (imagesRes.status === 'fulfilled') {
      setImages(imagesRes.value);
    }
    if (pdfsRes.status === 'fulfilled') {
      setPresentations(pdfsRes.value);
    }
    if (videosRes.status === 'fulfilled') {
      setVideos(videosRes.value);
    }
    if (tracksRes.status === 'fulfilled') {
      setTracks(tracksRes.value);
    }
    if (adminPreachersRes.status === 'fulfilled' && adminPreachersRes.value) {
      setPreachers(adminPreachersRes.value);
    }
  }, []);

  const activePreacher =
    preachers.find((item) => item.id === activePreacherId) ??
    preachers[0] ?? {
      id: '0',
      firstName: 'Operador',
      lastName: '',
      name: 'Operador',
      email: '',
      roleLabel: 'Pregador',
      gender: 'Masculino' as const,
      age: null,
      phone: '',
      address: {
        street: '',
        number: '',
        neighborhood: '',
        postalCode: '',
        city: '',
        state: '',
        country: 'Brasil',
        referencePoint: '',
      },
      avatarColor: '#2563eb',
      photoUrl: null,
      hasPassword: true,
      password: null,
    };

  const handleChurchLogin = async (
    email: string,
    password: string,
    stayConnected: boolean,
  ) => {
    const session = await loginChurch(email, password, stayConnected);
    setChurch(session.church);
    setPreachers(session.profiles);
    setScreen('profiles');
  };

  const handleLogoutChurch = () => {
    clearChurchSession();
    setPreachers([]);
    setScreen('church-login');
  };

  const handleEnterAdmin = async () => {
    await loadChurchLibraries(true);
    setScreen('admin');
  };

  const handleSelectPreacher = async (preacher: PreacherProfile) => {
    setActivePreacherId(preacher.id);
    await loadChurchLibraries(false);
    setScreen('workspace');
  };

  const handleBackToProfiles = async () => {
    clearAuthTokens();
    try {
      await refreshChurchProfiles();
    } catch {
      // Ignora erro ao atualizar grade se sessão já expirada
    }
    setScreen('profiles');
  };

  const handleConfirmTokenSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!tokenParams) {
      return;
    }
    if (tokenNewPassword !== tokenConfirmPassword) {
      setTokenError('A confirmação da nova senha não confere.');
      return;
    }

    setTokenError('');
    setIsConfirmingToken(true);
    try {
      const msg = await confirmPasswordToken(
        tokenParams.uid,
        tokenParams.token,
        tokenNewPassword,
        tokenConfirmPassword,
      );
      setTokenSuccess(msg);
      setTokenNewPassword('');
      setTokenConfirmPassword('');
      window.history.replaceState({}, '', window.location.pathname);
      if (getChurchToken()) {
        void refreshChurchProfiles().catch(() => {});
      }
    } catch (error) {
      setTokenError(
        error instanceof ApiError ? error.message : 'Link inválido ou expirado. Solicite um novo.',
      );
    } finally {
      setIsConfirmingToken(false);
    }
  };

  const handleSaveChurch = async (next: ChurchProfile) => {
    const saved = await updateChurchDetail(next);
    setChurch(saved);
  };

  const handleUploadChurchBackground = async (file: File | null) => {
    const saved = await uploadChurchBackground(file);
    setChurch(saved);
  };

  const handleAddPreacher = async (draft: Omit<PreacherProfile, 'id'>) => {
    const created = await createAdminPreacher(draft);
    setPreachers((prev) => [...prev, created]);
  };

  const handleUpdatePreacher = async (updated: PreacherProfile) => {
    const saved = await updateAdminPreacher(updated);
    setPreachers((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
  };

  const handleRemovePreacher = async (id: string) => {
    await deleteAdminPreacher(id);
    setPreachers((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdatePreacherPhotoLocal = (preacherId: string, photoUrl: string | null) => {
    setPreachers((prev) =>
      prev.map((item) => (item.id === preacherId ? { ...item, photoUrl } : item)),
    );
  };

  const handleUploadPreacherSelfPhoto = async (file: File | null) => {
    const nextUrl = await uploadPreacherSelfPhoto(file);
    handleUpdatePreacherPhotoLocal(activePreacher.id, nextUrl);
  };

  const handleToggleBibleVersion = async (code: BibleVersionCode) => {
    const target = bibleVersions.find((item) => item.code === code);
    if (!target || target.id === undefined) {
      return;
    }
    const currentlyEnabled = enabledBibleVersions.includes(code);
    if (currentlyEnabled && enabledBibleVersions.length <= 1) {
      return;
    }

    const updated = await toggleBibleVersion(target.id, !currentlyEnabled);
    setBibleVersions((prev) => prev.map((item) => (item.code === code ? updated : item)));
    setEnabledBibleVersions((prev) =>
      updated.isEnabled
        ? prev.includes(code)
          ? prev
          : [...prev, code]
        : prev.filter((item) => item !== code),
    );
  };

  const handleAddBibleVersion = async (version: BibleVersionOption & { file?: File | null }) => {
    const created = await importCustomBibleVersion({
      code: version.code,
      name: version.name,
      file: version.file ?? null,
    });
    setBibleVersions((prev) => [...prev, created]);
    setEnabledBibleVersions((prev) => (prev.includes(created.code) ? prev : [...prev, created.code]));
  };

  const handleInstallCatalogVersion = async (version: BibleVersionOption) => {
    if (version.id === undefined) {
      return;
    }
    const installed = await installCatalogBibleVersion(version.id);
    setBibleVersions((prev) => [...prev, installed]);
    setEnabledBibleVersions((prev) =>
      prev.includes(installed.code) ? prev : [...prev, installed.code],
    );
  };

  const handleRemoveBibleVersion = async (code: BibleVersionCode) => {
    if (bibleVersions.length <= 1) {
      return;
    }
    const target = bibleVersions.find((item) => item.code === code);
    if (!target || target.id === undefined) {
      return;
    }
    await deleteBibleVersion(target.id);
    const remaining = bibleVersions.filter((item) => item.code !== code);
    setBibleVersions(remaining);
    setEnabledBibleVersions((prev) => {
      const nextEnabled = prev.filter((item) => item !== code);
      return nextEnabled.length > 0 ? nextEnabled : remaining[0] ? [remaining[0].code] : prev;
    });
  };

  const handleUploadTracks = async (files: FileList) => {
    const uploaded = await Promise.all(Array.from(files).map((file) => uploadMusicTrack(file)));
    setTracks((prev) => [...uploaded, ...prev]);
  };

  const handleRemoveTrack = async (id: string) => {
    await deleteMusicTrack(id);
    setTracks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUploadVideos = async (files: FileList) => {
    const uploaded = await Promise.all(Array.from(files).map((file) => uploadVideo(file)));
    setVideos((prev) => [...uploaded, ...prev]);
  };

  const handleRemoveVideo = async (id: string) => {
    await deleteVideo(id);
    setVideos((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUploadImages = async (files: FileList, folderName = 'Geral') => {
    const uploaded = await Promise.all(
      Array.from(files).map((file) => uploadImage(file, folderName)),
    );
    setImages((prev) => [...uploaded, ...prev]);
  };

  const handleRemoveImage = async (id: string) => {
    await deleteImage(id);
    setImages((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUploadPresentations = async (files: FileList) => {
    const uploaded = await Promise.all(Array.from(files).map((file) => uploadPresentation(file)));
    setPresentations((prev) => [...uploaded, ...prev]);
  };

  const handleRemovePresentation = async (id: string) => {
    await deletePresentation(id);
    setPresentations((prev) => prev.filter((item) => item.id !== id));
  };

  const availableBibleVersions = bibleVersions.filter((version) =>
    enabledBibleVersions.includes(version.code),
  );

  return (
    <>
      {screen === 'church-login' ? (
        <ChurchLoginPage defaultEmail={church.email} onLoginSuccess={handleChurchLogin} />
      ) : screen === 'profiles' ? (
        <ProfileSelectionPage
          church={church}
          preachers={preachers}
          colorScheme={preference}
          systemScheme={systemScheme}
          onChangeColorScheme={setPreference}
          onEnterAdmin={handleEnterAdmin}
          onSelectPreacher={handleSelectPreacher}
          onLogoutChurch={handleLogoutChurch}
        />
      ) : screen === 'admin' ? (
        <AdminPanelPage
          church={church}
          preachers={preachers}
          bibleVersions={bibleVersions}
          enabledBibleVersions={enabledBibleVersions}
          tracks={tracks}
          videos={videos}
          images={images}
          presentations={presentations}
          onUpdateChurch={setChurch}
          onSaveChurch={handleSaveChurch}
          onUploadChurchBackground={handleUploadChurchBackground}
          onAddPreacher={handleAddPreacher}
          onUpdatePreacher={handleUpdatePreacher}
          onRemovePreacher={handleRemovePreacher}
          onToggleBibleVersion={handleToggleBibleVersion}
          onAddBibleVersion={handleAddBibleVersion}
          onInstallCatalogVersion={handleInstallCatalogVersion}
          onRemoveBibleVersion={handleRemoveBibleVersion}
          onAddTracks={handleUploadTracks}
          onRemoveTrack={handleRemoveTrack}
          onAddVideos={handleUploadVideos}
          onRemoveVideo={handleRemoveVideo}
          onAddImages={handleUploadImages}
          onRemoveImage={handleRemoveImage}
          onAddPresentations={handleUploadPresentations}
          onRemovePresentation={handleRemovePresentation}
          onBackToProfiles={handleBackToProfiles}
        />
      ) : (
        <PresenterWorkspace
          activePreacher={activePreacher}
          availableBibleVersions={availableBibleVersions}
          images={images}
          presentations={presentations}
          videos={videos}
          tracks={tracks}
          onImagesChange={setImages}
          onPresentationsChange={setPresentations}
          onVideosChange={setVideos}
          onTracksChange={setTracks}
          onUploadImages={handleUploadImages}
          onUploadPresentations={handleUploadPresentations}
          onUploadVideos={handleUploadVideos}
          onUploadTracks={handleUploadTracks}
          onDeleteImage={handleRemoveImage}
          onDeletePresentation={handleRemovePresentation}
          onDeleteVideo={handleRemoveVideo}
          onDeleteTrack={handleRemoveTrack}
          onUpdatePreacherPhoto={handleUpdatePreacherPhotoLocal}
          onUploadPreacherPhotoFile={handleUploadPreacherSelfPhoto}
          onSwitchProfile={() => void handleBackToProfiles()}
          colorScheme={preference}
          systemScheme={systemScheme}
          onChangeColorScheme={setPreference}
        />
      )}

      {/* Modal acionado automaticamente ao abrir links de 1º acesso / redefinição por e-mail */}
      <Modal
        isOpen={tokenParams !== null}
        onClose={() => {
          setTokenParams(null);
          window.history.replaceState({}, '', window.location.pathname);
        }}
        title="Definir senha de acesso"
        maxWidthClassName="max-w-sm"
      >
        {tokenSuccess ? (
          <div className="space-y-4">
            <StatusBanner message={tokenSuccess} />
            <div className="flex justify-end">
              <Button variant="accent" size="sm" onClick={() => setTokenParams(null)}>
                Entendi
              </Button>
            </div>
          </div>
        ) : (
          <form method="POST" onSubmit={(e) => void handleConfirmTokenSubmit(e)} className="space-y-4">
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              Crie sua nova senha pessoal para acessar seu perfil no Church Presenter.
            </p>

            <PasswordField
              label="Nova senha"
              name="token_new_password"
              value={tokenNewPassword}
              onChange={setTokenNewPassword}
              autoComplete="new-password"
              placeholder="Mínimo de 8 caracteres"
              autoFocus
            />

            <PasswordField
              label="Confirmar nova senha"
              name="token_confirm_password"
              value={tokenConfirmPassword}
              onChange={setTokenConfirmPassword}
              autoComplete="new-password"
              placeholder="Repita a nova senha"
              errorMessage={tokenError}
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
              <Button variant="ghost" size="sm" onClick={() => setTokenParams(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="accent" size="sm" disabled={isConfirmingToken}>
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isConfirmingToken ? 'Salvando...' : 'Confirmar senha'}</span>
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}

export default App;
