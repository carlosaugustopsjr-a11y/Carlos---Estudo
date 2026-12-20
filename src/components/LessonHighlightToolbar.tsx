import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Highlighter,
  Layers,
  Loader2,
  Send,
  Sparkles,
  StickyNote,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import type { AnnotationColor, PdfAnnotation } from '../types/study';

export const LESSON_HIGHLIGHT_COLORS: Array<{
  id: AnnotationColor;
  label: string;
  swatch: string;
  ring: string;
}> = [
  { id: 'amarelo', label: 'Amarelo', swatch: '#FBE78B', ring: '#D9A700' },
  { id: 'lavanda', label: 'Lavanda', swatch: '#DFC9FA', ring: '#9674C4' },
  { id: 'azul', label: 'Azul', swatch: '#C3E1FA', ring: '#4C8EDB' },
  { id: 'verde', label: 'Verde', swatch: '#BBEAD2', ring: '#2E855E' },
  { id: 'rosa', label: 'Rosa', swatch: '#F8C9D8', ring: '#D65C82' },
];

export interface PendingTextSelection {
  quoteText: string;
  chapterId: string;
  chapterLabel: string;
  pageNumber: number;
  x: number;
  y: number;
  bottomY?: number;
}

interface AiPopupHistoryEntry {
  title: string;
  answer: string;
  disclaimer: string;
  cached?: boolean;
}

interface SelectionToolbarProps {
  selection: PendingTextSelection | null;
  lessonTitle?: string;
  onHighlight: (params: {
    color: AnnotationColor;
    style: 'highlight' | 'underline';
    noteText: string;
  }) => void;
  onCreateFlashcard?: (quoteText: string, answerText: string) => void;
  onClose: () => void;
}

const inlineAiCache = new Map<string, { answer: string; disclaimer: string }>();

