import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  FileText,
  Layers,
  Pencil,
  Search,
  Sparkles,
  StickyNote,
  Tag,
  Trash2,
} from 'lucide-react';
import { ANNOTATION_COLORS } from '../components/PdfSourceViewer';
import { useStudy } from '../context/StudyContext';
import type { AnnotationColor } from '../types/study';

type NotesTab = 'anotacoes' | 'marcadores';
type SortOrder = 'recentes' | 'antigas' | 'pagina' | 'documento';

export const MinhasAnotacoesView: React.FC = () => {
  const {
    state,
    pdfAnnotations,
    pdfBookmarks,
    updatePdfAnnotation,
    deletePdfAnnotation,
    togglePdfBookmark,
    updatePdfBookmark,
    openPdfDocument,
    addFlashcard,
    askFluctuateFromSelection,
    setActiveSection,
  } = useStudy();

  const [tab, setTab] = useState<NotesTab>('anotacoes');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('todas');
  const [lessonFilter, setLessonFilter] = useState<string>('todas');
  const [documentFilter, setDocumentFilter] = useState<string>('todos');
  const [colorFilter, setColorFilter] = useState<AnnotationColor | 'todas'>('todas');
  const [tagFilter, setTagFilter] = useState<string>('todas');
  const [sortBy, setSortBy] = useState<SortOrder>('recentes');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [editTagsText, setEditTagsText] = useState('');
  const [editColor, setEditColor] = useState<AnnotationColor>('amarelo');

  const [editingBookmarkId, setEditingBookmarkId] = useState<string | null>(null);
  const [editBookmarkLabel, setEditBookmarkLabel] = useState('');

  const subjectById = useMemo(
    () => new Map(state.subjects.map((s) => [s.id, s])),
    [state.subjects]
  );
  const lessonById = useMemo(
    () => new Map(state.lessons.map((l) => [l.id, l])),
    [state.lessons]
  );

  const uniqueDocuments = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of pdfAnnotations) {
      map.set(a.documentId, a.fileName);
    }
    for (const b of pdfBookmarks) {
      map.set(b.documentId, b.fileName);
    }
    return Array.from(map.entries());
  }, [pdfAnnotations, pdfBookmarks]);

  const uniqueTags = useMemo(() => {
    const set = new Set<string>();
    for (const a of pdfAnnotations) {
      for (const t of a.tags) set.add(t);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [pdfAnnotations]);

  const filteredAnnotations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = pdfAnnotations.filter((ann) => {
      if (subjectFilter !== 'todas' && ann.subjectId !== subjectFilter) return false;
      if (lessonFilter !== 'todas' && ann.lessonId !== lessonFilter) return false;
      if (documentFilter !== 'todos' && ann.documentId !== documentFilter) return false;
      if (colorFilter !== 'todas' && ann.color !== colorFilter) return false;
      if (tagFilter !== 'todas' && !ann.tags.includes(tagFilter)) return false;
      if (q) {
        const hay = [
          ann.quoteText,
          ann.noteText,
          ann.fileName,
          ann.chapterLabel ?? '',
          ann.tags.join(' '),
          `p. ${ann.pageNumber}`,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'antigas') return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === 'pagina') {
        const docCmp = a.fileName.localeCompare(b.fileName, 'pt-BR');
        return docCmp !== 0 ? docCmp : a.pageNumber - b.pageNumber;
      }
      if (sortBy === 'documento') return a.fileName.localeCompare(b.fileName, 'pt-BR');
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [
    pdfAnnotations,
    search,
    subjectFilter,
    lessonFilter,
    documentFilter,
    colorFilter,
    tagFilter,
    sortBy,
  ]);

  const filteredBookmarks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pdfBookmarks
      .filter((bm) => {
        if (subjectFilter !== 'todas' && bm.subjectId !== subjectFilter) return false;
        if (documentFilter !== 'todos' && bm.documentId !== documentFilter) return false;
        if (q) {
          const hay = `${bm.label} ${bm.fileName} p. ${bm.pageNumber}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [pdfBookmarks, search, subjectFilter, documentFilter]);

  const startEdit = (ann: (typeof pdfAnnotations)[number]) => {
    setEditingId(ann.id);
    setEditNoteText(ann.noteText);
    setEditTagsText(ann.tags.join(', '));
    setEditColor(ann.color);
  };

  const saveEdit = (id: string) => {
    const parsedTags = editTagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    updatePdfAnnotation(id, {
      noteText: editNoteText.trim(),
      tags: parsedTags,
      color: editColor,
    });
    setEditingId(null);
  };

  const clearFilters = () => {
    setSearch('');
    setSubjectFilter('todas');
    setLessonFilter('todas');
    setDocumentFilter('todos');
    setColorFilter('todas');
    setTagFilter('todas');
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    subjectFilter !== 'todas' ||
    lessonFilter !== 'todas' ||
    documentFilter !== 'todos' ||
    colorFilter !== 'todas' ||
    tagFilter !== 'todas';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Minhas anotações</h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Caderno pessoal de destaques, sublinhados, notas e páginas marcadas nos seus PDFs originais — salvo separadamente sem alterar o Google Drive.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums">
          <span>{pdfAnnotations.length} marcações</span>
          <span aria-hidden="true">·</span>
          <span>{pdfBookmarks.length} páginas marcadas</span>
        </div>
      </div>

      {/* Tabs + Search + Filters Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-[#F3F4F9] dark:bg-[#222536] p-1">
            <button
              type="button"
              onClick={() => setTab('anotacoes')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                tab === 'anotacoes'
                  ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                  : 'text-[#697386] dark:text-[#A1A8BD]'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" />
              <span>Anotações e destaques ({pdfAnnotations.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('marcadores')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                tab === 'marcadores'
                  ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                  : 'text-[#697386] dark:text-[#A1A8BD]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Páginas marcadas ({pdfBookmarks.length})</span>
            </button>
          </div>

          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#697386] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por trecho, nota, documento, página ou tag..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            />
          </div>
        </div>

        {/* Multi-axis filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            aria-label="Filtrar por disciplina"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          >
            <option value="todas">Todas as disciplinas</option>
            {state.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por aula"
            value={lessonFilter}
            onChange={(e) => setLessonFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          >
            <option value="todas">Todas as aulas</option>
            {state.lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por documento original"
            value={documentFilter}
            onChange={(e) => setDocumentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          >
            <option value="todos">Todos os documentos</option>
            {uniqueDocuments.map(([docId, name]) => (
              <option key={docId} value={docId}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por tag"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          >
            <option value="todas">Todas as tags</option>
            {uniqueTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>

          <select
            aria-label="Ordenar anotações"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOrder)}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          >
            <option value="recentes">Mais recentes primeiro</option>
            <option value="antigas">Mais antigas primeiro</option>
            <option value="pagina">Por documento e página</option>
            <option value="documento">Por nome do documento</option>
          </select>
        </div>

        {/* Color Filter Swatches */}
        {tab === 'anotacoes' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#697386] dark:text-[#A1A8BD]">Cor:</span>
              <button
                type="button"
                onClick={() => setColorFilter('todas')}
                className={`px-2.5 py-1 rounded-lg border text-xs ${
                  colorFilter === 'todas'
                    ? 'bg-[#252638] text-white border-[#252638] dark:bg-[#9674C4] dark:border-[#9674C4]'
                    : 'border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
                }`}
              >
                Todas
              </button>
              {(Object.keys(ANNOTATION_COLORS) as AnnotationColor[]).map((colorKey) => {
                const cfg = ANNOTATION_COLORS[colorKey];
                const active = colorFilter === colorKey;
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => setColorFilter(active ? 'todas' : colorKey)}
                    className={`px-2.5 py-1 rounded-lg border text-xs inline-flex items-center gap-1.5 ${
                      active
                        ? 'border-[#252638] dark:border-white font-semibold'
                        : 'border-[#E5E7F0] dark:border-[#2C3044] text-[#4A5268] dark:text-[#C8CEE0]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/15"
                      style={{ backgroundColor: cfg.swatch }}
                    />
                    <span>{cfg.label}</span>
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content List: Annotations */}
      {tab === 'anotacoes' && (
        <div className="space-y-3">
          {filteredAnnotations.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-8 text-center space-y-3">
              <StickyNote className="w-8 h-8 text-[#9674C4] mx-auto" />
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="text-base font-semibold">
                  {pdfAnnotations.length === 0
                    ? 'Seu caderno de anotações está pronto'
                    : 'Nenhuma anotação corresponde aos filtros atuais'}
                </h2>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
                  {pdfAnnotations.length === 0
                    ? 'Abra qualquer PDF na Biblioteca ou clique em uma referência de fonte dentro das aulas para selecionar trechos, destacar em 5 cores, sublinhar e salvar suas notas pessoais aqui.'
                    : 'Ajuste os filtros acima ou limpe a busca para visualizar suas outras marcações.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveSection('biblioteca')}
                  className="px-4 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-medium"
                >
                  Ir para a Biblioteca
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('trilha')}
                  className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
                >
                  Ir para a Trilha de estudos
                </button>
              </div>
            </div>
          ) : (
            filteredAnnotations.map((ann) => {
              const cfg = ANNOTATION_COLORS[ann.color];
              const subject = ann.subjectId ? subjectById.get(ann.subjectId) : undefined;
              const lesson = ann.lessonId ? lessonById.get(ann.lessonId) : undefined;
              const isEditing = editingId === ann.id;
              const dateLabel = new Date(ann.createdAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });

              return (
                <article
                  key={ann.id}
                  className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${cfg.cardTint}`}
                >
                  {/* Clean unboxed metadata header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: cfg.swatch }}
                      />
                      <span className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                        {ann.fileName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums font-medium">
                        PDF p. {ann.pageNumber}
                        {ann.printedPageNumber ? ` (impresso p. ${ann.printedPageNumber})` : ''}
                      </span>
                      {subject && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{subject.shortName}</span>
                        </>
                      )}
                      {lesson && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[200px]">{lesson.title}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{dateLabel}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openPdfDocument({
                          documentId: ann.documentId,
                          driveFileId: ann.driveFileId,
                          fileName: ann.fileName,
                          pageNumber: ann.pageNumber,
                          printedPageNumber: ann.printedPageNumber,
                          chapterOrSection: ann.chapterLabel,
                          subjectId: ann.subjectId,
                          lessonId: ann.lessonId,
                          chapterId: ann.chapterId,
                          chapterLabel: ann.chapterLabel,
                          highlightAnnotationId: ann.id,
                          highlightQuote: ann.quoteText,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium text-[#4C3575] dark:text-[#D5C3F5] hover:border-[#9674C4] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Abrir no PDF (p. {ann.pageNumber})</span>
                    </button>
                  </div>

                  {/* Highlighted passage quote */}
                  <blockquote
                    className={`font-reading text-sm leading-relaxed text-[#252638] dark:text-[#F1F2F8] bg-white/75 dark:bg-[#1A1C28]/80 rounded-xl p-3.5 border border-black/5 dark:border-white/5 ${
                      ann.style === 'underline' ? 'underline decoration-2 underline-offset-4' : ''
                    }`}
                  >
                    “{ann.quoteText}”
                  </blockquote>

                  {/* Personal note or editor */}
                  {isEditing ? (
                    <div className="space-y-2.5 bg-white/85 dark:bg-[#1A1C28] rounded-xl p-3.5 border border-[#E5E7F0] dark:border-[#2C3044]">
                      <textarea
                        rows={2}
                        value={editNoteText}
                        onChange={(e) => setEditNoteText(e.target.value)}
                        placeholder="Escreva sua nota pessoal sobre este trecho..."
                        className="w-full px-3 py-2 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {(Object.keys(ANNOTATION_COLORS) as AnnotationColor[]).map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setEditColor(c)}
                              className={`w-5 h-5 rounded-full border-2 ${
                                editColor === c
                                  ? 'border-[#252638] dark:border-white scale-110'
                                  : 'border-black/15'
                              }`}
                              style={{ backgroundColor: ANNOTATION_COLORS[c].swatch }}
                            />
                          ))}
                          <input
                            type="text"
                            value={editTagsText}
                            onChange={(e) => setEditTagsText(e.target.value)}
                            placeholder="Tags separadas por vírgula"
                            className="ml-2 px-2.5 py-1 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs text-[#697386]"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEdit(ann.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#9674C4] text-white text-xs font-medium"
                          >
                            Salvar alterações
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    ann.noteText && (
                      <p className="text-sm text-[#252638] dark:text-[#E8EAF2] leading-relaxed">
                        <span className="font-semibold text-xs text-[#697386] dark:text-[#A1A8BD] mr-1.5">
                          Nota:
                        </span>
                        {ann.noteText}
                      </p>
                    )
                  )}

                  {/* Footer Actions + Tags */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-[#697386] dark:text-[#A1A8BD]">
                      {ann.chapterLabel && <span>{ann.chapterLabel}</span>}
                      {ann.tags.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          {ann.tags.map((t) => `#${t}`).join(' ')}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[#4A5268] dark:text-[#C8CEE0]">
                      <button
                        type="button"
                        onClick={() =>
                          askFluctuateFromSelection(
                            ann.quoteText,
                            `${ann.fileName} · p. ${ann.pageNumber}`
                          )
                        }
                        className="inline-flex items-center gap-1 hover:text-[#7B58AD] dark:hover:text-[#C5AEED]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Fluctuate</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          addFlashcard({
                            subjectId: ann.subjectId ?? 'regimento-interno',
                            lessonId: ann.lessonId,
                            type: 'aberta',
                            front: `Explique o trecho (${ann.fileName}, p. ${ann.pageNumber}): "${ann.quoteText.slice(0, 180)}"`,
                            back: ann.noteText || ann.quoteText,
                            hint: `${ann.fileName} · p. ${ann.pageNumber}`,
                            tags: ['Anotacao_PDF', ...ann.tags],
                          })
                        }
                        className="inline-flex items-center gap-1 hover:text-[#1D6B4A] dark:hover:text-[#9CE0BE]"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Criar flashcard</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(ann)}
                        className="inline-flex items-center gap-1 hover:text-[#252638] dark:hover:text-white"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => deletePdfAnnotation(ann.id)}
                        className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Content List: Bookmarked Pages */}
      {tab === 'marcadores' && (
        <div className="space-y-3">
          {filteredBookmarks.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-8 text-center space-y-2">
              <Bookmark className="w-7 h-7 text-[#9674C4] mx-auto" />
              <p className="text-sm font-semibold">Nenhuma página marcada ainda</p>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD] max-w-md mx-auto">
                Use o botão de marcador na barra superior do leitor de PDF para salvar páginas importantes para revisão rápida.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredBookmarks.map((bm) => {
                const subject = bm.subjectId ? subjectById.get(bm.subjectId) : undefined;
                const isEditing = editingBookmarkId === bm.id;
                return (
                  <div
                    key={bm.id}
                    className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editBookmarkLabel}
                              onChange={(e) => setEditBookmarkLabel(e.target.value)}
                              className="flex-1 px-2.5 py-1 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                updatePdfBookmark(bm.id, editBookmarkLabel);
                                setEditingBookmarkId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#9674C4] text-white text-xs"
                            >
                              Salvar
                            </button>
                          </div>
                        ) : (
                          <p className="text-sm font-semibold truncate">{bm.label}</p>
                        )}
                        <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5 truncate">
                          {bm.fileName} · p. {bm.pageNumber}
                          {subject ? ` · ${subject.shortName}` : ''}
                        </p>
                      </div>
                      <Bookmark className="w-4 h-4 text-[#C28E2C] shrink-0" />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          openPdfDocument({
                            documentId: bm.documentId,
                            driveFileId: bm.driveFileId,
                            fileName: bm.fileName,
                            pageNumber: bm.pageNumber,
                            subjectId: bm.subjectId,
                            lessonId: bm.lessonId,
                          })
                        }
                        className="inline-flex items-center gap-1 font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Abrir página {bm.pageNumber}</span>
                      </button>

                      <div className="flex items-center gap-3 text-[#697386] dark:text-[#A1A8BD]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBookmarkId(bm.id);
                            setEditBookmarkLabel(bm.label);
                          }}
                          className="hover:underline"
                        >
                          Renomear
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            togglePdfBookmark({
                              documentId: bm.documentId,
                              driveFileId: bm.driveFileId,
                              fileName: bm.fileName,
                              pageNumber: bm.pageNumber,
                            })
                          }
                          className="text-rose-600 dark:text-rose-400 hover:underline"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
