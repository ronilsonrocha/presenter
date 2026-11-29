import { useEffect, useMemo, useRef, useState } from 'react';
import { BibleBrowser } from '../components/bible/BibleBrowser';
import { ImageBrowser } from '../components/image/ImageBrowser';
import { MainTabs } from '../components/layout/MainTabs';
import { MusicBrowser } from '../components/music/MusicBrowser';
import { PresentationBrowser } from '../components/presentation/PresentationBrowser';
import { QuickBackgroundsSidebar } from '../components/projection/QuickBackgroundsSidebar';
import { ScheduleSidebar } from '../components/schedule/ScheduleSidebar';
import { FontEditorModal } from '../components/settings/FontEditorModal';
import { SettingsModal } from '../components/settings/SettingsModal';
import { VideoBrowser } from '../components/video/VideoBrowser';
import {
  INITIAL_ACTIVE_VERSE,
  INITIAL_IMAGES,
  INITIAL_PRESENTATIONS,
  INITIAL_TRACKS,
  INITIAL_VIDEOS,
} from '../data/initialMedia';
import { useColorScheme } from '../hooks/useColorScheme';
import {
  DEFAULT_BIBLE_BACKGROUND,
  DEFAULT_IDLE_BACKGROUND,
  DEFAULT_PROJECTION_FONT_SETTINGS,
  type BibleHistoryEntry,
  type ImageItem,
  type MusicTrackItem,
  type PresentationItem,
  type ProjectedContent,
  type ProjectionBackground,
  type ProjectionFontSettings,
  type ScheduleItem,
  type ScheduleItemKind,
  type VideoItem,
  type WorkspaceTabId,
} from '../types/presenter';

