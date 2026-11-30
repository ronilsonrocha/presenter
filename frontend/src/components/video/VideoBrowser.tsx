import {
  Film,
  ListPlus,
  Monitor,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Square,
} from 'lucide-react';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { VideoItem } from '../../types/presenter';
import { createVideoFromFile } from '../../utils/mediaFactories';
import { Button, IconButton } from '../ui/Button';
import { MediaCard } from '../ui/MediaCard';
import { Panel, PanelHeader } from '../ui/Panel';
import { SearchToolbar } from '../ui/SearchToolbar';

function formatVideoTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

interface VideoBrowserProps {
  videos: readonly VideoItem[];
  selectedVideoId?: string | null;
  onSelectVideoId?: (id: string | null) => void;
  onVideosChange: (updater: (prev: readonly VideoItem[]) => readonly VideoItem[]) => void;
  onUploadVideos?: (files: FileList) => Promise<void>;
  onProjectVideo: (video: VideoItem) => void;
  onAddToSchedule: (video: VideoItem) => void;
  onVideoRemoved: (videoId: string) => void;
}

/**
 * Área principal da aba "Vídeos".
 * Possui tela de visualização prévia do vídeo, busca por nome, botão "Adicionar Vídeos",
 * grade em miniaturas pequenas 16:9 e remoção de vídeos do aplicativo.
 */
