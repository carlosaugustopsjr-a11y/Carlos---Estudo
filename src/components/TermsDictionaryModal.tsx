import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookA,
  ChevronRight,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  PT_ALPHABET,
  buildMergedDictionaryForSubject,
  getDictionaryCountBySubject,
  getInitialLetter,
  normalizeTextForSearch,
  type DictionaryEntry,
} from '../data/termsDictionary';

export const TermsDictionaryControl: React.FC = () => {
  const { state } = useStudy();
  const [open, setOpen] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const letterHeaderRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const sortedSubjects = useMemo(
    () => [...state.subjects].sort((a, b) => a.priority - b.priority),
    [state.subjects]
  );

  const countsBySubject = useMemo(
    () => getDictionaryCountBySubject(state.lessons),
    [state.lessons]
  );

  const selectedSubject = useMemo(
    () => sortedSubjects.find((s) => s.id === selectedSubjectId) ?? null,
    [sortedSubjects, selectedSubjectId]
  );

  const subjectTerms = useMemo(() => {
    if (!selectedSubjectId) return [];
    return buildMergedDictionaryForSubject(selectedSubjectId, state.lessons);
  }, [selectedSubjectId, state.lessons]);

  const filteredSubjectTerms = useMemo(() => {
    const q = normalizeTextForSearch(searchQuery);
    if (!q) return subjectTerms;
    return subjectTerms.filter((item) => {
      const hay = normalizeTextForSearch(
        `${item.term} ${item.definition} ${item.legalBasis ?? ''} ${item.cebraspeTip ?? ''}`
      );
      return hay.includes(q);
    });
  }, [subjectTerms, searchQuery]);

  // Global search across all 12 subjects when on the subjects list view
  const globalSearchResults = useMemo(() => {
    const q = normalizeTextForSearch(globalSearchQuery);
    if (q.length < 2) return [];
    const results: Array<DictionaryEntry & { subjectName: string }> = [];
    for (const subj of sortedSubjects) {
      const terms = buildMergedDictionaryForSubject(subj.id, state.lessons);
      for (const t of terms) {
        const hay = normalizeTextForSearch(
          `${t.term} ${t.definition} ${t.legalBasis ?? ''}`
        );
        if (hay.includes(q)) {
          results.push({ ...t, subjectName: subj.shortName });
        }
      }
    }
    return results.sort((a, b) =>
      a.term.localeCompare(b.term, 'pt-BR', { sensitivity: 'base' })
    );
  }, [globalSearchQuery, sortedSubjects, state.lessons]);

  // Group filtered terms by initial letter A–Z
  const groupedByLetter = useMemo(() => {
    const groups: Record<string, DictionaryEntry[]> = {};
    for (const item of filteredSubjectTerms) {
      const letter = getInitialLetter(item.term);
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(item);
    }
    return groups;
  }, [filteredSubjectTerms]);

  const orderedLetters = useMemo(
    () =>
      Object.keys(groupedByLetter).sort((a, b) =>
        a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })
      ),
    [groupedByLetter]
  );

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setSearchQuery('');
    setActiveLetter(null);
    letterHeaderRefs.current = {};
  };

  const handleJumpToLetter = (letter: string) => {
    const target = letterHeaderRefs.current[letter];
    if (!target) return;
    setActiveLetter(letter);
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const totalTermsCount = useMemo(
    () => Object.values(countsBySubject).reduce((sum, n) => sum + n, 0),
    [countsBySubject]
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Dicionário de termos por disciplina (A–Z)"
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-[#4F5A70] dark:text-[#B9C5DA] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-[#F1F2F8] text-xs font-medium transition-colors whitespace-nowrap"
      >
        <BookA className="w-3.5 h-3.5 text-[#7B58AD] dark:text-[#C5AEED] shrink-0" />
        <span className="hidden sm:inline">Dicionário</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/45 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Dicionário de Termos"
            onClick={() => setOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl h-[86vh] max-h-[760px] rounded-3xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-2xl flex flex-col overflow-hidden"
            >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-3 shrink-0 bg-[#F8F9FC] dark:bg-[#151722]">
              <div className="flex items-center gap-2.5 min-w-0">
                {selectedSubject ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubjectId(null);
                      setSearchQuery('');
                      setActiveLetter(null);
                    }}
                    className="w-9 h-9 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] flex items-center justify-center text-[#4F5A70] dark:text-[#B9C5DA] hover:border-[#9674C4] hover:text-[#7B58AD] transition-colors shrink-0"
                    aria-label="Voltar ao rol das disciplinas"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-[#E9DFF8] dark:bg-[#2D2340] text-[#7B58AD] dark:text-[#C5AEED] flex items-center justify-center shrink-0">
                    <BookA className="w-4 h-4" />
                  </div>
                )}

                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-[#252638] dark:text-[#F1F2F8] truncate">
                    {selectedSubject
                      ? selectedSubject.name
                      : 'Dicionário de Termos'}
                  </h2>
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD] truncate">
                    {selectedSubject
                      ? `${filteredSubjectTerms.length} de ${subjectTerms.length} termo(s) em ordem alfabética`
                      : `${sortedSubjects.length} disciplinas · ${totalTermsCount} termos essenciais de prova`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar dicionário"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:bg-[#ECEEF5] dark:hover:bg-[#222536] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* VIEW 1: ROL DAS DISCIPLINAS */}
            {!selectedSubject ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* Global quick search across all subjects */}
                <div className="relative">
                  <Search className="w-4 h-4 text-[#697386] dark:text-[#A1A8BD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={globalSearchQuery}
                    onChange={(e) => setGlobalSearchQuery(e.target.value)}
                    placeholder="Buscar qualquer termo em todas as disciplinas..."
                    className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-sm text-[#252638] dark:text-[#F1F2F8] placeholder:text-[#8E96AD] focus:outline-none focus:border-[#9674C4]"
                  />
                  {globalSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setGlobalSearchQuery('')}
                      aria-label="Limpar busca"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#697386] hover:text-[#252638] dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {globalSearchQuery.trim().length >= 2 ? (
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-[#697386] dark:text-[#A1A8BD]">
                      {globalSearchResults.length} resultado(s) encontrado(s)
                    </p>
                    {globalSearchResults.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#E5E7F0] dark:border-[#2C3044] p-8 text-center text-sm text-[#697386] dark:text-[#A1A8BD]">
                        Nenhum termo encontrado para &ldquo;{globalSearchQuery}&rdquo;.
                      </div>
                    ) : (
                      globalSearchResults.map((entry) => (
                        <div
                          key={`${entry.subjectId}-${entry.id}`}
                          className="rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC]/70 dark:bg-[#151722] p-4 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
                              {entry.term}
                            </h3>
                            <button
                              type="button"
                              onClick={() => {
                                setGlobalSearchQuery('');
                                handleSelectSubject(entry.subjectId);
                              }}
                              className="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-[#E9DFF8] dark:bg-[#2D2340] text-[#5E3F91] dark:text-[#D5C0FA] hover:opacity-90"
                            >
                              {entry.subjectName}
                            </button>
                          </div>
                          <p className="text-xs sm:text-sm text-[#4F5A70] dark:text-[#C7CEE0] leading-relaxed">
                            {entry.definition}
                          </p>
                          {entry.legalBasis && (
                            <p className="text-[11px] font-mono text-[#7B58AD] dark:text-[#C5AEED]">
                              Base: {entry.legalBasis}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#697386] dark:text-[#A1A8BD] px-1">
                      Selecione uma disciplina para abrir o glossário de A a Z
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {sortedSubjects.map((subject) => {
                        const termCount = countsBySubject[subject.id] ?? 0;
                        return (
                          <button
                            key={subject.id}
                            type="button"
                            onClick={() => handleSelectSubject(subject.id)}
                            className="group rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#151722] hover:border-[#9674C4] hover:bg-[#F8F6FC] dark:hover:bg-[#211C30] p-3.5 text-left transition-all flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED] tabular-nums">
                                  {subject.code}
                                </span>
                                <span className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8] truncate">
                                  {subject.name}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-1">
                                {termCount} termo(s) organizados A–Z
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#8E96AD] group-hover:text-[#7B58AD] shrink-0 transition-transform group-hover:translate-x-0.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* VIEW 2: TERMOS DA DISCIPLINA + PESQUISA + RÉGUA ALFABÉTICA LATERAL A–Z */
              <div className="flex-1 min-h-0 flex flex-col">
                {/* Search bar inside subject */}
                <div className="px-5 py-3 border-b border-[#E5E7F0] dark:border-[#2C3044] shrink-0 bg-white dark:bg-[#1A1C28]">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#697386] dark:text-[#A1A8BD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Pesquisar em ${selectedSubject.shortName}...`}
                      className="w-full pl-10 pr-9 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-sm text-[#252638] dark:text-[#F1F2F8] placeholder:text-[#8E96AD] focus:outline-none focus:border-[#9674C4]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Limpar pesquisa"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#697386] hover:text-[#252638] dark:hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Body: Scrollable alphabetical list + Small right-side A-Z rail */}
                <div className="flex-1 min-h-0 flex relative overflow-hidden">
                  <div
                    ref={listContainerRef}
                    className="flex-1 overflow-y-auto px-5 py-4 space-y-5 scroll-smooth"
                  >
                    {orderedLetters.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#E5E7F0] dark:border-[#2C3044] p-10 text-center space-y-2">
                        <p className="text-sm font-medium text-[#252638] dark:text-[#F1F2F8]">
                          Nenhum termo encontrado nesta disciplina
                        </p>
                        <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                          Tente outra palavra-chave ou limpe o campo de busca.
                        </p>
                      </div>
                    ) : (
                      orderedLetters.map((letter) => {
                        const entries = groupedByLetter[letter];
                        return (
                          <div
                            key={letter}
                            ref={(el) => {
                              letterHeaderRefs.current[letter] = el;
                            }}
                            className="scroll-mt-3 space-y-2.5"
                          >
                            {/* Letter Section Header */}
                            <div className="flex items-center gap-2.5 sticky top-0 py-1 bg-white/95 dark:bg-[#1A1C28]/95 backdrop-blur-xs z-10">
                              <span className="w-7 h-7 rounded-lg bg-[#E9DFF8] dark:bg-[#2D2340] text-[#5E3F91] dark:text-[#D5C0FA] font-mono text-xs font-bold flex items-center justify-center">
                                {letter}
                              </span>
                              <div className="h-px flex-1 bg-[#ECEEF5] dark:bg-[#25283B]" />
                              <span className="text-[11px] font-mono text-[#8E96AD]">
                                {entries.length}
                              </span>
                            </div>

                            {/* Terms under this letter */}
                            <div className="space-y-2.5">
                              {entries.map((entry) => (
                                <article
                                  key={entry.id}
                                  className="rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC]/70 dark:bg-[#151722] p-4 space-y-2"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-sm sm:text-[15px] font-semibold text-[#252638] dark:text-[#F1F2F8]">
                                      {entry.term}
                                    </h3>
                                    {entry.source === 'aula' && (
                                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-[#D9F2E5] dark:bg-[#183029] text-[#1D5C3E] dark:text-[#98E2BD]">
                                        Extraído das suas aulas
                                      </span>
                                    )}
                                  </div>

                                  <p className="text-xs sm:text-sm text-[#3E475B] dark:text-[#CED4E3] leading-relaxed">
                                    {entry.definition}
                                  </p>

                                  {entry.legalBasis && (
                                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#7B58AD] dark:text-[#C5AEED]">
                                      <Scale className="w-3.5 h-3.5 shrink-0" />
                                      <span>{entry.legalBasis}</span>
                                    </div>
                                  )}

                                  {entry.cebraspeTip && (
                                    <div className="rounded-xl bg-[#F5E8BB]/50 dark:bg-[#332B19]/70 border border-[#E4D191]/70 dark:border-[#574828] px-3 py-2 text-xs text-[#5B4716] dark:text-[#F0D890] flex items-start gap-2">
                                      <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                      <span>
                                        <strong className="font-semibold">Atenção Cebraspe:</strong>{' '}
                                        {entry.cebraspeTip}
                                      </span>
                                    </div>
                                  )}
                                </article>
                              ))}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Small Right-Side A–Z Alphabet Quick-Jump Rail */}
                  <aside
                    aria-label="Índice alfabético rápido"
                    className="w-8 sm:w-9 shrink-0 border-l border-[#ECEEF5] dark:border-[#25283B] bg-[#F8F9FC]/80 dark:bg-[#141621] py-2 flex flex-col items-center justify-between select-none overflow-y-auto"
                  >
                    {PT_ALPHABET.map((letter) => {
                      const hasTerms = Boolean(groupedByLetter[letter]?.length);
                      const isActive = activeLetter === letter;
                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={!hasTerms}
                          onClick={() => handleJumpToLetter(letter)}
                          title={
                            hasTerms
                              ? `Ir para letra ${letter} (${groupedByLetter[letter].length})`
                              : `Sem termos com a letra ${letter}`
                          }
                          className={`w-6 h-5 sm:h-[22px] rounded-md text-[10px] font-mono font-semibold flex items-center justify-center transition-colors ${
                            isActive
                              ? 'bg-[#9674C4] text-white'
                              : hasTerms
                              ? 'text-[#5E3F91] dark:text-[#C5AEED] hover:bg-[#E9DFF8] dark:hover:bg-[#2D2340] cursor-pointer'
                              : 'text-[#C2C7D6] dark:text-[#3A4056] cursor-default'
                          }`}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </aside>
                </div>
              </div>
            )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