function createScheduleId(kind: ScheduleItemKind, targetId: string): string {
  return `${kind}-${targetId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function stripFileExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '');
}

/**
 * Tela principal do operador no PC (Church Presenter).
 * Centraliza bibliotecas de mídia, fila ordenada do Roteiro (por referências internas),
 * reprodução contínua de áudio e estado da projeção.
 */
export function PresenterWorkspace() {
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

  const [images, setImages] = useState<readonly ImageItem[]>(INITIAL_IMAGES);
  const [presentations, setPresentations] =
    useState<readonly PresentationItem[]>(INITIAL_PRESENTATIONS);
  const [videos, setVideos] = useState<readonly VideoItem[]>(INITIAL_VIDEOS);
  const [tracks, setTracks] = useState<readonly MusicTrackItem[]>(INITIAL_TRACKS);

  const [scheduleItems, setScheduleItems] = useState<readonly ScheduleItem[]>([]);
  const [activeScheduleItemId, setActiveScheduleItemId] = useState<string | null>(null);

  const [projectedContent, setProjectedContent] = useState<ProjectedContent | null>(null);
  const [isProjectionCleared, setIsProjectionCleared] = useState(false);
  const [activeVerse, setActiveVerse] = useState<BibleHistoryEntry>(INITIAL_ACTIVE_VERSE);
  const [bibleHistory, setBibleHistory] = useState<readonly BibleHistoryEntry[]>([]);

  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicCurrentTime, setMusicCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const { preference, systemScheme, setPreference } = useColorScheme();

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
    setScheduleItems((prev) =>
      prev.filter((item) => !(item.kind === kind && item.targetId === targetId)),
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

  const appendToSchedule = (
    kind: ScheduleItemKind,
    targetId: string,
    title: string,
    subtitle?: string,
  ) => {
    setScheduleItems((prev) => [
      ...prev,
      {
        id: createScheduleId(kind, targetId),
        kind,
        targetId,
        title,
        subtitle,
      },
    ]);
  };

  // Salva cada arquivo importado uma vez na biblioteca correspondente e adiciona o link no Roteiro
  const handleAddFilesToSchedule = (files: FileList) => {
    const newImages: ImageItem[] = [];
    const newPdfs: PresentationItem[] = [];
    const newVideos: VideoItem[] = [];
    const newTracks: MusicTrackItem[] = [];
    const newScheduleEntries: ScheduleItem[] = [];

    Array.from(files).forEach((file, index) => {
      const id = `${Date.now()}-${index}-${file.name}`;
      const lowerName = file.name.toLowerCase();

      if (file.type.startsWith('image/')) {
        newImages.push({
          id,
          title: file.name,
          folder: 'Roteiro',
          fileUrl: URL.createObjectURL(file),
        });
        newScheduleEntries.push({
          id: createScheduleId('image', id),
          kind: 'image',
          targetId: id,
          title: file.name,
          subtitle: 'Imagem',
        });
      } else if (file.type === 'application/pdf' || lowerName.endsWith('.pdf')) {
        newPdfs.push({
          id,
          title: file.name,
          fileUrl: URL.createObjectURL(file),
        });
        newScheduleEntries.push({
          id: createScheduleId('presentation', id),
          kind: 'presentation',
          targetId: id,
          title: file.name,
          subtitle: 'PDF',
        });
      } else if (file.type.startsWith('video/')) {
        newVideos.push({
          id,
          title: file.name,
          durationSeconds: 0,
          fileUrl: URL.createObjectURL(file),
        });
        newScheduleEntries.push({
          id: createScheduleId('video', id),
          kind: 'video',
          targetId: id,
          title: file.name,
          subtitle: 'Vídeo',
        });
      } else if (file.type.startsWith('audio/')) {
        const cleanTitle = stripFileExtension(file.name);
        newTracks.push({
          id,
          title: cleanTitle,
          artist: 'Arquivo local',
          durationSeconds: 0,
          fileUrl: URL.createObjectURL(file),
        });
        newScheduleEntries.push({
          id: createScheduleId('music', id),
          kind: 'music',
          targetId: id,
          title: cleanTitle,
          subtitle: 'Música',
        });
      }
    });

    if (newImages.length > 0) {
      setImages((prev) => [...newImages, ...prev]);
    }
    if (newPdfs.length > 0) {
      setPresentations((prev) => [...newPdfs, ...prev]);
    }
    if (newVideos.length > 0) {
      setVideos((prev) => [...newVideos, ...prev]);
    }
    if (newTracks.length > 0) {
      setTracks((prev) => [...newTracks, ...prev]);
    }
    if (newScheduleEntries.length > 0) {
      setScheduleItems((prev) => [...prev, ...newScheduleEntries]);
    }
  };

  const handleSelectScheduleItem = (scheduleItem: ScheduleItem) => {
    setActiveScheduleItemId(scheduleItem.id);

    switch (scheduleItem.kind) {
      case 'image': {
        const target = images.find((img) => img.id === scheduleItem.targetId);
        if (target) {
          handleProjectContent({ kind: 'image', item: target });
        }
        break;
      }
      case 'presentation': {
        const target = presentations.find((pdf) => pdf.id === scheduleItem.targetId);
        if (target) {
          handleProjectContent({ kind: 'presentation', item: target });
        }
        break;
      }
      case 'video': {
        const target = videos.find((video) => video.id === scheduleItem.targetId);
        if (target) {
          handleProjectContent({ kind: 'video', item: target });
        }
        break;
      }
      case 'music': {
        const target = tracks.find((track) => track.id === scheduleItem.targetId);
        if (target) {
          handleSelectTrack(target);
        }
        break;
      }
      case 'bible': {
        const verseNum = Number(scheduleItem.targetId.split('-').pop()) || 1;
        handleProjectVerse(
          {
            id: scheduleItem.targetId,
            reference: scheduleItem.title,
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
    setScheduleItems((prev) => {
      const index = prev.findIndex((item) => item.id === itemId);
      const nextIndex = index + direction;
      if (index === -1 || nextIndex < 0 || nextIndex >= prev.length) {
        return prev;
      }
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  };

  const handleRemoveScheduleItem = (itemId: string) => {
    if (activeScheduleItemId === itemId) {
      setActiveScheduleItemId(null);
    }
    setScheduleItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  return (
    <div className="h-screen w-screen bg-(--bg-app) text-(--text-primary) flex flex-col overflow-hidden">
      <audio
        ref={audioRef}
        onTimeUpdate={(event) => setMusicCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const duration = event.currentTarget.duration;
          if (!Number.isFinite(duration) || !activeTrackId) {
            return;
          }
          setTracks((prev) =>
            prev.map((item) =>
              item.id === activeTrackId ? { ...item, durationSeconds: Math.round(duration) } : item,
            ),
          );
        }}
        onEnded={() => setIsMusicPlaying(false)}
      />

      <main className="flex-1 min-h-0 p-2.5 flex gap-2.5 overflow-hidden">
        <ScheduleSidebar
          items={scheduleItems}
          activeItemId={activeScheduleItemId}
          onAddFiles={handleAddFilesToSchedule}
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
            onSelectTab={setActiveTab}
            onOpenDisplaySettings={() => setIsDisplaySettingsOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />

          {activeTab === 'biblia' && (
            <BibleBrowser
              selectedVerseNumber={activeVerse.verseNumber}
              history={bibleHistory}
              onProjectVerse={handleProjectVerse}
              onAddToSchedule={(entry) =>
                appendToSchedule('bible', entry.id, entry.reference, entry.text)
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
              onTracksChange={setTracks}
              onSelectTrack={handleSelectTrack}
              onTogglePlay={() => setIsMusicPlaying((prev) => !prev)}
              onStop={handleStopMusic}
              onSeekRelative={handleSeekMusicRelative}
              onAddToSchedule={(track) =>
                appendToSchedule('music', track.id, track.title, track.artist)
              }
              onTrackRemoved={handleRemoveTrack}
            />
          )}
          {activeTab === 'imagens' && (
            <ImageBrowser
              images={images}
              onImagesChange={setImages}
              onProjectImage={(item) => handleProjectContent({ kind: 'image', item })}
              onAddToSchedule={(item) =>
                appendToSchedule('image', item.id, item.title, item.folder)
              }
              onImageRemoved={(imageId) => cleanupDeletedReference('image', imageId)}
            />
          )}
          {activeTab === 'apresentacao' && (
            <PresentationBrowser
              presentations={presentations}
              onPresentationsChange={setPresentations}
              onProjectPresentation={(item) =>
                handleProjectContent({ kind: 'presentation', item })
              }
              onAddToSchedule={(item) =>
                appendToSchedule('presentation', item.id, item.title, 'PDF')
              }
              onPresentationRemoved={(presentationId) =>
                cleanupDeletedReference('presentation', presentationId)
              }
            />
          )}
          {activeTab === 'videos' && (
            <VideoBrowser
              videos={videos}
              onVideosChange={setVideos}
              onProjectVideo={(item) => handleProjectContent({ kind: 'video', item })}
              onAddToSchedule={(item) => appendToSchedule('video', item.id, item.title, 'Vídeo')}
              onVideoRemoved={(videoId) => cleanupDeletedReference('video', videoId)}
            />
          )}
        </section>

        <QuickBackgroundsSidebar
          fontSettings={fontSettings}
          defaultBackground={defaultBackground}
          bibleBackground={bibleBackground}
          activeVerseText={activeVerse.text}
          activeVerseReference={activeVerse.reference}
          projectedContent={projectedContent}
          isProjectionCleared={isProjectionCleared}
          onClearProjection={handleClearProjection}
        />
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        colorScheme={preference}
        systemScheme={systemScheme}
        onChangeColorScheme={setPreference}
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