export function VideoBrowser({
  videos,
  selectedVideoId: controlledSelectedId,
  onSelectVideoId,
  onVideosChange,
  onUploadVideos,
  onProjectVideo,
  onAddToSchedule,
  onVideoRemoved,
}: VideoBrowserProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [uncontrolledSelectedId, setUncontrolledSelectedId] = useState<string | null>(
    videos[0]?.id ?? null,
  );
  const selectedVideoId =
    controlledSelectedId !== undefined ? controlledSelectedId : uncontrolledSelectedId;
  const setSelectedVideoId = onSelectVideoId ?? setUncontrolledSelectedId;
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSeconds, setCurrentTimeSeconds] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);

  const filteredVideos = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (query === '') {
      return videos;
    }
    return videos.filter((video) => video.title.toLowerCase().includes(query));
  }, [videos, searchTerm]);

  const effectiveSelectedId = useMemo(() => {
    if (selectedVideoId && filteredVideos.some((video) => video.id === selectedVideoId)) {
      return selectedVideoId;
    }
    return filteredVideos[0]?.id ?? null;
  }, [filteredVideos, selectedVideoId]);

  const selectedVideo = useMemo(
    () => filteredVideos.find((video) => video.id === effectiveSelectedId) ?? null,
    [filteredVideos, effectiveSelectedId],
  );

  useEffect(() => {
    const videoEl = previewVideoRef.current;
    if (!videoEl) {
      return;
    }

    if (!selectedVideo?.fileUrl) {
      videoEl.pause();
      return;
    }

    if (isPlaying) {
      void videoEl.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      videoEl.pause();
    }
  }, [selectedVideo, isPlaying]);

  const handleSelectVideo = (video: VideoItem) => {
    setSelectedVideoId(video.id);
    setCurrentTimeSeconds(0);
    setIsPlaying(false);
  };

  const handleSeekRelative = (deltaSeconds: number) => {
    if (!selectedVideo) {
      return;
    }
    const videoEl = previewVideoRef.current;
    if (videoEl && selectedVideo.fileUrl) {
      const target = Math.min(
        videoEl.duration || selectedVideo.durationSeconds,
        Math.max(0, videoEl.currentTime + deltaSeconds),
      );
      videoEl.currentTime = target;
      setCurrentTimeSeconds(target);
      return;
    }

    setCurrentTimeSeconds((prev) =>
      Math.min(selectedVideo.durationSeconds, Math.max(0, prev + deltaSeconds)),
    );
  };

  const handleStop = () => {
    const videoEl = previewVideoRef.current;
    if (videoEl && selectedVideo?.fileUrl) {
      videoEl.pause();
      videoEl.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTimeSeconds(0);
  };

  const handleAddVideos = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    if (onUploadVideos) {
      void onUploadVideos(files);
    } else {
      const addedVideos = Array.from(files).map(createVideoFromFile);
      onVideosChange((prev) => [...addedVideos, ...prev]);
      setSelectedVideoId(addedVideos[0].id);
    }
    setIsPlaying(false);
    setCurrentTimeSeconds(0);
    event.target.value = '';
  };

  const handleRemoveVideo = (video: VideoItem) => {
    if (video.fileUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(video.fileUrl);
    }

    if (selectedVideoId === video.id) {
      handleStop();
      setSelectedVideoId(null);
    }

    onVideoRemoved(video.id);
    onVideosChange((prev) => prev.filter((item) => item.id !== video.id));
  };

  return (
    <div role="tabpanel" aria-label="Vídeos" className="flex-1 flex flex-col gap-1.5 min-h-0 pt-2">
      {/* Tela compacta de visualização prévia do vídeo selecionado */}
      <Panel className="bg-(--bg-panel) p-2.5 shrink-0">
        {selectedVideo ? (
          <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
            <div className="w-40 xl:w-48 2xl:w-64 aspect-video rounded-lg overflow-hidden border border-(--border-strong) bg-black shrink-0 relative flex items-center justify-center">
              {selectedVideo.fileUrl ? (
                <video
                  ref={previewVideoRef}
                  src={selectedVideo.fileUrl}
                  onTimeUpdate={(event) => setCurrentTimeSeconds(event.currentTarget.currentTime)}
                  onLoadedMetadata={(event) => {
                    const duration = event.currentTarget.duration;
                    if (!Number.isFinite(duration)) {
                      return;
                    }
                    onVideosChange((prev) =>
                      prev.map((item) =>
                        item.id === selectedVideo.id
                          ? { ...item, durationSeconds: Math.round(duration) }
                          : item,
                      ),
                    );
                  }}
                  onEnded={() => setIsPlaying(false)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ background: selectedVideo.previewGradient ?? '#0f172a' }}
                >
                  <Film className="w-6 h-6 text-white/75" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold tracking-wider uppercase text-(--text-muted)">
                    Pré-visualização do vídeo
                  </span>
                  <p className="text-xs font-semibold text-(--text-primary) truncate">
                    {selectedVideo.title}
                  </p>
                </div>

                <span className="text-[11px] text-(--text-muted) tabular-nums shrink-0">
                  {formatVideoTime(currentTimeSeconds)} /{' '}
                  {selectedVideo.durationSeconds > 0
                    ? formatVideoTime(selectedVideo.durationSeconds)
                    : '--:--'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Voltar 10 segundos"
                    title="Voltar 10 segundos"
                    onClick={() => handleSeekRelative(-10)}
                    className="h-7 px-1.5 rounded-md inline-flex items-center gap-0.5 text-[10px] font-semibold text-(--text-secondary) hover:bg-(--bg-control) cursor-pointer transition-colors duration-150"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>10</span>
                  </button>

                  <IconButton
                    variant="accent"
                    label={isPlaying ? 'Pausar vídeo' : 'Reproduzir vídeo'}
                    onClick={() => setIsPlaying((prev) => !prev)}
                  >
                    {isPlaying ? (
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </IconButton>

                  <IconButton label="Parar vídeo" variant="danger" onClick={handleStop}>
                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  </IconButton>

                  <button
                    type="button"
                    aria-label="Adiantar 10 segundos"
                    title="Adiantar 10 segundos"
                    onClick={() => handleSeekRelative(10)}
                    className="h-7 px-1.5 rounded-md inline-flex items-center gap-0.5 text-[10px] font-semibold text-(--text-secondary) hover:bg-(--bg-control) cursor-pointer transition-colors duration-150"
                  >
                    <span>10</span>
                    <RotateCw className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <IconButton
                    variant="default"
                    label="Adicionar vídeo ao roteiro"
                    onClick={() => onAddToSchedule(selectedVideo)}
                  >
                    <ListPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  </IconButton>

                  <Button
                    variant="accent"
                    size="xs"
                    onClick={() => onProjectVideo(selectedVideo)}
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Projetar vídeo</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-24 flex items-center justify-center text-xs text-(--text-muted)">
            Selecione um vídeo abaixo para visualizar antes de projetar.
          </div>
        )}
      </Panel>

      {/* Barra de pesquisa + botão Adicionar Vídeos */}
      <SearchToolbar
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Pesquisar pelo nome do vídeo..."
        ariaLabel="Pesquisar pelo nome do vídeo"
        searchButtonLabel="Buscar vídeo"
        rightActions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              multiple
              onChange={handleAddVideos}
              className="sr-only"
              aria-label="Selecionar vídeos do computador"
            />
            <Button
              variant="default"
              size="md"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Adicionar Vídeos</span>
            </Button>
          </>
        }
      />

      {/* Grade de miniaturas pequenas dos vídeos salvos */}
      <Panel className="flex-1">
        <PanelHeader
          title="Vídeos Salvos"
          rightSlot={
            <span className="text-[11px] text-(--text-muted) tabular-nums">
              {filteredVideos.length} {filteredVideos.length === 1 ? 'vídeo' : 'vídeos'}
            </span>
          }
        />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5">
          {filteredVideos.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] 2xl:grid-cols-[repeat(auto-fill,minmax(195px,1fr))] gap-2.5">
              {filteredVideos.map((video) => (
                <MediaCard
                  key={video.id}
                  title={video.title}
                  isSelected={video.id === effectiveSelectedId}
                  badge={video.durationSeconds > 0 ? formatVideoTime(video.durationSeconds) : 'MP4'}
                  thumbnail={
                    video.fileUrl ? (
                      <video
                        src={video.fileUrl}
                        preload="metadata"
                        muted
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center"
                        style={{ background: video.previewGradient ?? '#0f172a' }}
                      >
                        <Film className="w-5 h-5 text-white/70" aria-hidden="true" />
                      </div>
                    )
                  }
                  onSelect={() => handleSelectVideo(video)}
                  onRemove={() => handleRemoveVideo(video)}
                />
              ))}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center py-8 text-xs text-(--text-muted)">
              Nenhum vídeo encontrado.
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