export const LessonSelectionToolbar: React.FC<SelectionToolbarProps> = ({
  selection,
  lessonTitle,
  onHighlight,
  onCreateFlashcard,
  onClose,
}) => {
  const [style, setStyle] = useState<'highlight' | 'underline'>('highlight');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [selectedColor, setSelectedColor] = useState<AnnotationColor>('amarelo');

  // Inline "Pesquisar na IA" popup state (opens right above selection without leaving page)
  const [aiPopupOpen, setAiPopupOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiHistory, setAiHistory] = useState<AiPopupHistoryEntry[]>([]);
  const [followUpInput, setFollowUpInput] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setShowNoteInput(false);
    setNoteText('');
    setAiPopupOpen(false);
    setAiLoading(false);
    setAiError(null);
    setAiHistory([]);
    setFollowUpInput('');
    abortRef.current?.abort();
  }, [selection?.quoteText]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!selection || typeof document === 'undefined') return null;

  const runInlineAiSearch = async (
    action: 'pesquisar' | 'exemplo' | 'pegadinha' | 'simples' | 'pergunta',
    title: string,
    followUpQuestion?: string
  ) => {
    setAiPopupOpen(true);
    setShowNoteInput(false);
    setAiError(null);

    const cacheKey = `${action}::${selection.quoteText.toLowerCase()}::${(
      followUpQuestion ?? ''
    ).toLowerCase()}`;
    const hit = inlineAiCache.get(cacheKey);
    if (hit) {
      setAiHistory((prev) => [...prev, { title, ...hit, cached: true }]);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 28_000);

    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/fluctuate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          excerpt: selection.quoteText,
          action,
          lessonTitle: lessonTitle || selection.chapterLabel,
          followUpQuestion,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json().catch(() => ({}))
        : {};
      if (!res.ok || !data.answer) {
        setAiError(
          (data as { error?: string }).error ||
            'Não consegui pesquisar agora. Clique para tentar novamente.'
        );
        return;
      }
      const result = {
        answer: data.answer as string,
        disclaimer:
          (data.disclaimer as string) ||
          'Prof. Caio Mendes (IA didática) · Confirme artigos literais no PDF oficial.',
      };
      inlineAiCache.set(cacheKey, result);
      setAiHistory((prev) => [
        ...prev,
        { title, ...result, cached: Boolean(data.cached) },
      ]);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setAiError(
        isAbort
          ? 'A pesquisa demorou demais. Toque em tentar novamente.'
          : 'Sem conexão com a IA no momento. Verifique sua internet e tente novamente.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setAiLoading(false);
    }
  };

  const handleBack = () => {
    setAiError(null);
    if (aiHistory.length > 1) {
      setAiHistory((prev) => prev.slice(0, -1));
    } else {
      abortRef.current?.abort();
      setAiLoading(false);
      setAiPopupOpen(false);
      setAiHistory([]);
    }
  };

  const handleExit = () => {
    abortRef.current?.abort();
    window.getSelection()?.removeAllRanges();
    onClose();
  };

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const isMobile = vw < 640;

  // Inline AI Search Popup (opens right above the selected phrase — or cleanly positioned on iPhone)
  if (aiPopupOpen) {
    const currentEntry = aiHistory[aiHistory.length - 1];
    const popupWidth = isMobile ? Math.min(vw - 20, 410) : 420;
    const clampedX = Math.max(
      popupWidth / 2 + 10,
      Math.min(vw - popupWidth / 2 - 10, selection.x)
    );
    const hasRoomAbove = selection.y > 320;
    const anchorTop = hasRoomAbove
      ? Math.max(16, selection.y - 12)
      : Math.min(vh - 20, (selection.bottomY ?? selection.y + 26) + 12);

    const desktopPositionStyle: React.CSSProperties = isMobile
      ? {
          left: '50%',
          top: hasRoomAbove
            ? `${Math.max(14, Math.min(selection.y - 10, vh * 0.72))}px`
            : `${Math.max(68, Math.min((selection.bottomY ?? selection.y + 28) + 10, vh * 0.45))}px`,
          transform: hasRoomAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
          width: `${popupWidth}px`,
        }
      : {
          left: `${clampedX}px`,
          top: `${anchorTop}px`,
          transform: hasRoomAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
          width: `${popupWidth}px`,
        };

    return createPortal(
      <div
        data-lesson-highlight-ui="true"
        role="dialog"
        aria-label="Pesquisa rápida na IA — Prof. Caio Mendes"
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        style={desktopPositionStyle}
        className="fixed z-[75] max-h-[72dvh] flex flex-col rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#C9B3EC] dark:border-[#49376B] shadow-2xl overflow-hidden"
      >
        {/* Top Bar with explicit Voltar & Sair buttons */}
        <div className="px-3.5 py-2.5 border-b border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#141622] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[#5B3A91] dark:text-[#D5C2F7] hover:bg-[#E9DFF8]/60 dark:hover:bg-[#2D2340] transition-colors min-h-[34px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Voltar</span>
          </button>

          <span className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8] inline-flex items-center gap-1.5 truncate">
            <Sparkles className="w-3.5 h-3.5 text-[#9674C4] shrink-0" />
            <span className="truncate">Prof. Caio · IA</span>
          </span>

          <button
            type="button"
            onClick={handleExit}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[#697386] dark:text-[#A1A8BD] hover:bg-[#ECEEF5] dark:hover:bg-[#222536] hover:text-[#252638] dark:hover:text-white transition-colors min-h-[34px]"
          >
            <span>Sair</span>
            <X className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-4 overflow-y-auto overscroll-contain space-y-3">
          {/* Highlighted excerpt preview */}
          <div className="rounded-xl bg-[#E9DFF8]/45 dark:bg-[#261F38] border border-[#D5C3F0]/80 dark:border-[#3E325D] px-3 py-2">
            <p className="text-[11px] font-medium text-[#6E4EA0] dark:text-[#C5AEED]">
              Trecho selecionado
            </p>
            <p className="text-xs italic text-[#252638] dark:text-[#F1F2F8] line-clamp-2 mt-0.5">
              “{selection.quoteText}”
            </p>
          </div>

          {aiLoading && (
            <div className="py-6 flex flex-col items-center justify-center gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
              <Loader2 className="w-5 h-5 animate-spin text-[#9674C4]" />
              <span>Prof. Caio está explicando direto ao ponto…</span>
            </div>
          )}

          {!aiLoading && aiError && (
            <div className="rounded-xl bg-[#F5E8BB]/75 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] p-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-[#5C4410] dark:text-[#F5E8BB]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  void runInlineAiSearch('pesquisar', 'Explicação rápida')
                }
                className="px-3 py-1.5 rounded-lg bg-[#9674C4] text-white text-xs font-medium"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {!aiLoading && currentEntry && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                <span className="font-semibold text-[#4C3575] dark:text-[#D5C3F5]">
                  {currentEntry.title}
                </span>
                {currentEntry.cached && <span>Instantâneo</span>}
              </div>

              <div className="text-[13.5px] leading-relaxed whitespace-pre-line text-[#252638] dark:text-[#F1F2F8]">
                {currentEntry.answer}
              </div>

              {/* Follow-up quick actions (push onto history stack so Voltar returns!) */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    void runInlineAiSearch('exemplo', 'Exemplo prático')
                  }
                  className="px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-[11px] font-medium text-[#3A4154] dark:text-[#CFD4E3] transition-colors"
                >
                  Dar exemplo prático
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void runInlineAiSearch('pegadinha', 'Pegadinha Cebraspe')
                  }
                  className="px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-[11px] font-medium text-[#3A4154] dark:text-[#CFD4E3] transition-colors"
                >
                  Qual a pegadinha?
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void runInlineAiSearch('simples', 'Explicação ainda mais simples')
                  }
                  className="px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-[11px] font-medium text-[#3A4154] dark:text-[#CFD4E3] transition-colors"
                >
                  Explicar mais simples
                </button>
              </div>

              {/* Inline follow-up question */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = followUpInput.trim();
                  if (!q) return;
                  setFollowUpInput('');
                  void runInlineAiSearch('pergunta', q, q);
                }}
                className="flex items-center gap-1.5 pt-1"
              >
                <input
                  type="text"
                  value={followUpInput}
                  onChange={(e) => setFollowUpInput(e.target.value)}
                  placeholder="Tirar outra dúvida sobre isso..."
                  className="flex-1 min-w-0 h-9 px-3 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-[16px] sm:text-xs focus:outline-none focus:border-[#9674C4]"
                />
                <button
                  type="submit"
                  aria-label="Enviar dúvida"
                  disabled={!followUpInput.trim()}
                  className="w-9 h-9 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white flex items-center justify-center shrink-0 disabled:opacity-45"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Footer: Create Flashcard + Voltar/Sair quick exit */}
              <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-2 text-[11px]">
                {onCreateFlashcard ? (
                  <button
                    type="button"
                    onClick={() =>
                      onCreateFlashcard(selection.quoteText, currentEntry.answer)
                    }
                    className="inline-flex items-center gap-1 font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Salvar em Flashcard</span>
                  </button>
                ) : (
                  <span className="text-[#697386] dark:text-[#A1A8BD]">
                    Prof. Caio Mendes
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleExit}
                  className="font-semibold text-[#5B3A91] dark:text-[#D5C2F7] hover:underline"
                >
                  Voltar para a leitura
                </button>
              </div>
            </div>
          )}
        </div>
      </div>,
      document.body
    );
  }

  // Keep compact selection toolbar inside viewport bounds cleanly (mobile & desktop)
  const toolbarHalfW = isMobile ? Math.min(vw / 2 - 8, 195) : 210;
  const clampedX = Math.max(toolbarHalfW + 8, Math.min(vw - toolbarHalfW - 8, selection.x));
  const topY = Math.max(66, selection.y - 12);

  return createPortal(
    <div
      data-lesson-highlight-ui="true"
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      style={{
        left: `${clampedX}px`,
        top: `${topY}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="fixed z-[70] rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#D8DDE9] dark:border-[#343952] shadow-xl p-2 space-y-2 max-w-[calc(100vw-16px)]"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {/* 5 Color Highlight Buttons */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-[#E5E7F0] dark:border-[#2C3044]">
          {LESSON_HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              title={`Marcar em ${c.label}`}
              aria-label={`Marcar trecho em ${c.label}`}
              onClick={() => {
                setSelectedColor(c.id);
                if (!showNoteInput) {
                  onHighlight({ color: c.id, style, noteText: '' });
                }
              }}
              className="w-6 h-6 sm:w-6 sm:h-6 rounded-full flex items-center justify-center transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#9674C4]"
              style={{
                backgroundColor: c.swatch,
                border:
                  showNoteInput && selectedColor === c.id
                    ? `2px solid ${c.ring}`
                    : `1px solid ${c.ring}66`,
              }}
            />
          ))}
        </div>

        {/* Highlight vs Underline Toggle */}
        <button
          type="button"
          onClick={() => setStyle((s) => (s === 'highlight' ? 'underline' : 'highlight'))}
          title={
            style === 'highlight'
              ? 'Estilo: Marca-texto (clique para Sublinhar)'
              : 'Estilo: Sublinhado (clique para Marca-texto)'
          }
          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
            style === 'underline'
              ? 'bg-[#E9DFF8] dark:bg-[#2D2340] text-[#5B3A91] dark:text-[#D5C2F7]'
              : 'text-[#4A5268] dark:text-[#C8CEE0] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]'
          }`}
        >
          {style === 'underline' ? (
            <Underline className="w-3.5 h-3.5" />
          ) : (
            <Highlighter className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Add Note Toggle */}
        <button
          type="button"
          onClick={() => setShowNoteInput((v) => !v)}
          title="Adicionar nota pessoal ao destaque"
          className={`px-2 h-7 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
            showNoteInput
              ? 'bg-[#E9DFF8] dark:bg-[#2D2340] text-[#5B3A91] dark:text-[#D5C2F7]'
              : 'text-[#4A5268] dark:text-[#C8CEE0] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]'
          }`}
        >
          <StickyNote className="w-3.5 h-3.5" />
          <span>Nota</span>
        </button>

        {/* Inline "Pesquisar na IA" button — opens popup right above selection without leaving page */}
        <button
          type="button"
          onClick={() =>
            void runInlineAiSearch('pesquisar', 'Pesquisa rápida · Prof. Caio')
          }
          title="Pesquisar esta palavra ou frase na IA sem sair da página"
          className="px-2.5 h-7 rounded-lg bg-[#9674C4] hover:bg-[#815EB2] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Pesquisar na IA</span>
        </button>

        <button
          type="button"
          onClick={handleExit}
          aria-label="Fechar barra de marcação"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-[#697386] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {showNoteInput && (
        <div className="pt-1.5 border-t border-[#E5E7F0] dark:border-[#2C3044] space-y-2">
          <textarea
            rows={2}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Escreva sua observação ou lembrete sobre este trecho..."
            className="w-full px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-[16px] sm:text-xs text-[#252638] dark:text-[#F1F2F8] focus:outline-none focus:border-[#9674C4]"
            autoFocus
          />
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setShowNoteInput(false)}
              className="px-2.5 py-1 rounded-lg text-[11px] text-[#697386] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() =>
                onHighlight({
                  color: selectedColor,
                  style,
                  noteText: noteText.trim(),
                })
              }
              className="px-3 py-1 rounded-lg bg-[#9674C4] hover:bg-[#815EB2] text-white text-[11px] font-medium inline-flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              <span>Salvar marcação</span>
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

interface AnnotationEditPopoverProps {
  annotation: PdfAnnotation | null;
  anchorRect: DOMRect | null;
  onUpdate: (
    id: string,
    updates: { color?: AnnotationColor; style?: 'highlight' | 'underline'; noteText?: string }
  ) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const LessonAnnotationEditPopover: React.FC<AnnotationEditPopoverProps> = ({
  annotation,
  anchorRect,
  onUpdate,
  onDelete,
  onClose,
}) => {
  const [noteDraft, setNoteDraft] = useState(annotation?.noteText ?? '');

  useEffect(() => {
    setNoteDraft(annotation?.noteText ?? '');
  }, [annotation?.id, annotation?.noteText]);

  if (!annotation || !anchorRect || typeof document === 'undefined') return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const centerX = anchorRect.left + anchorRect.width / 2;
  const clampedX = Math.max(160, Math.min(vw - 160, centerX));
  const topY = Math.max(80, anchorRect.top - 10);

  return createPortal(
    <div
      data-lesson-highlight-ui="true"
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      style={{
        left: `${clampedX}px`,
        top: `${topY}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="fixed z-[70] w-[min(300px,calc(100vw-20px))] rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#D8DDE9] dark:border-[#343952] shadow-xl p-3 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {LESSON_HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              title={`Mudar cor para ${c.label}`}
              onClick={() => onUpdate(annotation.id, { color: c.id })}
              className="w-5 h-5 rounded-full transition-transform hover:scale-110"
              style={{
                backgroundColor: c.swatch,
                border:
                  annotation.color === c.id
                    ? `2px solid ${c.ring}`
                    : `1px solid ${c.ring}66`,
              }}
            />
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title={
              annotation.style === 'highlight'
                ? 'Mudar para sublinhado'
                : 'Mudar para marca-texto'
            }
            onClick={() =>
              onUpdate(annotation.id, {
                style: annotation.style === 'highlight' ? 'underline' : 'highlight',
              })
            }
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#4A5268] dark:text-[#C8CEE0] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
          >
            {annotation.style === 'underline' ? (
              <Highlighter className="w-3.5 h-3.5" />
            ) : (
              <Underline className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            title="Remover marcação"
            onClick={() => {
              onDelete(annotation.id);
              onClose();
            }}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#B03A5B] dark:text-[#F49CB8] hover:bg-[#F8DFE7]/60 dark:hover:bg-[#36202A]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-[#697386] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <textarea
        rows={2}
        value={noteDraft}
        onChange={(e) => setNoteDraft(e.target.value)}
        placeholder="Adicionar ou editar nota pessoal..."
        className="w-full px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-[16px] sm:text-xs text-[#252638] dark:text-[#F1F2F8] focus:outline-none focus:border-[#9674C4]"
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            onUpdate(annotation.id, { noteText: noteDraft.trim() });
            onClose();
          }}
          className="px-3 py-1 rounded-lg bg-[#9674C4] hover:bg-[#815EB2] text-white text-[11px] font-medium inline-flex items-center gap-1"
        >
          <Check className="w-3 h-3" />
          <span>Salvar nota</span>
        </button>
      </div>
    </div>,
    document.body
  );
};
