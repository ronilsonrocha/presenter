import { useState } from 'react';
import {
  ALL_BIBLE_VERSIONS,
  INITIAL_CHURCH,
  INITIAL_ENABLED_BIBLE_VERSIONS,
  INITIAL_IMAGES,
  INITIAL_PREACHERS,
  INITIAL_PRESENTATIONS,
  INITIAL_TRACKS,
  INITIAL_VIDEOS,
} from './data/initialMedia';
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

const CHURCH_SESSION_STORAGE_KEY = 'church_presenter_saved_session';

function readSavedChurchSession(): { email: string } | null {
  try {
    const raw = window.localStorage.getItem(CHURCH_SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'email' in parsed &&
      typeof parsed.email === 'string' &&
      parsed.email.trim() !== ''
    ) {
      return { email: parsed.email };
    }
    return null;
  } catch {
    return null;
  }
}

function stripExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '');
}

/**
 * Componente raiz da aplicação.
 * Gerencia a navegação entre Login da Igreja -> Perfis (+ Admin) -> Home de Projeção,
 * mantendo o acervo da igreja sincronizado entre o Painel Admin e a tela de operação.
 */
export function App() {
  const [savedSession] = useState(readSavedChurchSession);
  const [screen, setScreen] = useState<AppScreen>(() =>
    savedSession ? 'profiles' : 'church-login',
  );
  const [church, setChurch] = useState<ChurchProfile>(() =>
    savedSession ? { ...INITIAL_CHURCH, email: savedSession.email } : INITIAL_CHURCH,
  );
  const [adminPassword, setAdminPassword] = useState<string | null>(null);
  const [preachers, setPreachers] = useState<readonly PreacherProfile[]>(INITIAL_PREACHERS);
  const [activePreacherId, setActivePreacherId] = useState<string>(INITIAL_PREACHERS[0].id);
  const [bibleVersions, setBibleVersions] =
    useState<readonly BibleVersionOption[]>(ALL_BIBLE_VERSIONS);
  const [enabledBibleVersions, setEnabledBibleVersions] = useState<readonly BibleVersionCode[]>(
    INITIAL_ENABLED_BIBLE_VERSIONS,
  );

  const [images, setImages] = useState<readonly ImageItem[]>(INITIAL_IMAGES);
  const [presentations, setPresentations] =
    useState<readonly PresentationItem[]>(INITIAL_PRESENTATIONS);
  const [videos, setVideos] = useState<readonly VideoItem[]>(INITIAL_VIDEOS);
  const [tracks, setTracks] = useState<readonly MusicTrackItem[]>(INITIAL_TRACKS);

  const { preference, systemScheme, setPreference } = useColorScheme();

  const activePreacher =
    preachers.find((item) => item.id === activePreacherId) ?? preachers[0] ?? INITIAL_PREACHERS[0];

  const handleChurchLogin = (email: string, stayConnected: boolean) => {
    setChurch((prev) => ({ ...prev, email }));
    try {
      if (stayConnected) {
        window.localStorage.setItem(CHURCH_SESSION_STORAGE_KEY, JSON.stringify({ email }));
      } else {
        window.localStorage.removeItem(CHURCH_SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignora indisponibilidade de localStorage
    }
    setScreen('profiles');
  };

  const handleLogoutChurch = () => {
    try {
      window.localStorage.removeItem(CHURCH_SESSION_STORAGE_KEY);
    } catch {
      // Ignora indisponibilidade de localStorage
    }
    setScreen('church-login');
  };

  const handleUpdatePreacherPassword = (preacherId: string, newPassword: string) => {
    setPreachers((prev) =>
      prev.map((item) =>
        item.id === preacherId ? { ...item, hasPassword: true, password: newPassword } : item,
      ),
    );
  };

  const handleUpdatePreacherPhoto = (preacherId: string, photoUrl: string | null) => {
    setPreachers((prev) =>
      prev.map((item) => (item.id === preacherId ? { ...item, photoUrl } : item)),
    );
  };

  const handleUpdatePreacher = (updated: PreacherProfile) => {
    setPreachers((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
  };

  const handleToggleBibleVersion = (code: BibleVersionCode) => {
    setEnabledBibleVersions((prev) => {
      if (prev.includes(code)) {
        return prev.length > 1 ? prev.filter((item) => item !== code) : prev;
      }
      return [...prev, code];
    });
  };

  const handleAddBibleVersion = (version: BibleVersionOption) => {
    setBibleVersions((prev) => {
      if (prev.some((item) => item.code.toUpperCase() === version.code.toUpperCase())) {
        return prev;
      }
      return [...prev, version];
    });
    setEnabledBibleVersions((prev) => (prev.includes(version.code) ? prev : [...prev, version.code]));
  };

  const handleRemoveBibleVersion = (code: BibleVersionCode) => {
    if (bibleVersions.length <= 1) {
      return;
    }
    const remaining = bibleVersions.filter((item) => item.code !== code);
    setBibleVersions(remaining);
    setEnabledBibleVersions((prev) => {
      const nextEnabled = prev.filter((item) => item !== code);
      if (nextEnabled.length > 0) {
        return nextEnabled;
      }
      return remaining[0] ? [remaining[0].code] : prev;
    });
  };

  const availableBibleVersions = bibleVersions.filter((version) =>
    enabledBibleVersions.includes(version.code),
  );

  if (screen === 'church-login') {
    return (
      <ChurchLoginPage defaultEmail={church.email} onLoginSuccess={handleChurchLogin} />
    );
  }

  if (screen === 'profiles') {
    return (
      <ProfileSelectionPage
        church={church}
        preachers={preachers}
        adminPassword={adminPassword}
        onEnterAdmin={() => setScreen('admin')}
        onSelectPreacher={(preacher) => {
          setActivePreacherId(preacher.id);
          setScreen('workspace');
        }}
        onUpdateAdminPassword={setAdminPassword}
        onUpdatePreacherPassword={handleUpdatePreacherPassword}
        onLogoutChurch={handleLogoutChurch}
      />
    );
  }

  if (screen === 'admin') {
    return (
      <AdminPanelPage
        church={church}
        adminPassword={adminPassword}
        preachers={preachers}
        bibleVersions={bibleVersions}
        enabledBibleVersions={enabledBibleVersions}
        tracks={tracks}
        videos={videos}
        images={images}
        presentations={presentations}
        onUpdateChurch={setChurch}
        onUpdateAdminPassword={setAdminPassword}
        onAddPreacher={(preacher) => setPreachers((prev) => [...prev, preacher])}
        onUpdatePreacher={handleUpdatePreacher}
        onRemovePreacher={(id) =>
          setPreachers((prev) => prev.filter((item) => item.id !== id))
        }
        onToggleBibleVersion={handleToggleBibleVersion}
        onAddBibleVersion={handleAddBibleVersion}
        onRemoveBibleVersion={handleRemoveBibleVersion}
        onAddTracks={(files) => {
          const added: MusicTrackItem[] = Array.from(files).map((file, index) => ({
            id: `${Date.now()}-${index}-${file.name}`,
            title: stripExtension(file.name),
            artist: 'Arquivo local',
            durationSeconds: 0,
            fileUrl: URL.createObjectURL(file),
          }));
          setTracks((prev) => [...added, ...prev]);
        }}
        onRemoveTrack={(id) => setTracks((prev) => prev.filter((item) => item.id !== id))}
        onAddVideos={(files) => {
          const added: VideoItem[] = Array.from(files).map((file, index) => ({
            id: `${Date.now()}-${index}-${file.name}`,
            title: file.name,
            durationSeconds: 0,
            fileUrl: URL.createObjectURL(file),
          }));
          setVideos((prev) => [...added, ...prev]);
        }}
        onRemoveVideo={(id) => setVideos((prev) => prev.filter((item) => item.id !== id))}
        onAddImages={(files) => {
          const added: ImageItem[] = Array.from(files).map((file, index) => ({
            id: `${Date.now()}-${index}-${file.name}`,
            title: file.name,
            folder: 'Igreja',
            fileUrl: URL.createObjectURL(file),
          }));
          setImages((prev) => [...added, ...prev]);
        }}
        onRemoveImage={(id) => setImages((prev) => prev.filter((item) => item.id !== id))}
        onAddPresentations={(files) => {
          const added: PresentationItem[] = Array.from(files).map((file, index) => ({
            id: `${Date.now()}-${index}-${file.name}`,
            title: file.name,
            fileUrl: URL.createObjectURL(file),
          }));
          setPresentations((prev) => [...added, ...prev]);
        }}
        onRemovePresentation={(id) =>
          setPresentations((prev) => prev.filter((item) => item.id !== id))
        }
        onBackToProfiles={() => setScreen('profiles')}
      />
    );
  }

  return (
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
      onUpdatePreacherPhoto={handleUpdatePreacherPhoto}
      onUpdatePreacherPassword={handleUpdatePreacherPassword}
      onSwitchProfile={() => setScreen('profiles')}
      colorScheme={preference}
      systemScheme={systemScheme}
      onChangeColorScheme={setPreference}
    />
  );
}

export default App;
