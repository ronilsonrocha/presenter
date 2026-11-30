import { BookOpen, ChevronDown, ChevronRight, ListPlus, Monitor, Trash2 } from 'lucide-react';
import { type KeyboardEvent, useRef, useState } from 'react';
import { ALL_BIBLE_VERSIONS } from '../../data/initialMedia';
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

const BIBLE_BOOKS: readonly string[] = [
  'Gênesis',
  'Êxodo',
  'Levítico',
  'Números',
  'Deuteronômio',
  'Josué',
  'Juízes',
  'Rute',
  '1 Samuel',
  '2 Samuel',
  '1 Reis',
  '2 Reis',
  '1 Crônicas',
  '2 Crônicas',
  'Esdras',
  'Neemias',
];

const CHAPTER_NUMBERS: readonly number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
];

const GENESIS_CHAPTER_ONE_VERSES: readonly BibleVerseItem[] = [
  {
    number: 1,
    text: 'NO princípio criou Deus os céus e a terra.',
    metricBadge: 16,
  },
  {
    number: 2,
    text: 'E a terra era sem forma e vazia; e havia trevas sobre a face do abismo; e o Espírito de Deus se movia sobre a face das águas.',
    metricBadge: 8,
  },
  {
    number: 3,
    text: 'E disse Deus: Haja luz; e houve luz.',
    metricBadge: 16,
  },
  {
    number: 4,
    text: 'E viu Deus que era boa a luz; e fez Deus separação entre a luz e as trevas.',
    metricBadge: 2,
  },
  {
    number: 5,
    text: 'E Deus chamou à luz Dia; e às trevas chamou Noite. E foi a tarde e a manhã, o dia primeiro.',
    metricBadge: 8,
  },
  {
    number: 6,
    text: 'E disse Deus: Haja uma expansão no meio das águas, e haja separação entre águas e águas.',
    metricBadge: 16,
  },
  {
    number: 7,
    text: 'E fez Deus a expansão, e fez separação entre as águas que estavam debaixo da expansão e as águas que estavam sobre a expansão; e assim foi.',
    metricBadge: 7,
  },
  {
    number: 8,
    text: 'E chamou Deus à expansão Céus, e foi a tarde e a manhã, o dia segundo.',
    metricBadge: 16,
  },
  {
    number: 9,
    text: 'E disse Deus: Ajuntem-se as águas debaixo dos céus num lugar; e apareça a porção seca; e assim foi.',
    metricBadge: 16,
  },
];

interface BibleBrowserProps {
  selectedVerseNumber: number;
  selectedVersion: BibleVersionCode;
  availableVersions?: readonly BibleVersionOption[];
  history: readonly BibleHistoryEntry[];
  onChangeVersion: (version: BibleVersionCode) => void;
  onProjectVerse: (entry: BibleHistoryEntry, recordHistory: boolean) => void;
  onAddToSchedule: (entry: BibleHistoryEntry) => void;
  onRemoveHistoryItem: (entryId: string) => void;
}

/**
 * Área principal da aba "Bíblia".
 * Inclui busca, seletor de versão bíblica, colunas Livro/Capítulo/Versículo
 * (com navegação por setas ↑/↓ e projeção imediata ao clicar) e Histórico retrátil.
 */
export function BibleBrowser({
  selectedVerseNumber,
  selectedVersion,
  availableVersions,
  history,
  onChangeVersion,
  onProjectVerse,
  onAddToSchedule,
  onRemoveHistoryItem,
}: BibleBrowserProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);
  const verseListRef = useRef<HTMLUListElement>(null);
  const selectedBook = 'Gênesis';
  const selectedChapter = 1;

  const visibleVersions = availableVersions?.length ? availableVersions : ALL_BIBLE_VERSIONS;
  const activeVersion = visibleVersions.some((v) => v.code === selectedVersion)
    ? selectedVersion
    : (visibleVersions[0]?.code ?? selectedVersion);

  const activeVerseItem =
    GENESIS_CHAPTER_ONE_VERSES.find((verse) => verse.number === selectedVerseNumber) ??
    GENESIS_CHAPTER_ONE_VERSES[0];

  const toHistoryEntry = (verse: BibleVerseItem): BibleHistoryEntry => ({
    id: `${selectedBook}-${selectedChapter}-${verse.number}-${activeVersion}`,
    reference: `${selectedBook} ${selectedChapter}:${verse.number}`,
    version: activeVersion,
    verseNumber: verse.number,
    text: verse.text,
  });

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
    const currentIndex = GENESIS_CHAPTER_ONE_VERSES.findIndex(
      (verse) => verse.number === currentVerseNumber,
    );
    if (currentIndex === -1) {
      return;
    }

    const nextIndex = event.key === 'ArrowDown' ? currentIndex + 1 : currentIndex - 1;
    if (nextIndex < 0 || nextIndex >= GENESIS_CHAPTER_ONE_VERSES.length) {
      return;
    }

    const nextVerse = GENESIS_CHAPTER_ONE_VERSES[nextIndex];
    event.preventDefault();
    onProjectVerse(toHistoryEntry(nextVerse), false);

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
      {/* Barra superior de busca bíblica + seletor de versão */}
      <SearchToolbar
        value=""
        readOnly
        placeholder="Referência ou texto — ex. João 3:16, Mat 1 o..."
        ariaLabel="Referência ou texto bíblico"
        searchButtonLabel="Buscar versículo"
        rightActions={
          <div className="bg-(--bg-input) border border-(--border-subtle) rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 shrink-0">
            <BookOpen className="w-3.5 h-3.5 text-(--accent-primary) shrink-0" aria-hidden="true" />
            <select
              value={activeVersion}
              onChange={(event) => onChangeVersion(event.target.value)}
              aria-label="Versão da Bíblia"
              className="bg-transparent text-xs font-semibold text-(--text-primary) focus:outline-none cursor-pointer"
            >
              {visibleVersions.map((version) => (
                <option
                  key={version.code}
                  value={version.code}
                  title={version.name}
                  className="bg-(--bg-panel)"
                >
                  {version.code}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Navegação em 3 colunas responsivas para notebooks 14" até monitores grandes */}
      <div className="flex-1 grid grid-cols-[135px_72px_minmax(0,1fr)] xl:grid-cols-[165px_88px_minmax(0,1fr)] 2xl:grid-cols-[200px_104px_minmax(0,1fr)] gap-2 min-h-0">
        <SelectableList
          title="Livro"
          items={BIBLE_BOOKS}
          selectedKey={selectedBook}
          getKey={(book) => book}
          renderLabel={(book) => book}
        />

        <SelectableList
          title="Capítulo"
          items={CHAPTER_NUMBERS}
          selectedKey={selectedChapter}
          getKey={(chapter) => chapter}
          renderLabel={(chapter) => chapter}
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
                    label="Adicionar versículo ao roteiro"
                    onClick={() => onAddToSchedule(toHistoryEntry(activeVerseItem))}
                  >
                    <ListPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    variant="accent"
                    label="Projetar versículo selecionado"
                    onClick={() => onProjectVerse(toHistoryEntry(activeVerseItem), true)}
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
              {GENESIS_CHAPTER_ONE_VERSES.map((verse) => {
                const isSelected = verse.number === selectedVerseNumber;

                return (
                  <li key={verse.number} role="presentation">
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-verse-number={verse.number}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => onProjectVerse(toHistoryEntry(verse), true)}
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
              })}
            </ul>
          </Panel>

          {/* Painel retrátil de Histórico de versículos */}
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
                        onClick={() => onProjectVerse(entry, true)}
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
