import { useEffect, useMemo, useRef, useState } from 'react';
import { BibleBrowser } from '../components/bible/BibleBrowser';
import { ImageBrowser } from '../components/image/ImageBrowser';
import { MainTabs } from '../components/layout/MainTabs';
import { MusicBrowser } from '../components/music/MusicBrowser';
import { PresentationBrowser } from '../components/presentation/PresentationBrowser';
import { QuickBackgroundsSidebar } from '../components/projection/QuickBackgroundsSidebar';
import { PickScheduleModal } from '../components/schedule/PickScheduleModal';
import { ScheduleSidebar } from '../components/schedule/ScheduleSidebar';
import { FontEditorModal } from '../components/settings/FontEditorModal';
import { SettingsModal } from '../components/settings/SettingsModal';
import { VideoBrowser } from '../components/video/VideoBrowser';
import { INITIAL_ACTIVE_VERSE } from '../data/initialMedia';
import type { ColorSchemePreference } from '../hooks/useColorScheme';
import {
  DEFAULT_BIBLE_BACKGROUND,
  DEFAULT_IDLE_BACKGROUND,
  DEFAULT_PROJECTION_FONT_SETTINGS,
  type BibleHistoryEntry,
  type BibleVersionCode,
  type BibleVersionOption,
  type ImageItem,
  type MusicTrackItem,
  type PreacherProfile,
  type PresentationItem,
  type ProjectedContent,
  type ProjectionBackground,
  type ProjectionFontSettings,
  type ScheduleItem,
  type ScheduleItemKind,
  type SchedulePlan,
  type VideoItem,
  type WorkspaceTabId,
} from '../types/presenter';

const INITIAL_SCHEDULE: SchedulePlan = {
  id: 'schedule-initial',
  name: 'Culto de Domingo',
  date: null,
  items: [],
};

interface PendingScheduleDraft {
  kind: ScheduleItemKind;
  targetId: string;
  title: string;
  subtitle?: string;
  bibleVersion?: BibleVersionCode;
  bibleVerseNumber?: number;
}

interface PresenterWorkspaceProps {
  activePreacher: PreacherProfile;
  availableBibleVersions: readonly BibleVersionOption[];
  images: readonly ImageItem[];
  presentations: readonly PresentationItem[];
  videos: readonly VideoItem[];
  tracks: readonly MusicTrackItem[];
  onImagesChange: (updater: (prev: readonly ImageItem[]) => readonly ImageItem[]) => void;
  onPresentationsChange: (
    updater: (prev: readonly PresentationItem[]) => readonly PresentationItem[],
  ) => void;
  onVideosChange: (updater: (prev: readonly VideoItem[]) => readonly VideoItem[]) => void;
  onTracksChange: (updater: (prev: readonly MusicTrackItem[]) => readonly MusicTrackItem[]) => void;
  onUpdatePreacherPhoto: (preacherId: string, photoUrl: string | null) => void;
  onUpdatePreacherPassword: (preacherId: string, newPassword: string) => void;
  onSwitchProfile: () => void;
  colorScheme: ColorSchemePreference;
  systemScheme: 'dark' | 'light';
  onChangeColorScheme: (next: ColorSchemePreference) => void;
}

