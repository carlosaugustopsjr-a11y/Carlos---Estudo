import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bold,
  CheckCircle2,
  Circle,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Highlighter,
  ListChecks,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  StickyNote,
  Volume2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type {
  AnnotationColor,
  CebraspeAnswer,
  ExamAnswerRecord,
  Lesson,
  LessonStageId,
  PdfAnnotation,
  SourceReference,
} from '../types/study';
import {
  ComparativeTableView,
  ExpandableExampleCard,
  InteractiveLegislativeDiagram,
  InteractiveMindMap,
  PedagogicalCalloutCard,
  RichParagraph,
  WorkedCebraspeExampleCard,
} from './PedagogicalBlocks';
import {
  getComparativeTableForChapter,
  getWorkedExampleForChapter,
  type WorkedCebraspeExample,
} from '../data/lessonPedagogyEnrichment';
import {
  cleanRawPdfText,
  structureChapterParagraphs,
} from '../utils/lessonTextFormatter';
import {
  LessonAnnotationEditPopover,
  LessonSelectionToolbar,
  type PendingTextSelection,
} from './LessonHighlightToolbar';
import { SourceReferenceBar } from './SourceReferenceBar';
import { LessonPodcastStudio } from './LessonPodcastStudio';
import {
  fetchNeuralTtsAudio,
  TTS_VOICE_OPTIONS,
  type TtsVoiceId,
} from '../utils/podcastAudioEngine';

const STAGES: Array<{ id: LessonStageId; number: string; label: string }> = [
  { id: 'panorama', number: '1', label: 'Panorama estratégico' },
  { id: 'teoria', number: '2', label: 'Teoria completa' },
  { id: 'recuperacao', number: '3', label: 'Recuperação ativa' },
  { id: 'exercicios', number: '4', label: 'Exercícios de fixação' },
  { id: 'flashcards', number: '5', label: 'Flashcards' },
  { id: 'turbo', number: '6', label: 'Revisão turbo' },
  { id: 'simulado', number: '7', label: 'Simulado da aula' },
];

