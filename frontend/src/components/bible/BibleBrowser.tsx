import { BookOpen, ChevronDown, ChevronRight, ListPlus, Monitor, Trash2 } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { type BibleBookDto, fetchBibleBooks, fetchBibleVerses } from '../../api/biblia';
import type {
  BibleHistoryEntry,
  BibleVerseItem,
  BibleVersionCode,
  BibleVersionOption,
} from '../../types/presenter';
import { IconButton } from '../ui/Button';
import { Panel, PanelHeader } from '../ui/Panel';
import { SearchToolbar } from '../ui/SearchToolbar';
import { SelectableList } from '../ui/SelectableList';

interface BibleBrowserProps {
  selectedVerseNumber: number;
  selectedVersion: BibleVersionCode;
  availableVersions?: readonly BibleVersionOption[];
  history: readonly BibleHistoryEntry[];
  onChangeVersion: (version: BibleVersionCode) => void;
  onProjectVerse: (
    entry: BibleHistoryEntry,
    recordHistory: boolean,
    meta?: { bookId: number; chapter: number },
  ) => void;
  onAddToSchedule: (entry: BibleHistoryEntry) => void;
  onRemoveHistoryItem: (entryId: string) => void;
}

/**
 * Área principal da aba "Bíblia".
 * Consulta livros e versículos diretamente da API `/api/biblia/`, mantendo navegação por setas ↑/↓,
 * busca textual, projeção imediata e histórico persistido na igreja.
 */