function createScheduleItemId(kind: ScheduleItemKind, targetId: string): string {
  return `${kind}-${targetId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Tela principal do operador no PC (Church Presenter / Home após login).
 * Recebe as bibliotecas compartilhadas da igreja e gerencia roteiros, reprodução contínua e projeção.
 */
export function PresenterWorkspace({
  activePreacher,
  availableBibleVersions,
  images,
  presentations,
  videos,
  tracks,
  onImagesChange,
  onPresentationsChange,
  onVideosChange,
  onTracksChange,
  onUpdatePreacherPhoto,
  onUpdatePreacherPassword,
  onSwitchProfile,
  colorScheme,
  systemScheme,
  onChangeColorScheme,
}: PresenterWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('biblia');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDisplaySettingsOpen, setIsDisplaySettingsOpen] = useState(false);

  const [fontSettings, setFontSettings] = useState<ProjectionFontSettings>(
    DEFAULT_PROJECTION_FONT_SETTINGS,
  );
  const [defaultBackground, setDefaultBackground] =
    useState<ProjectionBackground>(DEFAULT_IDLE_BACKGROUND);
  const [bibleBackground, setBibleBackground] =
    useState<ProjectionBackground>(DEFAULT_BIBLE_BACKGROUND);

  const [selectedImageId, setSelectedImageId] = useState<string | null>(images[0]?.id ?? null);
  const [selectedImageFolder, setSelectedImageFolder] = useState<string>('Todas as Imagens');
  const [selectedPresentationId, setSelectedPresentationId] = useState<string | null>(
    presentations[0]?.id ?? null,
  );
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(videos[0]?.id ?? null);

  const [schedules, setSchedules] = useState<readonly SchedulePlan[]>([INITIAL_SCHEDULE]);
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(INITIAL_SCHEDULE.id);
  const [activeScheduleItemId, setActiveScheduleItemId] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<PendingScheduleDraft | null>(null);

  const [projectedContent, setProjectedContent] = useState<ProjectedContent | null>(null);
  const [isProjectionCleared, setIsProjectionCleared] = useState(false);
  const [activeVerse, setActiveVerse] = useState<BibleHistoryEntry>(INITIAL_ACTIVE_VERSE);
  const [bibleVersion, setBibleVersion] = useState<BibleVersionCode>(
    availableBibleVersions[0]?.code ?? INITIAL_ACTIVE_VERSE.version,
  );
  const [bibleHistory, setBibleHistory] = useState<readonly BibleHistoryEntry[]>([]);

  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicCurrentTime, setMusicCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const effectiveBibleVersion = availableBibleVersions.some((item) => item.code === bibleVersion)
    ? bibleVersion
    : (availableBibleVersions[0]?.code ?? bibleVersion);

  const activeTrack = useMemo(
    () => tracks.find((track) => track.id === activeTrackId) ?? null,
    [tracks, activeTrackId],
  );

  // Mantém áudio contínuo independente da aba aberta no momento
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    if (!activeTrack?.fileUrl) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      return;
    }

    if (audio.src !== activeTrack.fileUrl) {
      audio.src = activeTrack.fileUrl;
      audio.currentTime = 0;
    }

    if (isMusicPlaying) {
      void audio.play().catch(() => {
        setIsMusicPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [activeTrack, isMusicPlaying]);

  const handleResetDisplaySettings = () => {
    setFontSettings(DEFAULT_PROJECTION_FONT_SETTINGS);
    setDefaultBackground(DEFAULT_IDLE_BACKGROUND);
    setBibleBackground(DEFAULT_BIBLE_BACKGROUND);
  };

  const handleProjectContent = (content: ProjectedContent) => {
    setIsProjectionCleared(false);
    setProjectedContent(content);
  };

  const handleClearProjection = () => {
    setProjectedContent(null);
    setIsProjectionCleared(true);
    setActiveScheduleItemId(null);
  };

  const cleanupDeletedReference = (kind: ScheduleItemKind, targetId: string) => {
    setSchedules((prev) =>
      prev.map((schedule) => ({
        ...schedule,
        items: schedule.items.filter(
          (item) => !(item.kind === kind && item.targetId === targetId),
        ),
      })),
    );
    if (projectedContent?.kind === kind && projectedContent.item.id === targetId) {
      handleClearProjection();
    }
  };

  const handleProjectVerse = (entry: BibleHistoryEntry, recordHistory: boolean) => {
    setActiveVerse(entry);
    if (recordHistory) {
      setBibleHistory((prev) => [entry, ...prev.filter((item) => item.id !== entry.id)]);
    }
    setProjectedContent(null);
    setIsProjectionCleared(false);
  };

  const handleSelectTrack = (track: MusicTrackItem) => {
    setActiveTrackId(track.id);
    setMusicCurrentTime(0);
    setIsMusicPlaying(true);
  };

  const handleStopMusic = () => {
    const audio = audioRef.current;
    if (audio && activeTrack?.fileUrl) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsMusicPlaying(false);
    setMusicCurrentTime(0);
  };

  const handleSeekMusicRelative = (deltaSeconds: number) => {
    if (!activeTrack) {
      return;
    }
    const audio = audioRef.current;
    if (audio && activeTrack.fileUrl) {
      const target = Math.min(
        audio.duration || activeTrack.durationSeconds,
        Math.max(0, audio.currentTime + deltaSeconds),
      );
      audio.currentTime = target;
      setMusicCurrentTime(target);
      return;
    }
    setMusicCurrentTime((prev) =>
      Math.min(activeTrack.durationSeconds, Math.max(0, prev + deltaSeconds)),
    );
  };

  const handleRemoveTrack = (trackId: string) => {
    if (activeTrackId === trackId) {
      handleStopMusic();
      setActiveTrackId(null);
    }
    cleanupDeletedReference('music', trackId);
  };

  const buildScheduleItem = (draft: PendingScheduleDraft): ScheduleItem => ({
    id: createScheduleItemId(draft.kind, draft.targetId),
    kind: draft.kind,
    targetId: draft.targetId,
    title: draft.title,
    subtitle: draft.subtitle,
    bibleVersion: draft.bibleVersion,
    bibleVerseNumber: draft.bibleVerseNumber,
  });

  const handleConfirmScheduleTarget = (scheduleId: string) => {
    if (!pendingDraft) {
      return;
    }
    const newItem = buildScheduleItem(pendingDraft);
    setSchedules((prev) =>
      prev.map((schedule) =>
        schedule.id === scheduleId
          ? { ...schedule, items: [...schedule.items, newItem] }
          : schedule,
      ),
    );
    setActiveScheduleId(scheduleId);
    setPendingDraft(null);
  };

  const handleCreateScheduleAndAdd = (name: string, date: string | null) => {
    if (!pendingDraft) {
      return;
    }
    const newId = `schedule-${Date.now()}`;
    const newItem = buildScheduleItem(pendingDraft);
    setSchedules((prev) => [...prev, { id: newId, name, date, items: [newItem] }]);
    setActiveScheduleId(newId);
    setActiveScheduleItemId(null);
    setPendingDraft(null);
  };

  const handleCreateSchedule = (name: string, date: string | null) => {
    const newId = `schedule-${Date.now()}`;
    setSchedules((prev) => [...prev, { id: newId, name, date, items: [] }]);
    setActiveScheduleId(newId);
    setActiveScheduleItemId(null);
  };

  const handleUpdateSchedule = (scheduleId: string, name: string, date: string | null) => {
    setSchedules((prev) =>
      prev.map((schedule) =>
        schedule.id === scheduleId ? { ...schedule, name, date } : schedule,
      ),
    );
  };

  const handleDeleteSchedule = (scheduleId: string) => {
    setSchedules((prev) => {
      const remaining = prev.filter((schedule) => schedule.id !== scheduleId);
      if (activeScheduleId === scheduleId) {
        setActiveScheduleId(remaining[0]?.id ?? null);
        setActiveScheduleItemId(null);
      }
      return remaining;
    });
  };

  const handleSelectScheduleItem = (scheduleItem: ScheduleItem) => {
    setActiveScheduleItemId(scheduleItem.id);

    switch (scheduleItem.kind) {
      case 'image': {
        const target = images.find((img) => img.id === scheduleItem.targetId);
        if (target) {
          setSelectedImageFolder('Todas as Imagens');
          setSelectedImageId(target.id);
          setActiveTab('imagens');
          handleProjectContent({ kind: 'image', item: target });
        }
        break;
      }
      case 'presentation': {
        const target = presentations.find((pdf) => pdf.id === scheduleItem.targetId);
        if (target) {
          setSelectedPresentationId(target.id);
          setActiveTab('apresentacao');
          handleProjectContent({ kind: 'presentation', item: target });
        }
        break;
      }
      case 'video': {
        const target = videos.find((video) => video.id === scheduleItem.targetId);
        if (target) {
          setSelectedVideoId(target.id);
          setActiveTab('videos');
          handleProjectContent({ kind: 'video', item: target });
        }
        break;
      }
      case 'music': {
        const target = tracks.find((track) => track.id === scheduleItem.targetId);
        if (target) {
          setActiveTab('musicas');
          handleSelectTrack(target);
        }
        break;
      }
      case 'bible': {
        const restoredVersion = scheduleItem.bibleVersion ?? effectiveBibleVersion;
        const verseNum = scheduleItem.bibleVerseNumber ?? 1;
        const cleanReference = scheduleItem.title.replace(/\s*\([^)]+\)$/, '');
        setBibleVersion(restoredVersion);
        setActiveTab('biblia');
        handleProjectVerse(
          {
            id: scheduleItem.targetId,
            reference: cleanReference,
            version: restoredVersion,
            verseNumber: verseNum,
            text: scheduleItem.subtitle ?? '',
          },
          true,
        );
        break;
      }
    }
  };

  const handleMoveScheduleItem = (itemId: string, direction: -1 | 1) => {
    setSchedules((prev) =>
      prev.map((schedule) => {
        if (schedule.id !== activeScheduleId) {
          return schedule;
        }
        const index = schedule.items.findIndex((item) => item.id === itemId);
        const nextIndex = index + direction;
        if (index === -1 || nextIndex < 0 || nextIndex >= schedule.items.length) {
          return schedule;
        }
        const copy = [...schedule.items];
        const [moved] = copy.splice(index, 1);
        copy.splice(nextIndex, 0, moved);
        return { ...schedule, items: copy };
      }),
    );
  };

  const handleRemoveScheduleItem = (itemId: string) => {
    if (activeScheduleItemId === itemId) {
      setActiveScheduleItemId(null);
    }
    setSchedules((prev) =>
      prev.map((schedule) =>
        schedule.id === activeScheduleId
          ? { ...schedule, items: schedule.items.filter((item) => item.id !== itemId) }
          : schedule,
      ),
    );
  };

  return (
    <div className="h-screen w-full bg-(--bg-app) text-(--text-primary) flex flex-col overflow-hidden">
      <audio
        ref={audioRef}
        onTimeUpdate={(event) => setMusicCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const duration = event.currentTarget.duration;
          if (!Number.isFinite(duration) || !activeTrackId) {
            return;
          }
          onTracksChange((prev) =>
            prev.map((item) =>
              item.id === activeTrackId ? { ...item, durationSeconds: Math.round(duration) } : item,
            ),
          );
        }}
        onEnded={() => setIsMusicPlaying(false)}
      />

      <main className="flex-1 min-h-0 p-2 xl:p-2.5 flex gap-2 xl:gap-2.5 overflow-hidden">
        <ScheduleSidebar
          schedules={schedules}
          activeScheduleId={activeScheduleId}
          activeItemId={activeScheduleItemId}
          onSelectSchedule={(id) => {
            setActiveScheduleId(id);
            setActiveScheduleItemId(null);
          }}
          onCreateSchedule={handleCreateSchedule}
          onUpdateSchedule={handleUpdateSchedule}
          onDeleteSchedule={handleDeleteSchedule}
          onSelectItem={handleSelectScheduleItem}
          onMoveItem={handleMoveScheduleItem}
          onRemoveItem={handleRemoveScheduleItem}
        />

        <section
          aria-label="Área de trabalho central"
          className="flex-1 min-w-0 min-h-0 flex flex-col"
        >
          <MainTabs
            activeTab={activeTab}
            activePreacher={activePreacher}
            onSwitchProfile={onSwitchProfile}
            onSelectTab={setActiveTab}
            onOpenDisplaySettings={() => setIsDisplaySettingsOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />

          {activeTab === 'biblia' && (
            <BibleBrowser
              selectedVerseNumber={activeVerse.verseNumber}
              selectedVersion={effectiveBibleVersion}
              availableVersions={availableBibleVersions}
              history={bibleHistory}
              onChangeVersion={setBibleVersion}
              onProjectVerse={handleProjectVerse}
              onAddToSchedule={(entry) =>
                setPendingDraft({
                  kind: 'bible',
                  targetId: entry.id,
                  title: `${entry.reference} (${entry.version})`,
                  subtitle: entry.text,
                  bibleVersion: entry.version,
                  bibleVerseNumber: entry.verseNumber,
                })
              }
              onRemoveHistoryItem={(entryId) =>
                setBibleHistory((prev) => prev.filter((item) => item.id !== entryId))
              }
            />
          )}
          {activeTab === 'musicas' && (
            <MusicBrowser
              tracks={tracks}
              activeTrackId={activeTrackId}
              isPlaying={isMusicPlaying}
              currentTimeSeconds={musicCurrentTime}
              onTracksChange={onTracksChange}
              onSelectTrack={handleSelectTrack}
              onTogglePlay={() => setIsMusicPlaying((prev) => !prev)}
              onStop={handleStopMusic}
              onSeekRelative={handleSeekMusicRelative}
              onAddToSchedule={(track) =>
                setPendingDraft({
                  kind: 'music',
                  targetId: track.id,
                  title: track.title,
                  subtitle: track.artist,
                })
              }
              onTrackRemoved={handleRemoveTrack}
            />
          )}
          {activeTab === 'imagens' && (
            <ImageBrowser
              images={images}
              selectedImageId={selectedImageId}
              selectedFolder={selectedImageFolder}
              onSelectImageId={setSelectedImageId}
              onSelectFolder={setSelectedImageFolder}
              onImagesChange={onImagesChange}
              onProjectImage={(item) => handleProjectContent({ kind: 'image', item })}
              onAddToSchedule={(item) =>
                setPendingDraft({
                  kind: 'image',
                  targetId: item.id,
                  title: item.title,
                  subtitle: item.folder,
                })
              }
              onImageRemoved={(imageId) => cleanupDeletedReference('image', imageId)}
            />
          )}
          {activeTab === 'apresentacao' && (
            <PresentationBrowser
              presentations={presentations}
              selectedPresentationId={selectedPresentationId}
              onSelectPresentationId={setSelectedPresentationId}
              onPresentationsChange={onPresentationsChange}
              onProjectPresentation={(item) =>
                handleProjectContent({ kind: 'presentation', item })
              }
              onAddToSchedule={(item) =>
                setPendingDraft({
                  kind: 'presentation',
                  targetId: item.id,
                  title: item.title,
                  subtitle: 'PDF',
                })
              }
              onPresentationRemoved={(presentationId) =>
                cleanupDeletedReference('presentation', presentationId)
              }
            />
          )}
          {activeTab === 'videos' && (
            <VideoBrowser
              videos={videos}
              selectedVideoId={selectedVideoId}
              onSelectVideoId={setSelectedVideoId}
              onVideosChange={onVideosChange}
              onProjectVideo={(item) => handleProjectContent({ kind: 'video', item })}
              onAddToSchedule={(item) =>
                setPendingDraft({
                  kind: 'video',
                  targetId: item.id,
                  title: item.title,
                  subtitle: 'Vídeo',
                })
              }
              onVideoRemoved={(videoId) => cleanupDeletedReference('video', videoId)}
            />
          )}
        </section>

        <QuickBackgroundsSidebar
          fontSettings={fontSettings}
          defaultBackground={defaultBackground}
          bibleBackground={bibleBackground}
          activeVerseText={activeVerse.text}
          activeVerseReference={`${activeVerse.reference} (${activeVerse.version})`}
          projectedContent={projectedContent}
          isProjectionCleared={isProjectionCleared}
          onClearProjection={handleClearProjection}
        />
      </main>

      <PickScheduleModal
        isOpen={pendingDraft !== null}
        itemLabel={pendingDraft?.title ?? ''}
        schedules={schedules}
        onClose={() => setPendingDraft(null)}
        onConfirmSchedule={handleConfirmScheduleTarget}
        onCreateAndAdd={handleCreateScheduleAndAdd}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        activePreacher={activePreacher}
        onUpdatePreacherPhoto={onUpdatePreacherPhoto}
        onUpdatePreacherPassword={onUpdatePreacherPassword}
        colorScheme={colorScheme}
        systemScheme={systemScheme}
        onChangeColorScheme={onChangeColorScheme}
      />

      <FontEditorModal
        isOpen={isDisplaySettingsOpen}
        onClose={() => setIsDisplaySettingsOpen(false)}
        fontSettings={fontSettings}
        defaultBackground={defaultBackground}
        bibleBackground={bibleBackground}
        onChangeFont={setFontSettings}
        onChangeDefaultBackground={setDefaultBackground}
        onChangeBibleBackground={setBibleBackground}
        onResetAll={handleResetDisplaySettings}
      />
    </div>
  );
}

// Re-exporta PreacherProfile apenas se outro consumidor precisar sem quebrar imports existentes
export type { PreacherProfile };
