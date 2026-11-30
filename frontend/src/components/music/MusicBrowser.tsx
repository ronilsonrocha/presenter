import { ListPlus, Music, Plus, Trash2 } from 'lucide-react';
import { type ChangeEvent, useMemo, useRef, useState } from 'react';
import type { MusicTrackItem } from '../../types/presenter';
import { Button, IconButton } from '../ui/Button';
import { Panel, PanelHeader } from '../ui/Panel';
import { SearchToolbar } from '../ui/SearchToolbar';
import { MusicMiniPlayer } from './MusicMiniPlayer';

const ALL_ARTISTS_FILTER = 'Todos os Cantores';

function formatTrackTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function stripExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '');
}

interface MusicBrowserProps {
  tracks: readonly MusicTrackItem[];
  activeTrackId: string | null;
  isPlaying: boolean;
  currentTimeSeconds: number;
  onTracksChange: (updater: (prev: readonly MusicTrackItem[]) => readonly MusicTrackItem[]) => void;
  onSelectTrack: (track: MusicTrackItem) => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onSeekRelative: (deltaSeconds: number) => void;
  onAddToSchedule: (track: MusicTrackItem) => void;
  onTrackRemoved: (trackId: string) => void;
}

/**
 * Área principal da aba "Músicas".
 * Exibe mini-player compacto acima da pesquisa, filtro por cantor, adição de arquivos locais,
 * adição ao Roteiro e remoção do acervo.
 */