export function BibleBrowser({
  selectedVerseNumber,
  selectedVersion,
  availableVersions = [],
  history,
  onChangeVersion,
  onProjectVerse,
  onAddToSchedule,
  onRemoveHistoryItem,
}: BibleBrowserProps) {
  const [books, setBooks] = useState<readonly BibleBookDto[]>([]);
  const [selectedBookName, setSelectedBookName] = useState<string>('');
  const [selectedChapter, setSelectedChapter] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [verses, setVerses] = useState<readonly BibleVerseItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);
  const verseListRef = useRef<HTMLUListElement>(null);

  const activeVersion = availableVersions.some((v) => v.code === selectedVersion)
    ? selectedVersion
    : (availableVersions[0]?.code ?? selectedVersion);

  useEffect(() => {
    let active = true;
    void fetchBibleBooks()
      .then((loaded) => {
        if (active) {
          setBooks(loaded);
          setSelectedBookName((prev) =>
            loaded.some((b) => b.name === prev) ? prev : (loaded[0]?.name ?? ''),
          );
        }
      })
      .catch(() => {
        if (active) {
          setBooks([]);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedBook = useMemo(
    () => books.find((b) => b.name === selectedBookName) ?? books[0] ?? null,
    [books, selectedBookName],
  );

  const chapterNumbers = useMemo(
    () =>
      selectedBook
        ? Array.from({ length: Math.max(1, selectedBook.chapters_count) }, (_, idx) => idx + 1)
        : [],
    [selectedBook],
  );

  useEffect(() => {
    const trimmedSearch = searchTerm.trim();
    if (!activeVersion || (!trimmedSearch && !selectedBook)) {
      return;
    }

    let active = true;
    void fetchBibleVerses({
      version: activeVersion,
      book: trimmedSearch ? undefined : selectedBook?.id,
      chapter: trimmedSearch ? undefined : selectedChapter,
      search: trimmedSearch || undefined,
    })
      .then((loaded) => {
        if (active) {
          setVerses(loaded);
        }
      })
      .catch(() => {
        if (active) {
          setVerses([]);
        }
      });

    return () => {
      active = false;
    };
  }, [activeVersion, selectedBook, selectedChapter, searchTerm]);

  const activeVerseItem =
    verses.find((verse) => verse.number === selectedVerseNumber) ?? verses[0] ?? null;

  const toHistoryEntry = (verse: BibleVerseItem): BibleHistoryEntry => {
    const bookTitle = selectedBook?.name ?? 'Bíblia';
    return {
      id: `${bookTitle}-${selectedChapter}-${verse.number}-${activeVersion}`,
      reference: `${bookTitle} ${selectedChapter}:${verse.number}`,
      version: activeVersion,
      verseNumber: verse.number,
      text: verse.text,
    };
  };

  const handleVerseListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
    ) {
      return;
    }

    const activeEl = document.activeElement;
    if (!(activeEl instanceof HTMLElement) || !activeEl.hasAttribute('data-verse-number')) {
      return;
    }

    const currentVerseNumber = Number(activeEl.getAttribute('data-verse-number'));
    const currentIndex = verses.findIndex((verse) => verse.number === currentVerseNumber);
    if (currentIndex === -1) {
      return;
    }

    const nextIndex = event.key === 'ArrowDown' ? currentIndex + 1 : currentIndex - 1;
    if (nextIndex < 0 || nextIndex >= verses.length) {
      return;
    }

    const nextVerse = verses[nextIndex];
    event.preventDefault();
    onProjectVerse(
      toHistoryEntry(nextVerse),
      false,
      selectedBook ? { bookId: selectedBook.id, chapter: selectedChapter } : undefined,
    );

    const nextButton = verseListRef.current?.querySelector<HTMLButtonElement>(
      `[data-verse-number="${nextVerse.number}"]`,
    );
    if (nextButton) {
      nextButton.focus();
      nextButton.scrollIntoView({ block: 'nearest' });
    }
  };

  return (
    <div role="tabpanel" aria-label="Bíblia" className="flex-1 flex flex-col gap-1.5 min-h-0 pt-2">
      <SearchToolbar
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Buscar por texto — ex. haja luz, princípio..."
        ariaLabel="Referência ou texto bíblico"
        searchButtonLabel="Buscar versículo"
        rightActions={
          <div className="bg-(--bg-input) border border-(--border-subtle) rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 shrink-0">
            <BookOpen className="w-3.5 h-3.5 text-(--accent-primary) shrink-0" aria-hidden="true" />
            <select
              value={activeVersion}
              onChange={(event) => onChangeVersion(event.target.value)}
              aria-label="Versão da Bíblia"
              disabled={availableVersions.length === 0}
              className="bg-transparent text-xs font-semibold text-(--text-primary) focus:outline-none cursor-pointer"
            >
              {availableVersions.length > 0 ? (
                availableVersions.map((version) => (
                  <option
                    key={version.code}
                    value={version.code}
                    title={version.name}
                    className="bg-(--bg-panel)"
                  >
                    {version.code}
                  </option>
                ))
              ) : (
                <option value="" className="bg-(--bg-panel)">
                  Sem versão
                </option>
              )}
            </select>
          </div>
        }
      />

      <div className="flex-1 grid grid-cols-[135px_72px_minmax(0,1fr)] xl:grid-cols-[165px_88px_minmax(0,1fr)] 2xl:grid-cols-[200px_104px_minmax(0,1fr)] gap-2 min-h-0">
        <SelectableList
          title="Livro"
          items={books}
          selectedKey={selectedBook?.name ?? ''}
          getKey={(book) => book.name}
          renderLabel={(book) => book.name}
          onSelect={(book) => {
            setSelectedBookName(book.name);
            setSelectedChapter(1);
            setSearchTerm('');
          }}
        />

        <SelectableList
          title="Capítulo"
          items={chapterNumbers}
          selectedKey={selectedChapter}
          getKey={(chapter) => chapter}
          renderLabel={(chapter) => chapter}
          onSelect={(chapter) => {
            setSelectedChapter(chapter);
            setSearchTerm('');
          }}
          centered
        />

        <div className="flex flex-col gap-2 min-h-0">
          <Panel className="flex-1 min-h-0">
            <PanelHeader
              title="Versículo"
              className="py-1.5"
              rightSlot={
                <div className="flex items-center gap-1.5">
                  <IconButton
                    variant="default"
                    disabled={!activeVerseItem}
                    label="Adicionar versículo ao roteiro"
                    onClick={() => {
                      if (activeVerseItem) {
                        onAddToSchedule(toHistoryEntry(activeVerseItem));
                      }
                    }}
                  >
                    <ListPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    variant="accent"
                    disabled={!activeVerseItem}
                    label="Projetar versículo selecionado"
                    onClick={() => {
                      if (activeVerseItem) {
                        onProjectVerse(
                          toHistoryEntry(activeVerseItem),
                          true,
                          selectedBook
                            ? { bookId: selectedBook.id, chapter: selectedChapter }
                            : undefined,
                        );
                      }
                    }}
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                  </IconButton>
                </div>
              }
            />

            <ul
              ref={verseListRef}
              onKeyDown={handleVerseListKeyDown}
              className="flex-1 overflow-y-auto custom-scrollbar p-1.5 space-y-1"
              role="listbox"
              aria-label="Versículos"
            >
              {verses.length > 0 ? (
                verses.map((verse) => {
                  const isSelected = verse.number === selectedVerseNumber;

                  return (
                    <li key={`${verse.number}-${verse.text.slice(0, 12)}`} role="presentation">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-verse-number={verse.number}
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() =>
                          onProjectVerse(
                            toHistoryEntry(verse),
                            true,
                            selectedBook
                              ? { bookId: selectedBook.id, chapter: selectedChapter }
                              : undefined,
                          )
                        }
                        className={`w-full text-left px-2.5 py-1.5 rounded-md flex items-start justify-between gap-3 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--accent-primary) ${
                          isSelected
                            ? 'bg-(--bg-verse-selected) border border-(--border-selected) text-(--accent-verse-text)'
                            : 'border border-transparent text-(--text-primary) hover:bg-(--bg-control-subtle)'
                        }`}
                      >
                        <span className="text-[13px] leading-snug">
                          <span
                            className={
                              isSelected
                                ? 'font-bold text-(--accent-primary-text)'
                                : 'font-medium text-(--text-secondary)'
                            }
                          >
                            {verse.number}.
                          </span>{' '}
                          {verse.text}
                        </span>

                        <span className="text-[10px] text-(--text-muted) shrink-0 pt-0.5 tabular-nums">
                          ↔ {verse.metricBadge}
                        </span>
                      </button>
                    </li>
                  );
                })
              ) : (
                <li className="py-6 text-center text-xs text-(--text-muted)">
                  Nenhuma Bíblia ou versículo cadastrado no sistema ainda.
                </li>
              )}
            </ul>
          </Panel>

          <Panel className={isHistoryOpen ? 'h-32 xl:h-40 2xl:h-48 shrink-0' : 'shrink-0'}>
            <div className="px-3 py-1.5 border-b border-(--border-subtle) flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                aria-expanded={isHistoryOpen}
                onClick={() => setIsHistoryOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-(--text-secondary) hover:text-(--text-primary) cursor-pointer transition-colors duration-150"
              >
                {isHistoryOpen ? (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Histórico</span>
                {history.length > 0 ? (
                  <span className="text-[10px] text-(--text-muted) tabular-nums">
                    ({history.length})
                  </span>
                ) : null}
              </button>
            </div>

            {isHistoryOpen ? (
              <ul
                className="flex-1 overflow-y-auto custom-scrollbar p-1.5 space-y-1"
                aria-label="Histórico de versículos"
              >
                {history.length > 0 ? (
                  history.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-md flex items-center justify-between gap-2 px-2 py-1 hover:bg-(--bg-control-subtle) transition-colors duration-150"
                    >
                      <button
                        type="button"
                        onClick={() => onProjectVerse(entry, false)}
                        className="flex-1 min-w-0 text-left text-xs cursor-pointer flex items-baseline gap-2"
                      >
                        <span className="font-semibold text-(--accent-primary-text) shrink-0">
                          {entry.reference}
                        </span>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-(--bg-pill) text-(--text-muted) shrink-0">
                          {entry.version}
                        </span>
                        <span className="text-(--text-secondary) truncate">{entry.text}</span>
                      </button>

                      <IconButton
                        variant="danger"
                        label={`Remover ${entry.reference} do histórico`}
                        onClick={() => onRemoveHistoryItem(entry.id)}
                        className="h-6 w-6 shrink-0"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </IconButton>
                    </li>
                  ))
                ) : (
                  <li className="h-full flex items-center justify-center py-4 text-[11px] text-(--text-muted)">
                    Clique em um versículo acima para registrar no histórico.
                  </li>
                )}
              </ul>
            ) : null}
          </Panel>
        </div>
      </div>
    </div>
  );
}
