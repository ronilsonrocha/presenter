import {
  Music2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Square,
} from 'lucide-react';
import type { MusicTrackItem } from '../../types/presenter';
import { IconButton } from '../ui/Button';

interface MusicMiniPlayerProps {
  track: MusicTrackItem;
  isPlaying: boolean;
  currentTimeSeconds: number;
  onTogglePlay: () => void;
  onStop: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeekRelative: (deltaSeconds: number) => void;
}

function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Barra compacta de reprodução de áudio (substitui dependência externa como VLC usando Web/HTML5 nativo).
 * Fica posicionada acima da pesquisa com controles essenciais: anterior, -10s, play/pause, stop, +10s e próxima.
 */
export function MusicMiniPlayer({
  track,
  isPlaying,
  currentTimeSeconds,
  onTogglePlay,
  onStop,
  onPrevious,
  onNext,
  onSeekRelative,
}: MusicMiniPlayerProps) {
  return (
    <div
      role="region"
      aria-label="Reprodutor de música"
      className="bg-(--bg-panel) border border-(--border-subtle) rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-3 shrink-0"
    >
      {/* Faixa ativa e tempo */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-6 h-6 rounded-md bg-(--bg-control-subtle) border border-(--border-subtle) flex items-center justify-center shrink-0">
          <Music2 className="w-3.5 h-3.5 text-(--accent-primary)" aria-hidden="true" />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-xs font-semibold text-(--text-primary) truncate">{track.title}</p>
          <p className="text-[10px] text-(--text-muted) truncate">{track.artist}</p>
        </div>
      </div>

      {/* Controles compactos de transporte */}
      <div className="flex items-center gap-1 shrink-0">
        <IconButton label="Música anterior" onClick={onPrevious} className="h-7 w-7">
          <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
        </IconButton>

        <button
          type="button"
          aria-label="Voltar 10 segundos"
          title="Voltar 10 segundos"
          onClick={() => onSeekRelative(-10)}
          className="h-7 px-1.5 rounded-md inline-flex items-center gap-0.5 text-[10px] font-semibold text-(--text-secondary) hover:bg-(--bg-control) cursor-pointer transition-colors duration-150"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>10</span>
        </button>

        <IconButton
          variant="accent"
          label={isPlaying ? 'Pausar música' : 'Tocar música'}
          onClick={onTogglePlay}
          className="h-7 w-7"
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </IconButton>

        <IconButton label="Parar música" onClick={onStop} className="h-7 w-7 text-rose-500">
          <Square className="w-3 h-3 fill-current" aria-hidden="true" />
        </IconButton>

        <button
          type="button"
          aria-label="Adiantar 10 segundos"
          title="Adiantar 10 segundos"
          onClick={() => onSeekRelative(10)}
          className="h-7 px-1.5 rounded-md inline-flex items-center gap-0.5 text-[10px] font-semibold text-(--text-secondary) hover:bg-(--bg-control) cursor-pointer transition-colors duration-150"
        >
          <span>10</span>
          <RotateCw className="w-3 h-3" aria-hidden="true" />
        </button>

        <IconButton label="Próxima música" onClick={onNext} className="h-7 w-7">
          <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
        </IconButton>

        <span className="ml-1.5 text-[10px] text-(--text-muted) tabular-nums hidden sm:inline">
          {formatDuration(currentTimeSeconds)} / {formatDuration(track.durationSeconds)}
        </span>
      </div>
    </div>
  );
}
