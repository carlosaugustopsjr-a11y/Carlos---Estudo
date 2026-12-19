import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Highlighter,
  MessageSquareText,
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
}

interface SelectionToolbarProps {
  selection: PendingTextSelection | null;
  onHighlight: (params: {
    color: AnnotationColor;
    style: 'highlight' | 'underline';
    noteText: string;
  }) => void;
  onAskFluctuate: (quoteText: string, chapterLabel: string) => void;
  onClose: () => void;
}

export const LessonSelectionToolbar: React.FC<SelectionToolbarProps> = ({
  selection,
  onHighlight,
  onAskFluctuate,
  onClose,
}) => {
  const [style, setStyle] = useState<'highlight' | 'underline'>('highlight');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [selectedColor, setSelectedColor] = useState<AnnotationColor>('amarelo');

  useEffect(() => {
    setShowNoteInput(false);
    setNoteText('');
  }, [selection?.quoteText]);

  if (!selection || typeof document === 'undefined') return null;

  // Keep popover inside viewport bounds cleanly
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const clampedX = Math.max(168, Math.min(vw - 168, selection.x));
  const topY = Math.max(68, selection.y - 12);

  return createPortal(
    <div
      data-lesson-highlight-ui="true"
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        left: `${clampedX}px`,
        top: `${topY}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="fixed z-[65] rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#D8DDE9] dark:border-[#343952] shadow-xl p-2 space-y-2 max-w-[330px]"
    >
      <div className="flex items-center gap-1.5">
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
              className="w-6 h-6 rounded-full flex items-center justify-center transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#9674C4]"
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
          title={style === 'highlight' ? 'Estilo: Marca-texto (clique para Sublinhar)' : 'Estilo: Sublinhado (clique para Marca-texto)'}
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

        {/* Ask Fluctuate */}
        <button
          type="button"
          onClick={() => {
            onAskFluctuate(selection.quoteText, selection.chapterLabel);
            onClose();
          }}
          title="Explicar trecho no Fluctuate"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7B58AD] dark:text-[#C5AEED] hover:bg-[#F5F0FD] dark:hover:bg-[#261D38] transition-colors"
        >
          <MessageSquareText className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onClose}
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
            className="w-full px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs text-[#252638] dark:text-[#F1F2F8] focus:outline-none focus:border-[#9674C4]"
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
  const clampedX = Math.max(168, Math.min(vw - 168, centerX));
  const topY = Math.max(80, anchorRect.top - 10);

  return createPortal(
    <div
      data-lesson-highlight-ui="true"
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        left: `${clampedX}px`,
        top: `${topY}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="fixed z-[65] w-[300px] rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#D8DDE9] dark:border-[#343952] shadow-xl p-3 space-y-2.5"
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
            title={annotation.style === 'highlight' ? 'Mudar para sublinhado' : 'Mudar para marca-texto'}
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
        className="w-full px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs text-[#252638] dark:text-[#F1F2F8] focus:outline-none focus:border-[#9674C4]"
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