export function MusicBrowser({
  tracks,
  activeTrackId,
  isPlaying,
  currentTimeSeconds,
  onTracksChange,
  onSelectTrack,
  onTogglePlay,
  onStop,
  onSeekRelative,
  onAddToSchedule,
  onTrackRemoved,
}: MusicBrowserProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArtist, setSelectedArtist] = useState<string>(ALL_ARTISTS_FILTER);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const artists = useMemo(() => {
    const unique = Array.from(new Set(tracks.map((track) => track.artist)));
    return [ALL_ARTISTS_FILTER, ...unique];
  }, [tracks]);

  const effectiveArtist = artists.includes(selectedArtist) ? selectedArtist : ALL_ARTISTS_FILTER;

  const filteredTracks = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    return tracks.filter((track) => {
      const matchesArtist =
        effectiveArtist === ALL_ARTISTS_FILTER || track.artist === effectiveArtist;
      const matchesQuery =
        normalizedQuery === '' ||
        track.title.toLowerCase().includes(normalizedQuery) ||
        track.artist.toLowerCase().includes(normalizedQuery);
      return matchesArtist && matchesQuery;
    });
  }, [tracks, searchTerm, effectiveArtist]);

  const activeTrack = useMemo(
    () => tracks.find((track) => track.id === activeTrackId) ?? null,
    [tracks, activeTrackId],
  );

  const handleStepTrack = (direction: -1 | 1) => {
    if (filteredTracks.length === 0) {
      return;
    }
    const currentIndex = filteredTracks.findIndex((track) => track.id === activeTrackId);
    const baseIndex = currentIndex === -1 ? 0 : currentIndex;
    const nextIndex = (baseIndex + direction + filteredTracks.length) % filteredTracks.length;
    onSelectTrack(filteredTracks[nextIndex]);
  };

  const handleAddFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const addedTracks: MusicTrackItem[] = Array.from(files).map((file, index) => ({
      id: `${Date.now()}-${index}-${file.name}`,
      title: stripExtension(file.name),
      artist: 'Arquivo local',
      durationSeconds: 0,
      fileUrl: URL.createObjectURL(file),
    }));

    onTracksChange((prev) => [...addedTracks, ...prev]);
    event.target.value = '';
  };

  const handleRemoveTrack = (track: MusicTrackItem) => {
    if (track.fileUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(track.fileUrl);
    }

    onTrackRemoved(track.id);
    onTracksChange((prev) => prev.filter((item) => item.id !== track.id));
  };

  return (
    <div role="tabpanel" aria-label="Músicas" className="flex-1 flex flex-col gap-1.5 min-h-0 pt-2">
      {/* Mini-player compacto exibido acima da barra de pesquisa ao clicar em uma música */}
      {activeTrack ? (
        <MusicMiniPlayer
          track={activeTrack}
          isPlaying={isPlaying}
          currentTimeSeconds={currentTimeSeconds}
          onTogglePlay={onTogglePlay}
          onStop={onStop}
          onPrevious={() => handleStepTrack(-1)}
          onNext={() => handleStepTrack(1)}
          onSeekRelative={onSeekRelative}
        />
      ) : null}

      {/* Barra de pesquisa + botão Adicionar Música */}
      <SearchToolbar
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Pesquisar por música ou cantor..."
        ariaLabel="Pesquisar por música ou cantor"
        searchButtonLabel="Buscar música"
        rightActions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              multiple
              onChange={handleAddFiles}
              className="sr-only"
              aria-label="Selecionar músicas do computador"
            />
            <Button
              variant="default"
              size="md"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Adicionar Música</span>
            </Button>
          </>
        }
      />

      {/* Lista em 2 colunas responsivas: Cantores | Músicas */}
      <div className="flex-1 grid grid-cols-[150px_minmax(0,1fr)] xl:grid-cols-[185px_minmax(0,1fr)] 2xl:grid-cols-[230px_minmax(0,1fr)] gap-2 min-h-0">
        <Panel>
          <PanelHeader title="Cantor" />
          <ul
            className="flex-1 overflow-y-auto custom-scrollbar py-1"
            role="listbox"
            aria-label="Cantores"
          >
            {artists.map((artist) => {
              const isSelected = artist === effectiveArtist;

              return (
                <li key={artist} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => setSelectedArtist(artist)}
                    className={`w-full px-3 py-1.5 text-[13px] cursor-pointer flex items-center text-left transition-colors duration-150 ${
                      isSelected
                        ? 'bg-(--bg-selected) text-(--accent-primary-text) font-semibold border-l-2 border-(--accent-primary)'
                        : 'text-(--text-primary) border-l-2 border-transparent hover:bg-(--bg-control-subtle)'
                    }`}
                  >
                    <span className="truncate">{artist}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader
            title="Músicas"
            rightSlot={
              <span className="text-[11px] text-(--text-muted) tabular-nums">
                {filteredTracks.length} {filteredTracks.length === 1 ? 'faixa' : 'faixas'}
              </span>
            }
          />

          <ul
            className="flex-1 overflow-y-auto custom-scrollbar p-1.5 space-y-1"
            role="listbox"
            aria-label="Lista de músicas"
          >
            {filteredTracks.map((track) => {
              const isSelected = track.id === activeTrackId;

              return (
                <li
                  key={track.id}
                  role="option"
                  aria-selected={isSelected}
                  className={`rounded-md flex items-center justify-between gap-2 px-2 py-1.5 transition-colors duration-150 ${
                    isSelected
                      ? 'bg-(--bg-verse-selected) border border-(--border-selected) text-(--accent-verse-text)'
                      : 'border border-transparent text-(--text-primary) hover:bg-(--bg-control-subtle)'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrack(track)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <Music
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? 'text-(--accent-primary)' : 'text-(--text-muted)'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium truncate">{track.title}</p>
                      <p className="text-[11px] text-(--text-muted) truncate">{track.artist}</p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] text-(--text-muted) tabular-nums mr-1">
                      {track.durationSeconds > 0 ? formatTrackTime(track.durationSeconds) : '--:--'}
                    </span>

                    <IconButton
                      label={`Adicionar ${track.title} ao roteiro`}
                      onClick={() => onAddToSchedule(track)}
                      className="h-7 w-7"
                    >
                      <ListPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    </IconButton>

                    <IconButton
                      variant="danger"
                      label={`Remover música ${track.title}`}
                      onClick={() => handleRemoveTrack(track)}
                      className="h-7 w-7"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </IconButton>
                  </div>
                </li>
              );
            })}

            {filteredTracks.length === 0 ? (
              <li className="py-8 text-center text-xs text-(--text-muted)">
                Nenhuma música encontrada.
              </li>
            ) : null}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