export const LessonReader: React.FC<{
  lesson: Lesson;
  onBackToPath: () => void;
}> = ({ lesson, onBackToPath }) => {
  const {
    state,
    activeLessonStage,
    setActiveLessonStage,
    getLessonUnlockChecklist,
    markStageComplete,
    completeChapter,
    completeRecallPrompt,
    recordLessonPracticeResult,
    reviewFlashcard,
    setDistractionFree,
    setActiveSection,
    clearLessonReauditFlag,
    pdfViewerRequest,
    openPdfDocument,
    returnHighlightAnchorId,
    pdfAnnotations,
    addPdfAnnotation,
    updatePdfAnnotation,
    deletePdfAnnotation,
    addFlashcard,
    pushToast,
    rebuildLessonTextFromPdf,
    rewriteLessonWithGemini,
    rewritingLessonProgress,
    offlineMode,
  } = useStudy();

  const progress = state.lessonProgress[lesson.id];
  const checklist = getLessonUnlockChecklist(lesson);
  const subject = state.subjects.find((s) => s.id === lesson.subjectId);
  const [showQuickNotes, setShowQuickNotes] = useState(false);
  const [showPodcastStudio, setShowPodcastStudio] = useState(false);
  const [smartBoldingEnabled, setSmartBoldingEnabled] = useState(true);
  const [rebuildingFromPdf, setRebuildingFromPdf] = useState(false);
  const autoRebuiltLessonIdsRef = useRef<Set<string>>(new Set());
  const autoRewrittenLessonIdsRef = useRef<Set<string>>(new Set());

  const isRewritingThisLesson = rewritingLessonProgress?.lessonId === lesson.id;
  const pendingRewriteCount = lesson.chapters.filter(
    (ch) => (ch.didacticRewriteVersion ?? 0) < 2
  ).length;
  const hasAnyRewrittenChapter = lesson.chapters.some(
    (ch) => (ch.didacticRewriteVersion ?? 0) >= 2
  );

  // Automatically upgrade legacy PDF lessons (built before lossless geometric extraction)
  // directly from the real PDF in Google Drive / cache — only BEFORE didactic rewriting!
  useEffect(() => {
    if (!lesson.sourceDocumentId) return;
    if (hasAnyRewrittenChapter) return;
    const needsUpgrade =
      (lesson.textFormatVersion ?? 0) < 3 ||
      lesson.chapters.some((ch) =>
        ch.paragraphs.some(
          (p) =>
            /\[P[áa]gina\s+\d+\]/i.test(p) ||
            /(?:p[óo]s|pr[ée])[-\s]+edital\s+20\d{2}/i.test(p)
        )
      );
    if (!needsUpgrade) return;
    if (autoRebuiltLessonIdsRef.current.has(lesson.id)) return;

    autoRebuiltLessonIdsRef.current.add(lesson.id);
    let cancelled = false;
    setRebuildingFromPdf(true);
    void rebuildLessonTextFromPdf(lesson.id, { forceReextractPdf: true, silent: true }).finally(
      () => {
        if (!cancelled) setRebuildingFromPdf(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [
    lesson.id,
    lesson.sourceDocumentId,
    lesson.textFormatVersion,
    lesson.chapters,
    hasAnyRewrittenChapter,
    rebuildLessonTextFromPdf,
  ]);

  // Automatically rewrite chapters in Professor Caio Mendes's didactic voice whenever opened
  useEffect(() => {
    if (activeLessonStage !== 'teoria') return;
    if (offlineMode || rebuildingFromPdf) return;
    if (pendingRewriteCount === 0) return;
    if (autoRewrittenLessonIdsRef.current.has(lesson.id)) return;

    autoRewrittenLessonIdsRef.current.add(lesson.id);
    void rewriteLessonWithGemini(lesson.id, { silent: true });
  }, [
    activeLessonStage,
    offlineMode,
    rebuildingFromPdf,
    pendingRewriteCount,
    lesson.id,
    rewriteLessonWithGemini,
  ]);

  // Mouse-selection inline highlight toolbar + click-to-edit annotation popover
  const theoryContainerRef = useRef<HTMLDivElement | null>(null);
  const [pendingSelection, setPendingSelection] = useState<PendingTextSelection | null>(null);
  const [editingAnnotation, setEditingAnnotation] = useState<{
    annotation: PdfAnnotation;
    rect: DOMRect;
  } | null>(null);

  const lessonNotes = pdfAnnotations.filter(
    (a) =>
      a.lessonId === lesson.id ||
      (lesson.sourceDocumentId && a.documentId === lesson.sourceDocumentId) ||
      a.subjectId === lesson.subjectId
  );

  // Detect mouse/touch text selections inside the Theory reading area
  useEffect(() => {
    if (activeLessonStage !== 'teoria') {
      setPendingSelection(null);
      setEditingAnnotation(null);
      return;
    }

    const captureSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;

      const text = sel.toString().replace(/\s+/g, ' ').trim();
      if (text.length < 2 || text.length > 900) return;

      const container = theoryContainerRef.current;
      if (!container) return;

      const range = sel.getRangeAt(0);
      const commonNode = range.commonAncestorContainer;
      if (!container.contains(commonNode)) return;

      const anchorEl =
        commonNode.nodeType === Node.ELEMENT_NODE
          ? (commonNode as HTMLElement)
          : commonNode.parentElement;
      if (!anchorEl) return;

      // Ignore selections inside buttons/inputs or highlight UI
      if (anchorEl.closest('button, input, textarea, [data-lesson-highlight-ui="true"]')) {
        return;
      }

      const chapterEl = anchorEl.closest<HTMLElement>('[data-lesson-chapter-id]');
      if (!chapterEl) return;

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const chapterId = chapterEl.dataset.lessonChapterId ?? '';
      const chapterLabel = chapterEl.dataset.lessonChapterLabel ?? lesson.title;
      const pageNumAttr = Number(chapterEl.dataset.lessonPageNumber ?? '1');

      setEditingAnnotation(null);
      setPendingSelection({
        quoteText: text,
        chapterId,
        chapterLabel,
        pageNumber: Number.isFinite(pageNumAttr) && pageNumAttr > 0 ? pageNumAttr : 1,
        x: rect.left + rect.width / 2,
        y: rect.top,
        bottomY: rect.bottom,
      });
    };

    let selectionChangeTimer: number | null = null;
    const handleSelectionChange = () => {
      if (selectionChangeTimer) window.clearTimeout(selectionChangeTimer);
      selectionChangeTimer = window.setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) return;
        captureSelection();
      }, 220);
    };

    const handleMouseUp = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-lesson-highlight-ui="true"]')) return;
      window.setTimeout(captureSelection, 10);
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-lesson-highlight-ui="true"]')) return;
      setPendingSelection(null);
      setEditingAnnotation(null);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-lesson-highlight-ui="true"]')) return;
      window.setTimeout(captureSelection, 140);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingSelection(null);
        setEditingAnnotation(null);
      }
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('touchend', handleTouchEnd);
    document.addEventListener('selectionchange', handleSelectionChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      if (selectionChangeTimer) window.clearTimeout(selectionChangeTimer);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('selectionchange', handleSelectionChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeLessonStage, lesson.title]);

  const handleSaveLessonHighlight = (params: {
    color: AnnotationColor;
    style: 'highlight' | 'underline';
    noteText: string;
  }) => {
    if (!pendingSelection) return;
    const matchedDoc = lesson.sourceDocumentId
      ? state.libraryDocuments.find((d) => d.id === lesson.sourceDocumentId)
      : undefined;

    addPdfAnnotation({
      documentId: lesson.sourceDocumentId ?? `lesson-doc-${lesson.id}`,
      driveFileId: matchedDoc?.driveFileId,
      fileName: lesson.sourceFileName ?? matchedDoc?.fileName ?? lesson.title,
      subjectId: lesson.subjectId,
      lessonId: lesson.id,
      chapterId: pendingSelection.chapterId,
      chapterLabel: pendingSelection.chapterLabel,
      pageNumber: pendingSelection.pageNumber,
      quoteText: pendingSelection.quoteText,
      noteText: params.noteText,
      color: params.color,
      style: params.style,
      rects: [],
      tags: ['Marcação na aula'],
    });

    window.getSelection()?.removeAllRanges();
    setPendingSelection(null);
  };

  // Neural Studio Voice State (Stage 2 & Chapter reading via Gemini 3.8 TTS)
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsPaused, setTtsPaused] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsActiveTargetId, setTtsActiveTargetId] = useState<string | null>(null);
  const [ttsActiveLabel, setTtsActiveLabel] = useState<string>('');
  const [ttsVoice, setTtsVoice] = useState<TtsVoiceId>('Charon');
  const [ttsRate, setTtsRate] = useState(1.0);
  const [ttsLoop, setTtsLoop] = useState(false);
  const [ttsCurrentTime, setTtsCurrentTime] = useState(0);
  const [ttsDuration, setTtsDuration] = useState(0);
  const ttsLoopRef = useRef(ttsLoop);
  ttsLoopRef.current = ttsLoop;
  const ttsRateRef = useRef(ttsRate);
  ttsRateRef.current = ttsRate;
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsBlobUrlRef = useRef<string | null>(null);
  const ttsRequestTokenRef = useRef(0);

  // Stage 3 Active Recall local reveal state
  const [revealedRecall, setRevealedRecall] = useState<Record<string, boolean>>({});

  // Stage 4 & 7 Practice state
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, CebraspeAnswer>>({});
  const [practiceSubmitted, setPracticeSubmitted] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [lastResult, setLastResult] = useState<{
    accuracy: number;
    passed: boolean;
    missedIds: string[];
  } | null>(null);

  // Stage 5 Lesson Flashcard inline deck
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  const stopTts = () => {
    ttsRequestTokenRef.current += 1;
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setTtsPlaying(false);
    setTtsPaused(false);
    setTtsLoading(false);
    setTtsActiveTargetId(null);
    setTtsCurrentTime(0);
  };

  // Apply playbackRate live without pitch distortion
  useEffect(() => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.playbackRate = ttsRate;
      const el = ttsAudioRef.current as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      if ('preservesPitch' in el) el.preservesPitch = true;
      if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = true;
    }
  }, [ttsRate]);

  // Stop speech when leaving lesson or switching stages
  useEffect(() => {
    return () => {
      ttsRequestTokenRef.current += 1;
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.src = '';
      }
      if (ttsBlobUrlRef.current) {
        URL.revokeObjectURL(ttsBlobUrlRef.current);
        ttsBlobUrlRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [lesson.id, activeLessonStage]);

  const togglePauseResumeTts = () => {
    const el = ttsAudioRef.current;
    if (!el || !el.src) return;
    if (ttsPaused) {
      void el.play();
      setTtsPaused(false);
      setTtsPlaying(true);
    } else {
      el.pause();
      setTtsPaused(true);
      setTtsPlaying(false);
    }
  };

  const speakChapterText = async (
    chapterText: string,
    targetId = 'full-lesson',
    label = lesson.title
  ) => {
    const token = ++ttsRequestTokenRef.current;
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setTtsLoading(true);
    setTtsPlaying(false);
    setTtsPaused(false);
    setTtsActiveTargetId(targetId);
    setTtsActiveLabel(label);
    setTtsCurrentTime(0);
    setTtsDuration(0);

    try {
      const result = await fetchNeuralTtsAudio({
        text: chapterText,
        voice: ttsVoice,
      });

      if (ttsRequestTokenRef.current !== token) {
        URL.revokeObjectURL(result.blobUrl);
        return;
      }

      if (ttsBlobUrlRef.current) {
        URL.revokeObjectURL(ttsBlobUrlRef.current);
      }
      ttsBlobUrlRef.current = result.blobUrl;

      if (!ttsAudioRef.current) {
        ttsAudioRef.current = new Audio();
      }
      const el = ttsAudioRef.current;
      el.src = result.blobUrl;
      el.playbackRate = ttsRateRef.current;
      const elWithPitch = el as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      if ('preservesPitch' in elWithPitch) elWithPitch.preservesPitch = true;
      if ('webkitPreservesPitch' in elWithPitch) elWithPitch.webkitPreservesPitch = true;

      el.onloadedmetadata = () => {
        if (ttsRequestTokenRef.current !== token) return;
        if (Number.isFinite(el.duration) && el.duration > 0) {
          setTtsDuration(el.duration);
        }
      };
      el.ontimeupdate = () => {
        if (ttsRequestTokenRef.current !== token) return;
        setTtsCurrentTime(el.currentTime || 0);
        if (Number.isFinite(el.duration) && el.duration > 0) {
          setTtsDuration(el.duration);
        }
      };
      el.onended = () => {
        if (ttsRequestTokenRef.current !== token) return;
        if (ttsLoopRef.current) {
          el.currentTime = 0;
          void el.play();
        } else {
          setTtsPlaying(false);
          setTtsPaused(false);
          setTtsActiveTargetId(null);
        }
      };
      el.onerror = () => {
        if (ttsRequestTokenRef.current !== token) return;
        setTtsPlaying(false);
        setTtsLoading(false);
      };

      setTtsLoading(false);
      setTtsDuration(result.durationSec || 0);
      await el.play();
      setTtsPlaying(true);
    } catch (err) {
      if (ttsRequestTokenRef.current !== token) return;
      setTtsLoading(false);
      setTtsPlaying(false);
      setTtsActiveTargetId(null);
      pushToast({
        title: offlineMode
          ? 'Áudio de estúdio indisponível offline'
          : 'Não foi possível gerar o áudio profissional',
        description:
          err instanceof Error
            ? err.message
            : 'Verifique sua conexão e tente novamente em instantes.',
        tone: 'gold',
      });
    }
  };

  const lessonQuestions = state.questions.filter((q) =>
    lesson.questionIds.includes(q.id)
  );
  const activeQuestions =
    recoveryMode && lastResult && lastResult.missedIds.length > 0
      ? lessonQuestions.filter((q) => lastResult.missedIds.includes(q.id))
      : lessonQuestions;

  const lessonFlashcards = state.flashcards.filter((fc) =>
    lesson.flashcardIds.includes(fc.id)
  );

  const handleSubmitPractice = (isSimuladoStage: boolean) => {
    const records: ExamAnswerRecord[] = activeQuestions.map((q) => {
      const ans: CebraspeAnswer = practiceAnswers[q.id] ?? 'EM_BRANCO';
      const isCorrect =
        ans === 'EM_BRANCO' ? null : ans === q.correctAnswer;
      const scoreDelta =
        ans === 'EM_BRANCO' ? 0 : isCorrect ? 1 : -1;
      return {
        questionId: q.id,
        subjectId: q.subjectId,
        answer: ans,
        isCorrect,
        scoreDelta,
        responseTimeSec: 25,
      };
    });

    const result = recordLessonPracticeResult(lesson.id, records, isSimuladoStage);
    setLastResult(result);
    setPracticeSubmitted(true);
    if (result.passed) {
      setRecoveryMode(false);
    }
  };

  const resetPracticeAttempt = (onlyMissed: boolean) => {
    setPracticeAnswers({});
    setPracticeSubmitted(false);
    setRecoveryMode(onlyMissed);
  };

  const autoPrepareTriggeredRef = useRef<string | null>(null);
  useEffect(() => {
    if ((!lesson.hasContent || lesson.chapters.length === 0) && lesson.sourceDocumentId) {
      if (autoPrepareTriggeredRef.current === lesson.id) return;
      autoPrepareTriggeredRef.current = lesson.id;
      setRebuildingFromPdf(true);
      void rebuildLessonTextFromPdf(lesson.id, {
        forceReextractPdf: true,
        silent: true,
      }).finally(() => {
        setRebuildingFromPdf(false);
      });
    }
  }, [lesson.id, lesson.hasContent, lesson.chapters.length, lesson.sourceDocumentId, rebuildLessonTextFromPdf]);

  if (!lesson.hasContent || lesson.chapters.length === 0) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onBackToPath}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar à trilha</span>
        </button>

        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-8 text-center max-w-2xl mx-auto space-y-4">
          <div className="w-11 h-11 rounded-2xl bg-[#EAE2F8] dark:bg-[#2A2340] text-[#7E5BB0] dark:text-[#C5AEEC] flex items-center justify-center mx-auto">
            <RefreshCw className={`w-5 h-5 ${rebuildingFromPdf ? 'animate-spin' : ''}`} />
          </div>
          <p className="text-xs font-medium text-[#697386] dark:text-[#A1A8BD]">
            {subject?.code}. {subject?.name}
          </p>
          <h2 className="text-xl font-semibold">{lesson.title}</h2>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
            {rebuildingFromPdf
              ? 'Preparando automaticamente os capítulos didáticos desta aula para leitura imediata...'
              : 'Sincronizando o conteúdo preparado desta aula. Você pode tentar recarregar agora ou voltar à trilha.'}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            {lesson.sourceDocumentId && !rebuildingFromPdf && (
              <button
                type="button"
                onClick={() => {
                  setRebuildingFromPdf(true);
                  void rebuildLessonTextFromPdf(lesson.id, {
                    forceReextractPdf: true,
                    silent: false,
                  }).finally(() => setRebuildingFromPdf(false));
                }}
                className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
              >
                Preparar aula agora
              </button>
            )}
            <button
              type="button"
              onClick={onBackToPath}
              className="px-4 py-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-sm font-medium"
            >
              Voltar à trilha
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackToPath}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Trilha · {subject?.name}</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-balance">
            {lesson.title}
          </h1>
          <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
            {lesson.origin === 'demonstracao'
              ? 'Conteúdo de Demonstração · Não substitui fonte oficial auditada'
              : lesson.origin === 'ia_aguardando_auditoria'
              ? `Gerado por IA com base em ${lesson.sourceFileName ?? lesson.sourceReference}${
                  lesson.sourcePageRange ? ` (${lesson.sourcePageRange})` : ''
                } · Aguardando auditoria independente`
              : lesson.sourceReference}{' '}
            · Estimativa: {lesson.estimatedMinutes} min
          </p>
        </div>

        {!state.pomodoro.distractionFree && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopTts();
                setShowPodcastStudio((v) => !v);
              }}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showPodcastStudio
                  ? 'bg-[#9674C4] border-[#9674C4] text-white'
                  : 'border-[#C9B3EC] dark:border-[#49376B] bg-[#EFE9FA] dark:bg-[#271F3B] text-[#4C3575] dark:text-[#D9C8F7] hover:bg-[#E4D8F8] dark:hover:bg-[#31274A]'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>{showPodcastStudio ? 'Fechar Podcast' : 'Podcast da aula'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowQuickNotes((v) => !v)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showQuickNotes
                  ? 'bg-[#E9DFF8] dark:bg-[#2D2340] border-[#C9B3EC] dark:border-[#49376B] text-[#4C3575] dark:text-[#D5C3F5]'
                  : 'border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] hover:border-[#9674C4]'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" />
              <span>Minhas anotações</span>
              {lessonNotes.length > 0 && (
                <span className="font-mono tabular-nums text-[11px] text-[#7B58AD] dark:text-[#C5AEED]">
                  ({lessonNotes.length})
                </span>
              )}
            </button>

            {lesson.sourceDocumentId && (
              <button
                type="button"
                onClick={() => {
                  const matchedDoc = state.libraryDocuments.find(
                    (d) => d.id === lesson.sourceDocumentId
                  );
                  const pageMatch = lesson.sourcePageRange?.match(/\d+/);
                  openPdfDocument({
                    documentId: lesson.sourceDocumentId!,
                    driveFileId: matchedDoc?.driveFileId,
                    fileName: lesson.sourceFileName ?? matchedDoc?.fileName ?? lesson.title,
                    pageNumber: pageMatch ? Number(pageMatch[0]) : 1,
                    chapterOrSection: lesson.title,
                    subjectId: lesson.subjectId,
                    lessonId: lesson.id,
                    sourceKind: 'pdf_curso',
                  });
                }}
                className="px-3.5 py-2 rounded-xl border border-[#D5C3F0] dark:border-[#49376B] bg-[#E9DFF8]/45 dark:bg-[#2D2340] text-xs font-medium text-[#4C3575] dark:text-[#D5C3F5] inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[#E9DFF8]/80"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Abrir PDF fonte</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDistractionFree(!state.pomodoro.distractionFree)}
              className="px-3.5 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs font-medium inline-flex items-center gap-2 hover:border-[#9674C4] whitespace-nowrap"
            >
              {state.pomodoro.distractionFree ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Mostrar navegação</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Leitura sem distrações</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* CâmaraCast Full-Lesson Podcast Studio */}
      {showPodcastStudio && (
        <LessonPodcastStudio
          lesson={lesson}
          subjectName={subject?.name ?? 'Câmara dos Deputados'}
          offlineMode={offlineMode}
          onClose={() => setShowPodcastStudio(false)}
          onStartAudio={stopTts}
        />
      )}

      {/* Quick Inline Personal Notes Panel (Effortless access while studying) */}
      {showQuickNotes && (
        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#D5C3F0] dark:border-[#49376B] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">
                Minhas anotações desta disciplina ({lessonNotes.length})
              </h2>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Clique em qualquer marcação para abrir o PDF original exatamente na página destacada.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('anotacoes')}
              className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline whitespace-nowrap"
            >
              Abrir caderno completo →
            </button>
          </div>
          {lessonNotes.length === 0 ? (
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Nenhuma marcação salva para esta disciplina ainda. Clique em qualquer referência de fonte abaixo dos parágrafos para abrir o PDF e grifar trechos importantes.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto">
              {lessonNotes.slice(0, 6).map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() =>
                    openPdfDocument({
                      documentId: note.documentId,
                      driveFileId: note.driveFileId,
                      fileName: note.fileName,
                      pageNumber: note.pageNumber,
                      printedPageNumber: note.printedPageNumber,
                      chapterOrSection: note.chapterLabel,
                      subjectId: note.subjectId,
                      lessonId: note.lessonId,
                      highlightAnnotationId: note.id,
                      highlightQuote: note.quoteText,
                    })
                  }
                  className="text-left rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] p-3 hover:border-[#9674C4] transition-colors space-y-1"
                >
                  <p className="text-[11px] font-medium text-[#7B58AD] dark:text-[#C5AEED] truncate">
                    {note.fileName} · p. {note.pageNumber}
                  </p>
                  <p className="text-xs italic text-[#252638] dark:text-[#F1F2F8] line-clamp-2">
                    “{note.quoteText}”
                  </p>
                  {note.noteText && (
                    <p className="text-xs text-[#697386] dark:text-[#A1A8BD] line-clamp-1">
                      {note.noteText}
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {lesson.needsReaudit && (
        <div className="rounded-2xl bg-[#F8DFE7]/70 dark:bg-[#36202A] border border-[#EABCCB] dark:border-[#5D3345] p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#7D2440] dark:text-[#F3B0C4]">
          <div className="flex items-start gap-2 max-w-2xl">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {lesson.reauditReason ||
                'O arquivo-fonte no Google Drive foi modificado ou removido. Seu progresso foi preservado — revise a aula e confirme a reauditoria.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => clearLessonReauditFlag(lesson.id)}
            className="px-3 py-1.5 rounded-lg bg-[#9E3254] text-white font-medium shrink-0"
          >
            Confirmar reauditoria
          </button>
        </div>
      )}

      {/* 7-Stage Stepper Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
        {STAGES.map((stage) => {
          const active = activeLessonStage === stage.id;
          const done = progress?.completedStages.includes(stage.id) ?? false;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => {
                setActiveLessonStage(stage.id);
                setPracticeSubmitted(false);
                setRecoveryMode(false);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-colors ${
                active
                  ? 'bg-[#9674C4] text-white border-[#9674C4]'
                  : done
                  ? 'bg-[#D9F2E5]/65 dark:bg-[#183029] text-[#252638] dark:text-[#D9F2E5] border-[#B2E1CA] dark:border-[#2A5344]'
                  : 'bg-white dark:bg-[#1A1C28] text-[#697386] dark:text-[#A1A8BD] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
              }`}
            >
              {done && !active && <CheckCircle2 className="w-3.5 h-3.5 text-[#2E855E] dark:text-[#7AD3A8]" />}
              <span>
                {stage.number}. {stage.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Content + Unlock Checklist Split (gracefully shifts alongside desktop PDF side panel) */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start transition-all ${
          pdfViewerRequest ? 'lg:pr-[540px] xl:pr-[620px]' : ''
        }`}
      >
        {/* Stage Viewport (8 cols, or 12 when distraction-free or side PDF panel open) */}
        <div
          className={
            state.pomodoro.distractionFree || pdfViewerRequest
              ? 'lg:col-span-12 max-w-3xl mx-auto w-full space-y-6'
              : 'lg:col-span-8 space-y-6'
          }
        >
          {/* STAGE 1: PANORAMA ESTRATÉGICO */}
          {activeLessonStage === 'panorama' && lesson.panorama && (
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-lg font-semibold mb-2">1. Panorama estratégico</h2>
                <p className="font-reading text-base leading-relaxed text-[#252638] dark:text-[#E8EAF2]">
                  {lesson.panorama.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                    Objetivos de domínio desta aula
                  </h3>
                  <ul className="space-y-2 text-sm text-[#252638] dark:text-[#E2E6F2]">
                    {lesson.panorama.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#9674C4] font-mono text-xs mt-0.5">
                          0{idx + 1}
                        </span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-[#DCEBFA]/50 dark:bg-[#1D2B3D]/70 border border-[#C2DCF6] dark:border-[#2B405A] p-4 space-y-2">
                  <h3 className="text-xs font-semibold">Estratégia para o padrão Cebraspe</h3>
                  <p className="text-sm leading-relaxed text-[#252638] dark:text-[#E2E6F2]">
                    {lesson.panorama.examStrategy}
                  </p>
                  <div className="pt-2 border-t border-[#C2DCF6] dark:border-[#2B405A] text-xs text-[#4F5A70] dark:text-[#B9C5DA]">
                    Tópicos-chave: {lesson.panorama.keyTopics.join(' · ')}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    markStageComplete(lesson.id, 'panorama');
                    setActiveLessonStage('teoria');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
                >
                  Concluir Panorama e ir para Teoria completa
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: TEORIA COMPLETA */}
          {activeLessonStage === 'teoria' && (
            <div ref={theoryContainerRef} className="space-y-6">
              {/* Automatic lossless PDF repair progress notice */}
              {rebuildingFromPdf && (
                <div className="rounded-2xl bg-[#E9DFF8]/65 dark:bg-[#2D2340]/75 border border-[#C9B3EC] dark:border-[#49376B] px-5 py-3 flex items-center gap-3 text-xs sm:text-sm text-[#3F2B63] dark:text-[#DFD0FA]">
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-[#7B58AD] dark:text-[#C5AEED]" />
                  <span>
                    Preparando o conteúdo-base direto do PDF original antes da reescrita didática…
                  </span>
                </div>
              )}

              {/* Live Didactic Preparation Progress Banner (Professor Caio Mendes) */}
              {isRewritingThisLesson && rewritingLessonProgress && (
                <div className="rounded-2xl bg-[#E9DFF8]/55 dark:bg-[#2D2340]/75 border border-[#C9B3EC] dark:border-[#49376B] px-4 sm:px-5 py-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#3F2B63] dark:text-[#DFD0FA]">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <Sparkles className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED] animate-pulse shrink-0" />
                      <span>
                        Prof. Caio Mendes está preparando a aula didática (
                        {rewritingLessonProgress.completed}/{rewritingLessonProgress.total} capítulos)
                      </span>
                    </span>
                    <span className="text-[11px] opacity-80 truncate max-w-[260px]">
                      {rewritingLessonProgress.currentChapterTitle}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/80 dark:bg-[#1A1C28] overflow-hidden">
                    <div
                      className="h-full bg-[#9674C4] transition-all duration-500"
                      style={{
                        width: `${Math.max(
                          8,
                          Math.round(
                            (rewritingLessonProgress.completed /
                              Math.max(1, rewritingLessonProgress.total)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Reading Comfort & Highlighter Bar */}
              <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#3A4154] dark:text-[#CFD4E3]">
                  <Highlighter className="w-4 h-4 text-[#9674C4] shrink-0" />
                  <span>Selecione qualquer palavra ou frase para grifar ou pesquisar na IA</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSmartBoldingEnabled((v) => !v)}
                    aria-pressed={smartBoldingEnabled}
                    title="Destaca automaticamente artigos, prazos, quóruns e palavras-chave em negrito para facilitar o foco"
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      smartBoldingEnabled
                        ? 'bg-[#E9DFF8] dark:bg-[#2D2340] border-[#C9B3EC] dark:border-[#49376B] text-[#4C3575] dark:text-[#D5C3F5]'
                        : 'border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    <Bold className="w-3.5 h-3.5" />
                    <span>Negrito guiado</span>
                  </button>

                  {ttsLoading ? (
                    <button
                      type="button"
                      onClick={stopTts}
                      className="px-3 py-1.5 rounded-lg bg-[#EFE9FA] dark:bg-[#271F3B] text-[#5B3D8F] dark:text-[#D3C0F5] text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Preparando voz...</span>
                    </button>
                  ) : ttsPlaying || ttsPaused ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={togglePauseResumeTts}
                        className="px-2.5 py-1.5 rounded-lg bg-[#E9DFF8] dark:bg-[#2D2340] text-[#4C3575] dark:text-[#D5C3F5] text-xs font-medium inline-flex items-center gap-1"
                      >
                        {ttsPaused ? (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>Continuar</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-3 h-3 fill-current" />
                            <span>Pausar</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={stopTts}
                        aria-label="Parar áudio"
                        className="px-2.5 py-1.5 rounded-lg bg-[#F8DFE7] dark:bg-[#36202A] text-xs font-medium inline-flex items-center gap-1"
                      >
                        <Square className="w-3 h-3 fill-current" />
                        <span>Parar</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        void speakChapterText(
                          lesson.chapters
                            .map((c) => `${c.title}. ${c.paragraphs.join(' ')}`)
                            .join('\n\n'),
                          'full-lesson',
                          `Aula completa · ${lesson.title}`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#F3F4F9] dark:bg-[#222536] hover:bg-[#E9DFF8]/60 dark:hover:bg-[#2D2340] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#7B58AD] dark:text-[#C5AEED]" />
                      <span>Ouvir aula (voz HD)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      stopTts();
                      setShowPodcastStudio(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#EFE9FA] dark:bg-[#271F3B] hover:bg-[#E4D8F8] dark:hover:bg-[#32274D] text-[#4C3575] dark:text-[#D9C8F7] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>Gerar Podcast</span>
                  </button>

                  <select
                    aria-label="Voz de estúdio"
                    value={ttsVoice}
                    onChange={(e) => setTtsVoice(e.target.value as TtsVoiceId)}
                    className="px-2 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs font-medium"
                  >
                    {TTS_VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Velocidade de leitura"
                    value={ttsRate}
                    onChange={(e) => setTtsRate(Number(e.target.value))}
                    className="px-2 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs font-mono"
                  >
                    <option value={0.75}>0.75x</option>
                    <option value={1}>1.0x</option>
                    <option value={1.25}>1.25x</option>
                    <option value={1.5}>1.5x</option>
                    <option value={1.75}>1.75x</option>
                    <option value={2}>2.0x</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setTtsLoop((l) => !l)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                      ttsLoop
                        ? 'bg-[#D9F2E5] dark:bg-[#183029] border-[#B2E1CA] dark:border-[#2A5344]'
                        : 'border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    <Repeat className="w-3 h-3" />
                    <span>Repetir</span>
                  </button>
                </div>
              </div>

              {/* Active Neural Studio Voice Mini-Player Bar */}
              {(ttsPlaying || ttsPaused || ttsLoading) && (
                <div className="rounded-2xl bg-[#F6F2FC] dark:bg-[#221D33] border border-[#D5C3F0] dark:border-[#3E325D] px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-xl bg-[#9674C4] text-white flex items-center justify-center shrink-0">
                      {ttsLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8] truncate">
                        {ttsLoading ? 'Gravando narração de estúdio...' : ttsActiveLabel}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="range"
                          min={0}
                          max={Math.max(1, ttsDuration)}
                          step={0.25}
                          value={Math.min(ttsCurrentTime, Math.max(1, ttsDuration))}
                          disabled={ttsLoading || ttsDuration <= 0}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            if (ttsAudioRef.current) ttsAudioRef.current.currentTime = next;
                            setTtsCurrentTime(next);
                          }}
                          aria-label="Progresso da narração"
                          className="w-full accent-[#9674C4] h-1.5 cursor-pointer"
                        />
                        <span className="text-[11px] font-mono text-[#697386] dark:text-[#A1A8BD] tabular-nums shrink-0">
                          {Math.floor(ttsCurrentTime / 60)}:
                          {String(Math.floor(ttsCurrentTime % 60)).padStart(2, '0')} /{' '}
                          {Math.floor(ttsDuration / 60)}:
                          {String(Math.floor(ttsDuration % 60)).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Chapters */}
              {(() => {
                const shownTableTitles = new Set<string>();
                const shownExampleIds = new Set<string>();
                const matchedSourceDoc = lesson.sourceDocumentId
                  ? state.libraryDocuments.find((d) => d.id === lesson.sourceDocumentId)
                  : undefined;

                return lesson.chapters.map((chapter, chapterIdx) => {
                  const chapterDone =
                    progress?.completedChapterIds.includes(chapter.id) ?? false;
                  const structuredBlocks = structureChapterParagraphs(chapter.paragraphs);
                  const chapterPageNum =
                    chapter.sourceReferences?.[0]?.pdfPageNumber ?? 1;
                  const chapterAnnotations = lessonNotes.filter(
                    (a) => !a.chapterId || a.chapterId === chapter.id || a.lessonId === lesson.id
                  );

                  const cleanKeyHighlights = (chapter.strategicHighlights ?? [])
                    .map((h) => cleanRawPdfText(h).replace(/\s+/g, ' ').trim())
                    .filter((h) => h.length >= 18 && !/^Estudo integral das p[áa]ginas/i.test(h))
                    .slice(0, 3);

                  // Resolve comparative table: use chapter's native table or attach curated subject table (deduped across chapters)
                  const fallbackTable = chapter.comparativeTable
                    ? null
                    : getComparativeTableForChapter(
                        lesson.subjectId,
                        chapterIdx,
                        chapter.title
                      );
                  const activeTable = chapter.comparativeTable
                    ? chapter.comparativeTable
                    : fallbackTable && !shownTableTitles.has(fallbackTable.title)
                    ? fallbackTable
                    : null;
                  const activeTrap =
                    !chapter.comparativeTable && fallbackTable && activeTable
                      ? fallbackTable.cebraspeTrap
                      : undefined;
                  if (activeTable) {
                    shownTableTitles.add(activeTable.title);
                  }

                  // Resolve worked Cebraspe exam example inline for EVERY chapter
                  const curatedExample = getWorkedExampleForChapter(
                    lesson.subjectId,
                    chapterIdx,
                    chapter.title
                  );
                  let inlineWorkedExample: WorkedCebraspeExample | null = null;
                  const fallbackQuestionId = lesson.questionIds[chapterIdx];
                  const fallbackQuestion = fallbackQuestionId
                    ? state.questions.find((item) => item.id === fallbackQuestionId)
                    : undefined;
                  if (curatedExample && !shownExampleIds.has(curatedExample.id)) {
                    inlineWorkedExample = curatedExample;
                    shownExampleIds.add(curatedExample.id);
                  } else if (fallbackQuestion) {
                    const q = fallbackQuestion;
                    inlineWorkedExample = {
                      id: `lesson-q-worked-${q.id}`,
                      subjectId: lesson.subjectId,
                      topicLabel: q.topic || chapter.title,
                      statement: q.statement,
                      answer: q.correctAnswer,
                      stepByStep: [
                        `1. Leitura atenta do comando: verifique termos absolutos, prazos, exceções e a competência descrita no item.`,
                        `2. Análise fundamentada: ${q.explanation}`,
                        `3. Veredito Cebraspe: portanto, o gabarito é ${q.correctAnswer}.`,
                      ],
                      trapAlert:
                        'No padrão Cebraspe, uma única exceção omitida ou palavra restritiva trocada invalida o item inteiro.',
                      legalBasis: q.legalBasis || chapter.legalReferences?.[0] || lesson.title,
                    };
                  } else if (curatedExample) {
                    inlineWorkedExample = curatedExample;
                  }

                  return (
                    <article
                      key={chapter.id}
                      data-lesson-chapter-id={chapter.id}
                      data-lesson-chapter-label={`${chapter.number} · ${chapter.title}`}
                      data-lesson-page-number={String(chapterPageNum)}
                      className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 sm:p-8 space-y-5 sm:space-y-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5E7F0] dark:border-[#2C3044]">
                        <div>
                          <p className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                            Capítulo {chapter.number} · ~{chapter.estimatedMinutes} min
                            {(chapter.didacticRewriteVersion ?? 0) >= 2
                              ? ' · Prof. Caio Mendes'
                              : ''}
                          </p>
                          <h3 className="text-lg sm:text-xl font-semibold mt-1 leading-snug">
                            {cleanRawPdfText(chapter.title)}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (ttsActiveTargetId === chapter.id && (ttsPlaying || ttsPaused)) {
                              togglePauseResumeTts();
                              return;
                            }
                            void speakChapterText(
                              `${chapter.title}. ${
                                chapter.didacticSummaryLead ? `${chapter.didacticSummaryLead}. ` : ''
                              }${structuredBlocks
                                .map((b) => (b.items ? b.items.join('. ') : b.text ?? ''))
                                .join(' ')}`,
                              chapter.id,
                              `Cap. ${chapter.number} · ${cleanRawPdfText(chapter.title)}`
                            );
                          }}
                          className={`text-xs font-medium inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors ${
                            ttsActiveTargetId === chapter.id
                              ? 'bg-[#E9DFF8] dark:bg-[#2D2340] text-[#4C3575] dark:text-[#D5C3F5]'
                              : 'text-[#697386] dark:text-[#A1A8BD] hover:text-[#9674C4] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]'
                          }`}
                        >
                          {ttsActiveTargetId === chapter.id && ttsLoading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Preparando voz...</span>
                            </>
                          ) : ttsActiveTargetId === chapter.id && ttsPlaying ? (
                            <>
                              <Pause className="w-3.5 h-3.5 fill-current" />
                              <span>Pausar capítulo</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Ouvir capítulo</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Didactic Summary Lead ("Ideia central em 10 segundos") */}
                      {chapter.didacticSummaryLead && (
                        <div className="rounded-2xl bg-[#E9DFF8]/45 dark:bg-[#241E36] border border-[#D5C3F0] dark:border-[#3E325D] px-4 py-3.5 space-y-1">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6E4EA0] dark:text-[#C5AEED]">
                            Ideia central em 10 segundos
                          </p>
                          <p className="text-sm leading-relaxed text-[#252638] dark:text-[#F1F2F8] font-medium">
                            {chapter.didacticSummaryLead}
                          </p>
                        </div>
                      )}

                      {/* TDAH-Friendly Quick Orientation Map before reading (shown when no didactic lead yet) */}
                      {!chapter.didacticSummaryLead && cleanKeyHighlights.length > 0 && (
                        <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2">
                          <p className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED] flex items-center gap-1.5">
                            <Compass className="w-3.5 h-3.5" />
                            <span>Foco de leitura · Pontos centrais deste capítulo</span>
                          </p>
                          <ul className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-[#3A4154] dark:text-[#CFD4E3]">
                            {cleanKeyHighlights.map((hl, hIdx) => (
                              <li key={hIdx} className="flex items-start gap-2">
                                <span className="text-[#9674C4] font-semibold mt-0.5">•</span>
                                <span>{hl}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Continuous, Organized Reading Blocks with Smart Bolding & Live Colored Highlights */}
                      <div className="space-y-4 max-w-[68ch]">
                        {structuredBlocks.map((block, bIdx) => {
                          const anchorId = `exp-${lesson.id}-${chapter.id}-p-${block.rawSourceIndex}`;
                          const isPulsed = returnHighlightAnchorId === anchorId;
                          const isLastBlock = bIdx === structuredBlocks.length - 1;
                          const pRefs: SourceReference[] | undefined =
                            chapter.paragraphReferences?.[block.rawSourceIndex] ??
                            (isLastBlock ? chapter.sourceReferences : undefined);

                          if (block.kind === 'page_marker' && block.pageNumber) {
                            return (
                              <div
                                key={`pg-${bIdx}`}
                                className="pt-2 flex items-center gap-3 text-[11px] text-[#7D869B] dark:text-[#8E96AD] select-none"
                              >
                                <span className="h-px flex-1 bg-[#ECEEF5] dark:bg-[#272B3E]" />
                                {lesson.sourceDocumentId ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openPdfDocument({
                                        documentId: lesson.sourceDocumentId!,
                                        driveFileId: matchedSourceDoc?.driveFileId,
                                        fileName:
                                          lesson.sourceFileName ??
                                          matchedSourceDoc?.fileName ??
                                          lesson.title,
                                        pageNumber: block.pageNumber!,
                                        chapterOrSection: chapter.title,
                                        subjectId: lesson.subjectId,
                                        lessonId: lesson.id,
                                        sourceKind: 'pdf_curso',
                                      })
                                    }
                                    className="font-mono tabular-nums hover:text-[#7B58AD] dark:hover:text-[#C5AEED] transition-colors"
                                  >
                                    Página {block.pageNumber} do material original
                                  </button>
                                ) : (
                                  <span className="font-mono tabular-nums">
                                    Página {block.pageNumber}
                                  </span>
                                )}
                                <span className="h-px flex-1 bg-[#ECEEF5] dark:bg-[#272B3E]" />
                              </div>
                            );
                          }

                          if (block.kind === 'heading' && block.text) {
                            return (
                              <h4
                                key={`hd-${bIdx}`}
                                className="pt-3 text-base font-semibold text-[#252638] dark:text-[#F1F2F8] tracking-tight leading-snug"
                              >
                                {block.text}
                              </h4>
                            );
                          }

                          if (block.kind === 'list' && block.items && block.items.length > 0) {
                            return (
                              <ul
                                key={`ls-${bIdx}`}
                                className="space-y-2.5 pl-4 border-l border-[#E5E7F0] dark:border-[#2C3044] my-2"
                              >
                                {block.items.map((itemText, iIdx) => (
                                  <li key={iIdx} className="leading-relaxed">
                                    <RichParagraph
                                      as="span"
                                      text={itemText}
                                      glossary={lesson.glossary}
                                      smartBolding={smartBoldingEnabled}
                                      annotations={chapterAnnotations}
                                      onClickAnnotation={(ann, rect) => {
                                        setPendingSelection(null);
                                        setEditingAnnotation({ annotation: ann, rect });
                                      }}
                                    />
                                  </li>
                                ))}
                              </ul>
                            );
                          }

                          return (
                            <div
                              key={`pr-${bIdx}`}
                              id={anchorId}
                              className={`rounded-xl transition-all ${
                                isPulsed
                                  ? 'bg-[#E9DFF8]/45 dark:bg-[#2D2340]/70 p-2 -mx-2 ring-2 ring-[#9674C4]'
                                  : ''
                              }`}
                            >
                              <RichParagraph
                                text={block.text ?? ''}
                                glossary={lesson.glossary}
                                smartBolding={smartBoldingEnabled}
                                annotations={chapterAnnotations}
                                onClickAnnotation={(ann, rect) => {
                                  setPendingSelection(null);
                                  setEditingAnnotation({ annotation: ann, rect });
                                }}
                              />
                              <SourceReferenceBar
                                references={pRefs}
                                context={{
                                  subjectId: lesson.subjectId,
                                  lessonId: lesson.id,
                                  chapterId: chapter.id,
                                  chapterLabel: `${chapter.number} · ${chapter.title}`,
                                  returnAnchorId: anchorId,
                                }}
                                compact
                              />
                            </div>
                          );
                        })}
                      </div>

                      {/* Cebraspe Classic Watchout from Didactic Rewrite */}
                      {chapter.didacticWatchout && (
                        <div className="rounded-2xl bg-[#F8DFE7]/55 dark:bg-[#331E29] border border-[#EABCCB] dark:border-[#5D3345] px-4 py-3.5 flex items-start gap-3">
                          <ShieldAlert className="w-4 h-4 text-[#9E3254] dark:text-[#F3B0C4] shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold text-[#7D2440] dark:text-[#F3B0C4]">
                              Pegadinha clássica do Cebraspe
                            </p>
                            <p className="text-sm leading-relaxed text-[#3B232E] dark:text-[#F5DCE4]">
                              {chapter.didacticWatchout}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Quick 15-second Takeaways ("Leve para a prova") */}
                      {chapter.didacticTakeaways && chapter.didacticTakeaways.length > 0 && (
                        <div className="rounded-2xl bg-[#D9F2E5]/45 dark:bg-[#172B24] border border-[#B2E1CA] dark:border-[#2A5344] px-4 py-3.5 space-y-2">
                          <p className="text-xs font-semibold text-[#1D5C3E] dark:text-[#98E2BD] flex items-center gap-1.5">
                            <ListChecks className="w-4 h-4 shrink-0" />
                            <span>Leve para a prova · Revisão em 15 segundos</span>
                          </p>
                          <ul className="space-y-1.5 text-sm leading-relaxed text-[#1F3A2D] dark:text-[#D9F2E5]">
                            {chapter.didacticTakeaways.map((item, tIdx) => (
                              <li key={tIdx} className="flex items-start gap-2">
                                <span className="text-[#2E855E] dark:text-[#7AD3A8] font-bold mt-0.5">
                                  ✓
                                </span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Interactive Diagram if present */}
                      {chapter.includeInteractiveDiagram && (
                        <InteractiveLegislativeDiagram
                          references={chapter.diagramReferences ?? chapter.sourceReferences}
                          sourceContext={{
                            subjectId: lesson.subjectId,
                            lessonId: lesson.id,
                            chapterId: chapter.id,
                            chapterLabel: `${chapter.number} · ${chapter.title}`,
                            returnAnchorId: `exp-${lesson.id}-${chapter.id}-diagram`,
                          }}
                          highlighted={
                            returnHighlightAnchorId === `exp-${lesson.id}-${chapter.id}-diagram`
                          }
                        />
                      )}

                      {/* Comparative Table ("Para Não Confundir") */}
                      {activeTable && (
                        <ComparativeTableView
                          table={activeTable}
                          cebraspeTrap={activeTrap}
                          sourceContext={{
                            subjectId: lesson.subjectId,
                            lessonId: lesson.id,
                            chapterId: chapter.id,
                            chapterLabel: `${chapter.number} · ${chapter.title}`,
                            returnAnchorId: `exp-${lesson.id}-${chapter.id}-table`,
                          }}
                          highlighted={
                            returnHighlightAnchorId === `exp-${lesson.id}-${chapter.id}-table`
                          }
                        />
                      )}

                      {/* Pedagogical Blocks */}
                      <div className="grid grid-cols-1 gap-3.5 pt-1">
                        {chapter.pedagogicalBlocks.map((block) => {
                          const anchorId = `exp-${lesson.id}-${chapter.id}-pb-${block.id}`;
                          return (
                            <PedagogicalCalloutCard
                              key={block.id}
                              block={block}
                              sourceContext={{
                                subjectId: lesson.subjectId,
                                lessonId: lesson.id,
                                chapterId: chapter.id,
                                chapterLabel: `${chapter.number} · ${chapter.title}`,
                                returnAnchorId: anchorId,
                              }}
                              highlighted={returnHighlightAnchorId === anchorId}
                            />
                          );
                        })}
                      </div>

                      {/* Inline Worked Cebraspe Exam Example */}
                      {inlineWorkedExample && (
                        <WorkedCebraspeExampleCard example={inlineWorkedExample} />
                      )}

                      {/* Expandable Examples */}
                      {chapter.expandableExamples?.map((ex) => {
                        const anchorId = `exp-${lesson.id}-${chapter.id}-ex-${ex.id}`;
                        return (
                          <ExpandableExampleCard
                            key={ex.id}
                            example={ex}
                            sourceContext={{
                              subjectId: lesson.subjectId,
                              lessonId: lesson.id,
                              chapterId: chapter.id,
                              chapterLabel: `${chapter.number} · ${chapter.title}`,
                              returnAnchorId: anchorId,
                            }}
                            highlighted={returnHighlightAnchorId === anchorId}
                          />
                        );
                      })}

                    {/* Legal References */}
                    {chapter.legalReferences && chapter.legalReferences.length > 0 && (
                      <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2">
                        <p className="text-xs font-semibold text-[#697386] dark:text-[#A1A8BD]">
                          Referências normativas e rastreabilidade
                        </p>
                        <ul className="text-xs space-y-1 text-[#4A5268] dark:text-[#C8CEE0]">
                          {chapter.legalReferences.map((ref, i) => (
                            <li key={i}>• {ref}</li>
                          ))}
                        </ul>
                        <SourceReferenceBar
                          references={chapter.sourceReferences}
                          context={{
                            subjectId: lesson.subjectId,
                            lessonId: lesson.id,
                            chapterId: chapter.id,
                            chapterLabel: `${chapter.number} · ${chapter.title}`,
                            returnAnchorId: `exp-${lesson.id}-${chapter.id}-p-0`,
                          }}
                          compact
                        />
                      </div>
                    )}

                    {/* Complete Chapter Button (+20 XP once per chapter) */}
                    <div className="pt-3 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-3">
                      <span className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                        {chapterDone
                          ? 'Capítulo concluído · XP já creditado (proteção anti-farming ativa)'
                          : 'Ao concluir a leitura deste capítulo: +20 XP'}
                      </span>
                      <button
                        type="button"
                        onClick={() => completeChapter(lesson.id, chapter.id)}
                        disabled={chapterDone}
                        className={`px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                          chapterDone
                            ? 'bg-[#D9F2E5] dark:bg-[#183029] text-[#246648] dark:text-[#9FD8BD] cursor-default'
                            : 'bg-[#9674C4] hover:bg-[#815EB2] text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{chapterDone ? 'Capítulo concluído' : 'Marcar capítulo como concluído'}</span>
                      </button>
                    </div>
                    </article>
                  );
                });
              })()}

              {/* Mind Map */}
              {lesson.mindMap && (
                <InteractiveMindMap
                  centralTopic={lesson.mindMap.centralTopic}
                  branches={lesson.mindMap.branches}
                />
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveLessonStage('recuperacao')}
                  className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
                >
                  Avançar para 3. Recuperação ativa
                </button>
              </div>
            </div>
          )}

          {/* STAGE 3: RECUPERAÇÃO ATIVA */}
          {activeLessonStage === 'recuperacao' && (
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-lg font-semibold">3. Recuperação ativa</h2>
                <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
                  Tente formular a resposta mentalmente ou em voz alta antes de revelar os pontos-chave.
                </p>
              </div>

              <div className="space-y-4">
                {lesson.activeRecall.map((item, idx) => {
                  const revealed = revealedRecall[item.id] ?? false;
                  const done = progress?.completedRecallIds.includes(item.id) ?? false;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] p-5 space-y-3"
                    >
                      <p className="text-sm font-semibold">
                        0{idx + 1}. {item.prompt}
                      </p>

                      {!revealed ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedRecall((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="px-3.5 py-2 rounded-lg bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium hover:border-[#9674C4]"
                        >
                          Revelar pontos esperados
                        </button>
                      ) : (
                        <div className="space-y-3 pt-1">
                          <ul className="space-y-1.5 text-sm text-[#252638] dark:text-[#E5E7F0]">
                            {item.expectedKeyPoints.map((pt, pIdx) => (
                              <li key={pIdx} className="flex items-start gap-2">
                                <span className="text-[#9674C4]">•</span>
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>
                          <button
                            type="button"
                            onClick={() => completeRecallPrompt(lesson.id, item.id)}
                            disabled={done}
                            className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                              done
                                ? 'bg-[#D9F2E5] dark:bg-[#183029] text-[#246648] dark:text-[#9FD8BD]'
                                : 'bg-[#9674C4] text-white hover:bg-[#815EB2]'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{done ? 'Recuperação confirmada' : 'Consegui recordar e revisar'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    markStageComplete(lesson.id, 'recuperacao');
                    setActiveLessonStage('exercicios');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
                >
                  Avançar para 4. Exercícios de fixação
                </button>
              </div>
            </div>
          )}

          {/* STAGE 4 & 7: EXERCÍCIOS DE FIXAÇÃO / SIMULADO DA AULA */}
          {(activeLessonStage === 'exercicios' || activeLessonStage === 'simulado') && (
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">
                    {activeLessonStage === 'simulado'
                      ? '7. Simulado da aula (Padrão Cebraspe)'
                      : recoveryMode
                      ? 'Trilha de Recuperação Direcionada'
                      : '4. Exercícios de fixação (Meta: ' + state.settings.masteryThreshold + '%)'}
                  </h2>
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                    Itens demonstrativos · Pontuação Cebraspe (+1 certo · −1 errado · 0 em branco)
                  </p>
                </div>
                {practiceSubmitted && (
                  <button
                    type="button"
                    onClick={() => resetPracticeAttempt(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Refazer bateria completa</span>
                  </button>
                )}
              </div>

              {/* Targeted Recovery Banner if below threshold */}
              {practiceSubmitted && lastResult && !lastResult.passed && (
                <div className="rounded-xl bg-[#F5E8BB]/65 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] p-4 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A6D1B] dark:text-[#F5E8BB]" />
                    <div className="text-sm">
                      <p className="font-semibold">
                        Aproveitamento de {lastResult.accuracy}% — abaixo da meta de{' '}
                        {state.settings.masteryThreshold}%
                      </p>
                      <p className="text-xs mt-1 text-[#4A4125] dark:text-[#E8DDA9]">
                        Os {lastResult.missedIds.length} item(ns) errados ou em branco entraram no seu acompanhamento. Revise os comentários abaixo e acione a trilha de recuperação focada apenas nesses pontos.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => resetPracticeAttempt(true)}
                      className="px-3.5 py-2 rounded-lg bg-[#9674C4] text-white text-xs font-medium hover:bg-[#815EB2]"
                    >
                      Praticar apenas os {lastResult.missedIds.length} erros agora
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLessonStage('teoria')}
                      className="px-3.5 py-2 rounded-lg bg-white dark:bg-[#1A1C28] border border-[#E4D191] dark:border-[#574828] text-xs font-medium"
                    >
                      Rever capítulos da teoria
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-5">
                {activeQuestions.map((q, idx) => {
                  const chosen = practiceAnswers[q.id];
                  const isCorrect =
                    practiceSubmitted && chosen && chosen !== 'EM_BRANCO'
                      ? chosen === q.correctAnswer
                      : null;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] p-5 space-y-4"
                    >
                      <div className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                        Item 0{idx + 1} · {q.topic}
                      </div>
                      <p className="text-sm sm:text-[15px] leading-relaxed">{q.statement}</p>

                      <div className="flex flex-wrap gap-2">
                        {(['CERTO', 'ERRADO', 'EM_BRANCO'] as CebraspeAnswer[]).map((opt) => {
                          const selected = chosen === opt;
                          const label =
                            opt === 'CERTO'
                              ? 'CERTO'
                              : opt === 'ERRADO'
                              ? 'ERRADO'
                              : 'EM BRANCO';
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={practiceSubmitted}
                              onClick={() =>
                                setPracticeAnswers((prev) => ({ ...prev, [q.id]: opt }))
                              }
                              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                                selected
                                  ? 'bg-[#9674C4] text-white border-[#9674C4]'
                                  : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
                              } disabled:opacity-80`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      {practiceSubmitted && (
                        <div
                          className={`rounded-xl p-3.5 border text-xs space-y-1 ${
                            isCorrect === true
                              ? 'bg-[#D9F2E5]/70 dark:bg-[#183029] border-[#B2E1CA] dark:border-[#2A5344]'
                              : isCorrect === false
                              ? 'bg-[#F8DFE7]/70 dark:bg-[#36202A] border-[#EABCCB] dark:border-[#5D3345]'
                              : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044]'
                          }`}
                        >
                          <p className="font-semibold">
                            Gabarito: {q.correctAnswer} ·{' '}
                            {isCorrect === true
                              ? 'Correto (+1)'
                              : isCorrect === false
                              ? 'Incorreto (−1 · adicionado ao Caderno de Erros)'
                              : 'Em branco (0)'}
                          </p>
                          <p className="leading-relaxed text-[#252638] dark:text-[#E5E7F0]">
                            {q.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {!practiceSubmitted ? (
                  <button
                    type="button"
                    onClick={() => handleSubmitPractice(activeLessonStage === 'simulado')}
                    className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
                  >
                    Corrigir bateria
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeLessonStage === 'exercicios') {
                        setActiveLessonStage('flashcards');
                      } else {
                        onBackToPath();
                      }
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
                  >
                    {activeLessonStage === 'exercicios'
                      ? 'Avançar para 5. Flashcards'
                      : 'Voltar à trilha e ver desbloqueio'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STAGE 5: FLASHCARDS DA AULA */}
          {activeLessonStage === 'flashcards' && (
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">5. Flashcards da aula</h2>
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                    Cartão {Math.min(cardIdx + 1, lessonFlashcards.length)} de {lessonFlashcards.length} · +5 XP por revisão agendada
                  </p>
                </div>
              </div>

              {lessonFlashcards[cardIdx] && (
                <div className="space-y-4">
                  <div
                    onClick={() => setCardFlipped((f) => !f)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setCardFlipped((f) => !f);
                      }
                    }}
                    className="min-h-[210px] rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] p-6 flex flex-col justify-between cursor-pointer hover:border-[#9674C4] transition-colors"
                  >
                    <span className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                      {cardFlipped ? 'Resposta' : 'Frente · Clique para virar'}
                    </span>
                    <p className="text-base font-reading leading-relaxed my-4">
                      {cardFlipped
                        ? lessonFlashcards[cardIdx].back
                        : lessonFlashcards[cardIdx].front.replace(/\{\{([^}]+)\}\}/g, '[...]')}
                    </p>
                    <span className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                      Formato: {lessonFlashcards[cardIdx].type.replace('_', '/')}
                    </span>
                  </div>

                  {cardFlipped && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'errei', label: 'Errei (1d)', cls: 'bg-[#F8DFE7] dark:bg-[#36202A]' },
                          { id: 'dificil', label: 'Difícil', cls: 'bg-[#F5E8BB] dark:bg-[#332B19]' },
                          { id: 'bom', label: 'Bom', cls: 'bg-[#DCEBFA] dark:bg-[#1D2B3D]' },
                          { id: 'facil', label: 'Fácil', cls: 'bg-[#D9F2E5] dark:bg-[#183029]' },
                        ] as const
                      ).map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => {
                            reviewFlashcard(lessonFlashcards[cardIdx].id, btn.id);
                            setCardFlipped(false);
                            if (cardIdx + 1 < lessonFlashcards.length) {
                              setCardIdx(cardIdx + 1);
                            } else {
                              markStageComplete(lesson.id, 'flashcards');
                              setCardIdx(0);
                            }
                          }}
                          className={`py-2.5 px-3 rounded-xl text-xs font-semibold border border-[#E5E7F0] dark:border-[#2C3044] ${btn.cls}`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    markStageComplete(lesson.id, 'flashcards');
                    setActiveLessonStage('turbo');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
                >
                  Concluir Flashcards e ir para 6. Revisão turbo
                </button>
              </div>
            </div>
          )}

          {/* STAGE 6: REVISÃO TURBO */}
          {activeLessonStage === 'turbo' && (
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-lg font-semibold">6. Revisão turbo (Síntese de alto rendimento)</h2>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-1">
                  Leia os pontos-chave abaixo em menos de 3 minutos antes do simulado final da aula.
                </p>
              </div>

              <ul className="space-y-3">
                {lesson.turboReview.map((point, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl bg-[#E9DFF8]/45 dark:bg-[#2D2340]/60 border border-[#DCCCF4] dark:border-[#49376B] px-4 py-3 text-sm leading-relaxed flex items-start gap-3"
                  >
                    <span className="font-mono text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED] mt-0.5">
                      0{idx + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    markStageComplete(lesson.id, 'turbo');
                    setActiveLessonStage('simulado');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
                >
                  Concluir Revisão turbo e ir para 7. Simulado da aula
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Panel: Exact Requirements to Unlock Next Lesson */}
        {!state.pomodoro.distractionFree && (
          <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4 lg:sticky lg:top-20">
            <div>
              <h3 className="text-sm font-semibold">
                Desbloqueio da próxima aula
              </h3>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                {checklist.ready
                  ? 'Todos os critérios foram atendidos — próxima aula liberada!'
                  : `Limiar configurado: ${state.settings.masteryThreshold}% de acerto nos exercícios.`}
              </p>
            </div>

            <ul className="space-y-2.5">
              {checklist.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs">
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#2E855E] dark:text-[#7AD3A8] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#C1C7D6] dark:text-[#454B63] shrink-0 mt-0.5" />
                  )}
                  <span
                    className={
                      item.done
                        ? 'text-[#697386] dark:text-[#A1A8BD] line-through'
                        : 'text-[#252638] dark:text-[#F1F2F8]'
                    }
                  >
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-3 border-t border-[#E5E7F0] dark:border-[#2C3044] text-xs text-[#697386] dark:text-[#A1A8BD]">
              Concluir toda a aula com domínio garante <strong className="text-[#252638] dark:text-[#F1F2F8]">+100 XP</strong>.
            </div>
          </aside>
        )}
      </div>

      {/* Floating Mouse/Touch Selection Toolbar + Inline "Pesquisar na IA" Popup */}
      <LessonSelectionToolbar
        selection={pendingSelection}
        lessonTitle={lesson.title}
        onHighlight={handleSaveLessonHighlight}
        onCreateFlashcard={(quoteText, answerText) => {
          addFlashcard({
            subjectId: lesson.subjectId,
            lessonId: lesson.id,
            type: 'aberta',
            front: `O que significa / como cai: "${quoteText.slice(0, 180)}"?`,
            back: answerText,
            tags: ['Prof. Caio', 'Pesquisa rápida'],
          });
          pushToast({
            title: 'Flashcard salvo na disciplina!',
            tone: 'lavender',
          });
        }}
        onClose={() => setPendingSelection(null)}
      />

      {/* Click-to-Edit Colored Highlight Popover */}
      <LessonAnnotationEditPopover
        annotation={editingAnnotation?.annotation ?? null}
        anchorRect={editingAnnotation?.rect ?? null}
        onUpdate={(id, updates) => {
          updatePdfAnnotation(id, updates);
          setEditingAnnotation((prev) =>
            prev && prev.annotation.id === id
              ? { ...prev, annotation: { ...prev.annotation, ...updates } }
              : prev
          );
        }}
        onDelete={(id) => deletePdfAnnotation(id)}
        onClose={() => setEditingAnnotation(null)}
      />
    </div>
  );
};
