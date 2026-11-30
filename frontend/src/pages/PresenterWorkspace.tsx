import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createBibleHistoryEntry,
  deleteBibleHistoryEntry,
  fetchBibleHistory,
} from '../api/biblia';
import {
  addScheduleItem,
  clearProjectionBackgroundImage,
  clearProjectionState,
  connectProjectionSocket,
  createSchedule,
  deleteSchedule,
  deleteScheduleItem,
  fetchProjectionSettings,
  fetchSchedules,
  mapProjectionSettingsDto,
  reorderScheduleItems,
  saveProjectionSettings,
  updateProjectionState,
  updateSchedule,
} from '../api/projecao';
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
  onUploadImages?: (files: FileList, folderName: string) => Promise<void>;
  onUploadPresentations?: (files: FileList) => Promise<void>;
  onUploadVideos?: (files: FileList) => Promise<void>;
  onUploadTracks?: (files: FileList) => Promise<void>;
  onDeleteImage?: (id: string) => Promise<void>;
  onDeletePresentation?: (id: string) => Promise<void>;
  onDeleteVideo?: (id: string) => Promise<void>;
  onDeleteTrack?: (id: string) => Promise<void>;
  onUpdatePreacherPhoto: (preacherId: string, photoUrl: string | null) => void;
  onUploadPreacherPhotoFile?: (file: File | null) => Promise<void>;
  onSwitchProfile: () => void;
  colorScheme: ColorSchemePreference;
  systemScheme: 'dark' | 'light';
  onChangeColorScheme: (next: ColorSchemePreference) => void;
}

/**
 * Tela principal do operador no PC (Church Presenter / Home após login).
 * Sincroniza Bíblia, Mídias, Roteiros, Ajustes de Exibição e WebSocket com o backend Django.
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
  onUploadImages,
  onUploadPresentations,
  onUploadVideos,
  onUploadTracks,
  onDeleteImage,
  onDeletePresentation,
  onDeleteVideo,
  onDeleteTrack,
  onUpdatePreacherPhoto,
  onUploadPreacherPhotoFile,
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

  const [schedules, setSchedules] = useState<readonly SchedulePlan[]>([]);
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(null);
  const [activeScheduleItemId, setActiveScheduleItemId] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<PendingScheduleDraft | null>(null);

  const [projectedContent, setProjectedContent] = useState<ProjectedContent | null>(null);
  const [isProjectionCleared, setIsProjectionCleared] = useState(false);
  const [activeVerse, setActiveVerse] = useState<BibleHistoryEntry | null>(null);
  const [bibleVersion, setBibleVersion] = useState<BibleVersionCode>(
    availableBibleVersions[0]?.code ?? '',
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

  // Hidrata configurações de projeção, roteiros e histórico bíblico ao abrir o workspace
  useEffect(() => {
    let active = true;

    void Promise.allSettled([
      fetchProjectionSettings(),
      fetchSchedules(),
      fetchBibleHistory(),
    ]).then(([settingsRes, schedulesRes, historyRes]) => {
      if (!active) {
        return;
      }
      if (settingsRes.status === 'fulfilled') {
        setFontSettings(settingsRes.value.fontSettings);
        setDefaultBackground(settingsRes.value.defaultBackground);
        setBibleBackground(settingsRes.value.bibleBackground);
      }
      if (schedulesRes.status === 'fulfilled') {
        setSchedules(schedulesRes.value);
        setActiveScheduleId((prev) => prev ?? schedulesRes.value[0]?.id ?? null);
      }
      if (historyRes.status === 'fulfilled') {
        setBibleHistory(historyRes.value);
      }
    });

    const socket = connectProjectionSocket((snapshot) => {
      if (!active) {
        return;
      }
      const mapped = mapProjectionSettingsDto(snapshot.settings);
      setFontSettings(mapped.fontSettings);
      setDefaultBackground(mapped.defaultBackground);
      setBibleBackground(mapped.bibleBackground);

      setIsProjectionCleared(snapshot.state.is_cleared);
      if (snapshot.state.is_cleared || snapshot.state.content_kind === 'none') {
        setProjectedContent(null);
      } else if (snapshot.state.content_kind === 'bible') {
        const payload = snapshot.state.active_payload;
        if (typeof payload.reference === 'string' && typeof payload.text === 'string') {
          setProjectedContent(null);
          setActiveVerse({
            id: String(payload.id ?? payload.reference),
            reference: payload.reference,
            version: String(payload.version ?? effectiveBibleVersion),
            verseNumber: Number(payload.verseNumber ?? 1),
            text: payload.text,
          });
        }
      }
    });

    return () => {
      active = false;
      socket?.close();
    };
  }, [effectiveBibleVersion]);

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

  const handlePersistDisplaySettings = (
    nextFont: ProjectionFontSettings,
    nextDefaultBg: ProjectionBackground,
    nextBibleBg: ProjectionBackground,
    files?: { defaultBgFile?: File | null; bibleBgFile?: File | null },
  ) => {
    setFontSettings(nextFont);
    setDefaultBackground(nextDefaultBg);
    setBibleBackground(nextBibleBg);

    if (files?.defaultBgFile === null) {
      void clearProjectionBackgroundImage('default')
        .then((mapped) => {
          setDefaultBackground(mapped.defaultBackground);
        })
        .catch(() => {});
      return;
    }
    if (files?.bibleBgFile === null) {
      void clearProjectionBackgroundImage('bible')
        .then((mapped) => {
          setBibleBackground(mapped.bibleBackground);
        })
        .catch(() => {});
      return;
    }

    void saveProjectionSettings(nextFont, nextDefaultBg, nextBibleBg, files)
      .then((mapped) => {
        setFontSettings(mapped.fontSettings);
        setDefaultBackground(mapped.defaultBackground);
        setBibleBackground(mapped.bibleBackground);
      })
      .catch(() => {
        // Mantém estado local responsivo em caso de erro de rede momentâneo
      });
  };

  const handleResetDisplaySettings = () => {
    handlePersistDisplaySettings(
      DEFAULT_PROJECTION_FONT_SETTINGS,
      DEFAULT_IDLE_BACKGROUND,
      DEFAULT_BIBLE_BACKGROUND,
    );
  };

  const handleProjectContent = (content: ProjectedContent) => {
    setIsProjectionCleared(false);
    setProjectedContent(content);
    void updateProjectionState({
      isCleared: false,
      contentKind: content.kind,
      activePayload: {
        id: content.item.id,
        title: content.item.title,
        fileUrl: content.item.fileUrl,
      },
    }).catch(() => {});
  };

  const handleClearProjection = () => {
    setProjectedContent(null);
    setIsProjectionCleared(true);
    setActiveScheduleItemId(null);
    void clearProjectionState().catch(() => {});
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

  const handleProjectVerse = (
    entry: BibleHistoryEntry,
    recordHistory: boolean,
    meta?: { bookId: number; chapter: number },
  ) => {
    setActiveVerse(entry);
    setProjectedContent(null);
    setIsProjectionCleared(false);

    void updateProjectionState({
      isCleared: false,
      contentKind: 'bible',
      activePayload: {
        id: entry.id,
        reference: entry.reference,
        version: entry.version,
        verseNumber: entry.verseNumber,
        text: entry.text,
      },
    }).catch(() => {});

    if (recordHistory) {
      if (meta?.bookId) {
        void createBibleHistoryEntry({
          versionCode: entry.version,
          bookId: meta.bookId,
          chapter: meta.chapter,
          verseNumber: entry.verseNumber,
          reference: entry.reference,
          text: entry.text,
        })
          .then((saved) => {
            setBibleHistory((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
          })
          .catch(() => {
            setBibleHistory((prev) => [entry, ...prev.filter((item) => item.id !== entry.id)]);
          });
      } else {
        setBibleHistory((prev) => [entry, ...prev.filter((item) => item.id !== entry.id)]);
      }
    }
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
    if (onDeleteTrack) {
      void onDeleteTrack(trackId);
    }
  };

  const handleConfirmScheduleTarget = (scheduleId: string) => {
    if (!pendingDraft) {
      return;
    }
    const draft = pendingDraft;
    setPendingDraft(null);
    setActiveScheduleId(scheduleId);

    void addScheduleItem(scheduleId, draft)
      .then((createdItem) => {
        setSchedules((prev) =>
          prev.map((schedule) =>
            schedule.id === scheduleId
              ? { ...schedule, items: [...schedule.items, createdItem] }
              : schedule,
          ),
        );
      })
      .catch(() => {});
  };

  const handleCreateScheduleAndAdd = (name: string, date: string | null) => {
    if (!pendingDraft) {
      return;
    }
    const draft = pendingDraft;
    setPendingDraft(null);

    void createSchedule(name, date)
      .then(async (createdSchedule) => {
        const createdItem = await addScheduleItem(createdSchedule.id, draft);
        const fullSchedule = { ...createdSchedule, items: [createdItem] };
        setSchedules((prev) => [...prev, fullSchedule]);
        setActiveScheduleId(createdSchedule.id);
        setActiveScheduleItemId(null);
      })
      .catch(() => {});
  };

  const handleCreateSchedule = (name: string, date: string | null) => {
    void createSchedule(name, date)
      .then((created) => {
        setSchedules((prev) => [...prev, created]);
        setActiveScheduleId(created.id);
        setActiveScheduleItemId(null);
      })
      .catch(() => {});
  };

  const handleUpdateSchedule = (scheduleId: string, name: string, date: string | null) => {
    void updateSchedule(scheduleId, name, date)
      .then((updated) => {
        setSchedules((prev) =>
          prev.map((schedule) => (schedule.id === scheduleId ? updated : schedule)),
        );
      })
      .catch(() => {});
  };

  const handleDeleteSchedule = (scheduleId: string) => {
    void deleteSchedule(scheduleId)
      .then(() => {
        setSchedules((prev) => {
          const remaining = prev.filter((schedule) => schedule.id !== scheduleId);
          if (activeScheduleId === scheduleId) {
            setActiveScheduleId(remaining[0]?.id ?? null);
            setActiveScheduleItemId(null);
          }
          return remaining;
        });
      })
      .catch(() => {});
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
          false,
        );
        break;
      }
    }
  };

  const handleMoveScheduleItem = (itemId: string, direction: -1 | 1) => {
    if (!activeScheduleId) {
      return;
    }
    const targetSchedule = schedules.find((s) => s.id === activeScheduleId);
    if (!targetSchedule) {
      return;
    }
    const index = targetSchedule.items.findIndex((item) => item.id === itemId);
    const nextIndex = index + direction;
    if (index === -1 || nextIndex < 0 || nextIndex >= targetSchedule.items.length) {
      return;
    }
    const reordered = [...targetSchedule.items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIndex, 0, moved);

    setSchedules((prev) =>
      prev.map((s) => (s.id === activeScheduleId ? { ...s, items: reordered } : s)),
    );
    void reorderScheduleItems(
      activeScheduleId,
      reordered.map((item) => item.id),
    ).catch(() => {});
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
    void deleteScheduleItem(itemId).catch(() => {});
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
              selectedVerseNumber={activeVerse?.verseNumber ?? 0}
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
              onRemoveHistoryItem={(entryId) => {
                setBibleHistory((prev) => prev.filter((item) => item.id !== entryId));
                void deleteBibleHistoryEntry(entryId).catch(() => {});
              }}
            />
          )}
          {activeTab === 'musicas' && (
            <MusicBrowser
              tracks={tracks}
              activeTrackId={activeTrackId}
              isPlaying={isMusicPlaying}
              currentTimeSeconds={musicCurrentTime}
              onTracksChange={onTracksChange}
              onUploadTracks={onUploadTracks}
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
              onUploadImages={onUploadImages}
              onProjectImage={(item) => handleProjectContent({ kind: 'image', item })}
              onAddToSchedule={(item) =>
                setPendingDraft({
                  kind: 'image',
                  targetId: item.id,
                  title: item.title,
                  subtitle: item.folder,
                })
              }
              onImageRemoved={(imageId) => {
                cleanupDeletedReference('image', imageId);
                if (onDeleteImage) {
                  void onDeleteImage(imageId);
                }
              }}
            />
          )}
          {activeTab === 'apresentacao' && (
            <PresentationBrowser
              presentations={presentations}
              selectedPresentationId={selectedPresentationId}
              onSelectPresentationId={setSelectedPresentationId}
              onPresentationsChange={onPresentationsChange}
              onUploadPresentations={onUploadPresentations}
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
              onPresentationRemoved={(presentationId) => {
                cleanupDeletedReference('presentation', presentationId);
                if (onDeletePresentation) {
                  void onDeletePresentation(presentationId);
                }
              }}
            />
          )}
          {activeTab === 'videos' && (
            <VideoBrowser
              videos={videos}
              selectedVideoId={selectedVideoId}
              onSelectVideoId={setSelectedVideoId}
              onVideosChange={onVideosChange}
              onUploadVideos={onUploadVideos}
              onProjectVideo={(item) => handleProjectContent({ kind: 'video', item })}
              onAddToSchedule={(item) =>
                setPendingDraft({
                  kind: 'video',
                  targetId: item.id,
                  title: item.title,
                  subtitle: 'Vídeo',
                })
              }
              onVideoRemoved={(videoId) => {
                cleanupDeletedReference('video', videoId);
                if (onDeleteVideo) {
                  void onDeleteVideo(videoId);
                }
              }}
            />
          )}
        </section>

        <QuickBackgroundsSidebar
          fontSettings={fontSettings}
          defaultBackground={defaultBackground}
          bibleBackground={bibleBackground}
          activeVerseText={activeVerse?.text ?? ''}
          activeVerseReference={
            activeVerse ? `${activeVerse.reference} (${activeVerse.version})` : ''
          }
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
        onUploadPreacherPhotoFile={onUploadPreacherPhotoFile}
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
        onChangeFont={(next) =>
          handlePersistDisplaySettings(next, defaultBackground, bibleBackground)
        }
        onChangeDefaultBackground={(next, file) =>
          handlePersistDisplaySettings(fontSettings, next, bibleBackground, { defaultBgFile: file })
        }
        onChangeBibleBackground={(next, file) =>
          handlePersistDisplaySettings(fontSettings, defaultBackground, next, { bibleBgFile: file })
        }
        onResetAll={handleResetDisplaySettings}
      />
    </div>
  );
}

export type { PreacherProfile };
