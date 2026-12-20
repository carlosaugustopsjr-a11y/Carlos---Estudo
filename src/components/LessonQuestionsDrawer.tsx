import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileQuestion,
  MinusCircle,
  Plus,
  RotateCcw,
  Scale,
  Send,
  TrendingDown,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { CebraspeAnswer, Lesson } from '../types/study';
import {
  buildPracticePoolForLesson,
  type CebraspePracticeItem,
} from '../data/cebraspeQuestionBank';

const METRICS_STORAGE_KEY = 'cq2027_cebraspe_lesson_metrics_v1';

interface AttemptRecord {
  id: string;
  questionId: string;
  lessonId: string;
  lessonTitle: string;
  subjectId: string;
  topic: string;
  answer: CebraspeAnswer;
  isCorrect: boolean | null; // null = Em branco
  scoreDelta: number; // +1, -1, 0
  submittedAt: string;
}

interface SubmissionSummary {
  id: string;
  lessonId: string;
  lessonTitle: string;
  subjectId: string;
  submittedAt: string;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  netScore: number;
}

interface StoredQuizMetrics {
  attempts: AttemptRecord[];
  submissions: SubmissionSummary[];
}

function loadMetrics(): StoredQuizMetrics {
  try {
    const raw = window.localStorage.getItem(METRICS_STORAGE_KEY);
    if (!raw) return { attempts: [], submissions: [] };
    const parsed = JSON.parse(raw) as Partial<StoredQuizMetrics>;
    return {
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    };
  } catch {
    return { attempts: [], submissions: [] };
  }
}

function saveMetrics(data: StoredQuizMetrics): void {
  try {
    window.localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors safely
  }
}

interface TopicStat {
  topic: string;
  subjectId: string;
  answered: number;
  correct: number;
  wrong: number;
  netScore: number;
  accuracyPct: number;
}

interface LessonQuestionsDrawerProps {
  lesson: Lesson;
}

export const LessonQuestionsDrawer: React.FC<LessonQuestionsDrawerProps> = ({
  lesson,
}) => {
  const { state, pdfViewerRequest } = useStudy();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'praticar' | 'metricas'>('praticar');
  const [filterMode, setFilterMode] = useState<'todas' | 'erros'>('todas');
  const [metricsScope, setMetricsScope] = useState<'aula' | 'disciplina' | 'geral'>(
    'aula'
  );

  // Number of visible questions (starts at 6, user can load more freely "à vontade")
  const [visibleCount, setVisibleCount] = useState(6);
  const [answers, setAnswers] = useState<Record<string, CebraspeAnswer>>({});
  const [submitted, setSubmitted] = useState(false);
  const [lastResult, setLastResult] = useState<SubmissionSummary | null>(null);
  const [metrics, setMetrics] = useState<StoredQuizMetrics>(() => loadMetrics());

  const subject = useMemo(
    () => state.subjects.find((s) => s.id === lesson.subjectId),
    [state.subjects, lesson.subjectId]
  );

  // Reset draft answers when switching to another lesson
  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
    setLastResult(null);
    setVisibleCount(6);
    setFilterMode('todas');
  }, [lesson.id]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const fullPool: CebraspePracticeItem[] = useMemo(
    () => buildPracticePoolForLesson(lesson, state.questions),
    [lesson, state.questions]
  );

  // Question IDs previously missed by the student (latest attempt was wrong)
  const missedQuestionIds = useMemo(() => {
    const latestByQ = new Map<string, boolean>();
    for (const att of metrics.attempts) {
      if (att.isCorrect !== null) {
        latestByQ.set(att.questionId, att.isCorrect);
      }
    }
    const missed = new Set<string>();
    for (const [qId, ok] of latestByQ.entries()) {
      if (!ok) missed.add(qId);
    }
    return missed;
  }, [metrics.attempts]);

  const filteredPool = useMemo(() => {
    if (filterMode === 'erros') {
      const onlyMissed = fullPool.filter((q) => missedQuestionIds.has(q.id));
      return onlyMissed;
    }
    return fullPool;
  }, [fullPool, filterMode, missedQuestionIds]);

  const visibleItems = useMemo(
    () => filteredPool.slice(0, visibleCount),
    [filteredPool, visibleCount]
  );

  const answeredInRound = useMemo(() => {
    return visibleItems.filter((item) => {
      const ans = answers[item.id];
      return ans === 'CERTO' || ans === 'ERRADO';
    });
  }, [visibleItems, answers]);

  const selectAnswer = (questionId: string, choice: 'CERTO' | 'ERRADO') => {
    if (submitted) return;
    setAnswers((prev) => {
      // Clicking the same option again leaves it blank (Em branco)
      if (prev[questionId] === choice) {
        const next = { ...prev };
        delete next[questionId];
        return next;
      }
      return { ...prev, [questionId]: choice };
    });
  };

  const handleSubmitRound = () => {
    if (answeredInRound.length === 0) return;

    const now = new Date().toISOString();
    let correctCount = 0;
    let wrongCount = 0;
    const newAttempts: AttemptRecord[] = [];

    for (const item of answeredInRound) {
      const userAns = answers[item.id];
      const isCorrect = userAns === item.correctAnswer;
      if (isCorrect) correctCount += 1;
      else wrongCount += 1;

      newAttempts.push({
        id: `att-${Date.now()}-${item.id}-${Math.random().toString(36).slice(2, 6)}`,
        questionId: item.id,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        subjectId: lesson.subjectId,
        topic: item.topic,
        answer: userAns,
        isCorrect,
        scoreDelta: isCorrect ? 1 : -1,
        submittedAt: now,
      });
    }

    const blankCount = visibleItems.length - answeredInRound.length;
    const netScore = correctCount - wrongCount;

    const summary: SubmissionSummary = {
      id: `sub-${Date.now()}`,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      subjectId: lesson.subjectId,
      submittedAt: now,
      answeredCount: answeredInRound.length,
      correctCount,
      wrongCount,
      blankCount,
      netScore,
    };

    const updated: StoredQuizMetrics = {
      attempts: [...metrics.attempts, ...newAttempts].slice(-1500),
      submissions: [summary, ...metrics.submissions].slice(0, 120),
    };

    setMetrics(updated);
    saveMetrics(updated);
    setLastResult(summary);
    setSubmitted(true);
  };

  const handleStartNewRound = (mode: 'todas' | 'erros' = 'todas') => {
    setFilterMode(mode);
    setAnswers({});
    setSubmitted(false);
    setLastResult(null);
    setActiveTab('praticar');
  };

  // Compute scoped metrics ("Onde estou errando mais" vs "Onde estou acertando mais")
  const scopedMetrics = useMemo(() => {
    const filteredAttempts = metrics.attempts.filter((a) => {
      if (a.isCorrect === null) return false;
      if (metricsScope === 'aula') return a.lessonId === lesson.id;
      if (metricsScope === 'disciplina') return a.subjectId === lesson.subjectId;
      return true;
    });

    const filteredSubmissions = metrics.submissions.filter((s) => {
      if (metricsScope === 'aula') return s.lessonId === lesson.id;
      if (metricsScope === 'disciplina') return s.subjectId === lesson.subjectId;
      return true;
    });

    const totalAnswered = filteredAttempts.length;
    const totalCorrect = filteredAttempts.filter((a) => a.isCorrect === true).length;
    const totalWrong = filteredAttempts.filter((a) => a.isCorrect === false).length;
    const totalNetScore = totalCorrect - totalWrong;
    const accuracyPct =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    const byTopic = new Map<string, TopicStat>();
    for (const att of filteredAttempts) {
      const key = `${att.subjectId}::${att.topic}`;
      const existing = byTopic.get(key) ?? {
        topic: att.topic,
        subjectId: att.subjectId,
        answered: 0,
        correct: 0,
        wrong: 0,
        netScore: 0,
        accuracyPct: 0,
      };
      existing.answered += 1;
      if (att.isCorrect) existing.correct += 1;
      else existing.wrong += 1;
      existing.netScore = existing.correct - existing.wrong;
      existing.accuracyPct = Math.round((existing.correct / existing.answered) * 100);
      byTopic.set(key, existing);
    }

    const topicList = Array.from(byTopic.values());

    const weakestTopics = [...topicList]
      .filter((t) => t.wrong > 0)
      .sort((a, b) => {
        if (a.accuracyPct !== b.accuracyPct) return a.accuracyPct - b.accuracyPct;
        return b.wrong - a.wrong;
      });

    const strongestTopics = [...topicList]
      .filter((t) => t.correct > 0)
      .sort((a, b) => {
        if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
        return b.correct - a.correct;
      });

    return {
      totalAnswered,
      totalCorrect,
      totalWrong,
      totalNetScore,
      accuracyPct,
      weakestTopics,
      strongestTopics,
      recentSubmissions: filteredSubmissions.slice(0, 8),
    };
  }, [metrics, metricsScope, lesson.id, lesson.subjectId]);

  const lessonMissedCount = useMemo(
    () => fullPool.filter((q) => missedQuestionIds.has(q.id)).length,
    [fullPool, missedQuestionIds]
  );

  // Hide floating trigger while PDF modal, distraction-free mode, or fullscreen Pomodoro is open
  if (pdfViewerRequest || state.pomodoro.fullscreenOpen || state.pomodoro.distractionFree) {
    return null;
  }

  return (
    <>
      {/* Floating Per-Lesson Cebraspe Questions Button (positioned above FloatingAgendaWidget) */}
      <div className="fixed bottom-[calc(7.6rem+env(safe-area-inset-bottom))] lg:bottom-20 left-3 sm:left-4 z-30">
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Abrir questões estilo Cebraspe desta aula (prática livre + nota e métricas)"
          className="group flex items-center gap-2 px-3.5 sm:px-4 h-11 rounded-2xl bg-[#9674C4] hover:bg-[#7F5CAF] text-white shadow-lg shadow-[#9674C4]/30 border border-white/20 transition-all hover:scale-[1.02] active:scale-[0.99]"
        >
          <FileQuestion className="w-4 h-4 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
            Questões da aula
          </span>
          <span className="font-mono text-[11px] bg-white/20 px-2 py-0.5 rounded-lg tabular-nums">
            {fullPool.length}
          </span>
        </button>
      </div>

      {/* Slide-over Practice & Metrics Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Questões Cebraspe — ${lesson.title}`}
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl h-full bg-white dark:bg-[#1A1C28] border-l border-[#E5E7F0] dark:border-[#2C3044] shadow-2xl flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#151722] shrink-0 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                    <span>Estilo Cebraspe · Certo / Errado</span>
                    <span>·</span>
                    <span className="truncate">{subject?.shortName ?? 'Disciplina'}</span>
                  </div>
                  <h2 className="text-base font-semibold text-[#252638] dark:text-[#F1F2F8] truncate mt-0.5">
                    {lesson.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar painel de questões"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:bg-[#ECEEF5] dark:hover:bg-[#222536] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs: Praticar Livre vs Ver Métricas */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex p-1 rounded-xl bg-[#ECEEF5] dark:bg-[#222536]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('praticar')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      activeTab === 'praticar'
                        ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                        : 'text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Praticar livre</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('metricas')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      activeTab === 'metricas'
                        ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                        : 'text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Ver métricas</span>
                    {metrics.attempts.length > 0 && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E9DFF8] dark:bg-[#2D2340] text-[#5E3F91] dark:text-[#D5C0FA]">
                        {metrics.attempts.filter((a) => a.lessonId === lesson.id).length}
                      </span>
                    )}
                  </button>
                </div>

                {activeTab === 'praticar' && lessonMissedCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleStartNewRound(filterMode === 'erros' ? 'todas' : 'erros')
                    }
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      filterMode === 'erros'
                        ? 'bg-[#F8DFE7] dark:bg-[#36202A] border-[#EABCCB] dark:border-[#5D3345] text-[#8E2A48] dark:text-[#F4AFC3]'
                        : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD] hover:border-[#C76786]'
                    }`}
                  >
                    {filterMode === 'erros'
                      ? 'Ver todas do tema'
                      : `Só erros (${lessonMissedCount})`}
                  </button>
                )}
              </div>
            </div>

            {/* =============================================================== */}
            {/* TAB 1: PRATICAR LIVRE (SEM QUANTIDADE FIXA)                     */}
            {/* =============================================================== */}
            {activeTab === 'praticar' ? (
              <>
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                  {/* Friendly Cebraspe Rule Banner */}
                  {!submitted && (
                    <div className="rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#151722] px-4 py-3 text-xs text-[#4F5A70] dark:text-[#C4CBE0] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Responda <strong>quantas questões quiser</strong> (sem número fixo). Regra Cebraspe:{' '}
                        <strong className="text-[#1D5C3E] dark:text-[#98E2BD]">+1 acerto</strong>,{' '}
                        <strong className="text-[#9E3254] dark:text-[#F09EB6]">−1 erro</strong>,{' '}
                        <strong>0 em branco</strong>.
                      </span>
                    </div>
                  )}

                  {/* Submitted Score Result Card */}
                  {submitted && lastResult && (
                    <div className="rounded-2xl border border-[#D3BFEF] dark:border-[#49376B] bg-[#F6F1FC] dark:bg-[#241C35] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-[#6C4A9E] dark:text-[#D5C0FA]">
                            Resultado Cebraspe desta rodada
                          </p>
                          <div className="flex items-baseline gap-3 mt-1">
                            <span
                              className={`text-3xl font-bold font-mono tabular-nums ${
                                lastResult.netScore > 0
                                  ? 'text-[#1D5C3E] dark:text-[#98E2BD]'
                                  : lastResult.netScore < 0
                                  ? 'text-[#9E3254] dark:text-[#F09EB6]'
                                  : 'text-[#252638] dark:text-[#F1F2F8]'
                              }`}
                            >
                              {lastResult.netScore > 0 ? '+' : ''}
                              {lastResult.netScore} pt{Math.abs(lastResult.netScore) === 1 ? '' : 's'}
                            </span>
                            <span className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                              nota líquida ({lastResult.answeredCount} respondida
                              {lastResult.answeredCount === 1 ? '' : 's'} ·{' '}
                              {Math.round(
                                (lastResult.correctCount / Math.max(1, lastResult.answeredCount)) *
                                  100
                              )}
                              % bruto)
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveTab('metricas')}
                            className="px-3.5 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                            <span>Ver métricas</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartNewRound('todas')}
                            className="px-3 py-2 rounded-xl border border-[#D3BFEF] dark:border-[#49376B] bg-white dark:bg-[#1A1C28] text-xs font-medium text-[#5A3D8A] dark:text-[#D5C0FA] inline-flex items-center gap-1.5"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Nova rodada</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 text-center">
                        <div className="rounded-xl bg-[#D9F2E5]/80 dark:bg-[#183029] p-2.5">
                          <div className="font-mono text-lg font-bold text-[#1D5C3E] dark:text-[#98E2BD] tabular-nums">
                            {lastResult.correctCount}
                          </div>
                          <div className="text-[11px] text-[#1D5C3E] dark:text-[#98E2BD]">
                            Acertos (+1)
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#F8DFE7]/85 dark:bg-[#36202A] p-2.5">
                          <div className="font-mono text-lg font-bold text-[#9E3254] dark:text-[#F09EB6] tabular-nums">
                            {lastResult.wrongCount}
                          </div>
                          <div className="text-[11px] text-[#9E3254] dark:text-[#F09EB6]">
                            Erros (−1)
                          </div>
                        </div>
                        <div className="rounded-xl bg-white/80 dark:bg-[#1A1C28] p-2.5">
                          <div className="font-mono text-lg font-bold text-[#697386] dark:text-[#A1A8BD] tabular-nums">
                            {lastResult.blankCount}
                          </div>
                          <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                            Em branco (0)
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Questions List */}
                  {visibleItems.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#E5E7F0] dark:border-[#2C3044] p-10 text-center space-y-3">
                      <CheckCircle2 className="w-8 h-8 text-[#2E855E] mx-auto" />
                      <p className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
                        {filterMode === 'erros'
                          ? 'Nenhum erro pendente nesta aula!'
                          : 'Nenhuma questão disponível neste filtro.'}
                      </p>
                      {filterMode === 'erros' && (
                        <button
                          type="button"
                          onClick={() => handleStartNewRound('todas')}
                          className="px-4 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-semibold"
                        >
                          Voltar para todas as questões
                        </button>
                      )}
                    </div>
                  ) : (
                    visibleItems.map((item, idx) => {
                      const chosen = answers[item.id];
                      const wasAnswered = chosen === 'CERTO' || chosen === 'ERRADO';
                      const isRight = submitted && wasAnswered && chosen === item.correctAnswer;
                      const isWrong = submitted && wasAnswered && chosen !== item.correctAnswer;

                      return (
                        <article
                          key={item.id}
                          className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                            isRight
                              ? 'border-[#9AD8B9] dark:border-[#2E664E] bg-[#D9F2E5]/30 dark:bg-[#183029]/45'
                              : isWrong
                              ? 'border-[#EABCCB] dark:border-[#5D3345] bg-[#F8DFE7]/35 dark:bg-[#36202A]/45'
                              : 'border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#151722]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                            <span className="font-mono font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                              Item {String(idx + 1).padStart(2, '0')} · {item.topic}
                            </span>
                            <span>{item.sourceLabel}</span>
                          </div>

                          <p className="text-sm text-[#252638] dark:text-[#F1F2F8] leading-relaxed">
                            {item.statement}
                          </p>

                          {/* Cebraspe CERTO / ERRADO / Em branco buttons */}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={submitted}
                              onClick={() => selectAnswer(item.id, 'CERTO')}
                              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                                chosen === 'CERTO'
                                  ? 'bg-[#2E855E] border-[#2E855E] text-white'
                                  : 'bg-[#F8F9FC] dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#252638] dark:text-[#F1F2F8] hover:border-[#2E855E]'
                              } disabled:cursor-default`}
                            >
                              CERTO
                            </button>
                            <button
                              type="button"
                              disabled={submitted}
                              onClick={() => selectAnswer(item.id, 'ERRADO')}
                              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                                chosen === 'ERRADO'
                                  ? 'bg-[#B54768] border-[#B54768] text-white'
                                  : 'bg-[#F8F9FC] dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#252638] dark:text-[#F1F2F8] hover:border-[#B54768]'
                              } disabled:cursor-default`}
                            >
                              ERRADO
                            </button>

                            {!submitted && wasAnswered && (
                              <button
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => {
                                    const next = { ...prev };
                                    delete next[item.id];
                                    return next;
                                  })
                                }
                                className="px-2.5 py-2 rounded-xl text-[11px] text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-white inline-flex items-center gap-1"
                              >
                                <MinusCircle className="w-3.5 h-3.5" />
                                <span>Deixar em branco</span>
                              </button>
                            )}

                            {submitted && (
                              <span
                                className={`ml-auto inline-flex items-center gap-1 text-xs font-semibold ${
                                  isRight
                                    ? 'text-[#1D5C3E] dark:text-[#98E2BD]'
                                    : isWrong
                                    ? 'text-[#9E3254] dark:text-[#F09EB6]'
                                    : 'text-[#697386] dark:text-[#A1A8BD]'
                                }`}
                              >
                                {isRight ? (
                                  <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>Acertou (+1)</span>
                                  </>
                                ) : isWrong ? (
                                  <>
                                    <XCircle className="w-4 h-4" />
                                    <span>Errou (−1) · Gabarito: {item.correctAnswer}</span>
                                  </>
                                ) : (
                                  <>
                                    <MinusCircle className="w-4 h-4" />
                                    <span>Em branco (0) · Gabarito: {item.correctAnswer}</span>
                                  </>
                                )}
                              </span>
                            )}
                          </div>

                          {/* Commented Gabarito after submit */}
                          {submitted && (
                            <div className="rounded-xl bg-white/85 dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-3 text-xs space-y-1.5">
                              <p className="text-[#3E475B] dark:text-[#CED4E3] leading-relaxed">
                                <strong className="text-[#252638] dark:text-[#F1F2F8]">
                                  Justificativa:
                                </strong>{' '}
                                {item.explanation}
                              </p>
                              {item.legalBasis && (
                                <p className="inline-flex items-center gap-1 font-mono text-[11px] text-[#7B58AD] dark:text-[#C5AEED]">
                                  <Scale className="w-3 h-3" />
                                  <span>{item.legalBasis}</span>
                                </p>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })
                  )}

                  {/* Load More Questions Freely */}
                  {visibleCount < filteredPool.length && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => Math.min(filteredPool.length, c + 6))}
                      className="w-full py-3 rounded-2xl border border-dashed border-[#C7B3E6] dark:border-[#49376B] bg-[#F8F6FC] dark:bg-[#201A2E] text-xs font-semibold text-[#5E3F91] dark:text-[#D5C0FA] hover:bg-[#EFE7FA] dark:hover:bg-[#2A223D] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        Carregar mais questões deste tema ({filteredPool.length - visibleCount}{' '}
                        restante{filteredPool.length - visibleCount === 1 ? '' : 's'})
                      </span>
                    </button>
                  )}
                </div>

                {/* Sticky Footer with Submit Action */}
                <div className="px-5 py-3.5 border-t border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] shrink-0 flex items-center justify-between gap-3">
                  <div className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                    <span className="font-mono font-semibold text-[#252638] dark:text-[#F1F2F8] tabular-nums">
                      {answeredInRound.length}
                    </span>{' '}
                    de {visibleItems.length} marcada(s)
                  </div>

                  {!submitted ? (
                    <button
                      type="button"
                      disabled={answeredInRound.length === 0}
                      onClick={handleSubmitRound}
                      className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar e ver nota</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      {lastResult && lastResult.wrongCount > 0 && (
                        <button
                          type="button"
                          onClick={() => handleStartNewRound('erros')}
                          className="px-3.5 py-2.5 rounded-xl bg-[#F8DFE7] dark:bg-[#36202A] text-[#8E2A48] dark:text-[#F4AFC3] text-xs font-semibold"
                        >
                          Treinar meus erros
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleStartNewRound('todas')}
                        className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Fazer mais questões</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* =============================================================== */
              /* TAB 2: MÉTRICAS — ONDE ESTOU ERRANDO MAIS E ACERTANDO MAIS      */
              /* =============================================================== */
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                {/* Scope Filter */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#697386] dark:text-[#A1A8BD]">
                    Recorte das métricas
                  </span>
                  <div className="inline-flex p-0.5 rounded-xl bg-[#ECEEF5] dark:bg-[#222536] text-xs">
                    {(
                      [
                        { id: 'aula', label: 'Desta aula' },
                        { id: 'disciplina', label: 'Da disciplina' },
                        { id: 'geral', label: 'Geral' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMetricsScope(opt.id)}
                        className={`px-3 py-1 rounded-lg font-medium ${
                          metricsScope === opt.id
                            ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8]'
                            : 'text-[#697386] dark:text-[#A1A8BD]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {scopedMetrics.totalAnswered === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#E5E7F0] dark:border-[#2C3044] p-10 text-center space-y-3">
                    <BarChart3 className="w-8 h-8 text-[#9674C4] mx-auto" />
                    <p className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
                      Ainda não há questões enviadas neste recorte
                    </p>
                    <p className="text-xs text-[#697386] dark:text-[#A1A8BD] max-w-sm mx-auto">
                      Responda quantas questões quiser na aba &ldquo;Praticar livre&rdquo; e clique em Enviar para acompanhar seus pontos fortes e onde está errando mais.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('praticar')}
                      className="px-4 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-semibold"
                    >
                      Ir para questões
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Summary KPIs */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#151722] p-3">
                        <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                          Respondidas
                        </div>
                        <div className="font-mono text-xl font-bold tabular-nums mt-0.5">
                          {scopedMetrics.totalAnswered}
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[#D3BFEF] dark:border-[#49376B] bg-[#F6F1FC] dark:bg-[#241C35] p-3">
                        <div className="text-[11px] text-[#6C4A9E] dark:text-[#D5C0FA]">
                          Nota Líquida
                        </div>
                        <div className="font-mono text-xl font-bold tabular-nums mt-0.5 text-[#5E3F91] dark:text-[#D5C0FA]">
                          {scopedMetrics.totalNetScore > 0 ? '+' : ''}
                          {scopedMetrics.totalNetScore}
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[#C6E8D6] dark:border-[#2A5344] bg-[#D9F2E5]/55 dark:bg-[#183029] p-3">
                        <div className="text-[11px] text-[#1D5C3E] dark:text-[#98E2BD]">
                          Aproveitamento
                        </div>
                        <div className="font-mono text-xl font-bold tabular-nums mt-0.5 text-[#1D5C3E] dark:text-[#98E2BD]">
                          {scopedMetrics.accuracyPct}%
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[#EABCCB] dark:border-[#5D3345] bg-[#F8DFE7]/65 dark:bg-[#36202A] p-3">
                        <div className="text-[11px] text-[#9E3254] dark:text-[#F09EB6]">
                          Total de Erros
                        </div>
                        <div className="font-mono text-xl font-bold tabular-nums mt-0.5 text-[#9E3254] dark:text-[#F09EB6]">
                          {scopedMetrics.totalWrong}
                        </div>
                      </div>
                    </div>

                    {/* Onde estou errando mais */}
                    <section className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#8E2A48] dark:text-[#F4AFC3] inline-flex items-center gap-1.5">
                          <TrendingDown className="w-4 h-4" />
                          <span>Onde você está errando mais</span>
                        </h3>
                        {lessonMissedCount > 0 && (
                          <button
                            type="button"
                            onClick={() => handleStartNewRound('erros')}
                            className="text-xs font-semibold text-[#8E2A48] dark:text-[#F4AFC3] hover:underline"
                          >
                            Treinar só erros ({lessonMissedCount}) →
                          </button>
                        )}
                      </div>

                      {scopedMetrics.weakestTopics.length === 0 ? (
                        <div className="rounded-xl bg-[#D9F2E5]/45 dark:bg-[#183029]/60 border border-[#C6E8D6] dark:border-[#2A5344] px-3.5 py-3 text-xs text-[#1D5C3E] dark:text-[#98E2BD]">
                          Excelente! Nenhum erro registrado neste recorte até o momento.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {scopedMetrics.weakestTopics.map((topic) => (
                            <div
                              key={`weak-${topic.subjectId}-${topic.topic}`}
                              className="rounded-xl border border-[#EABCCB] dark:border-[#5D3345] bg-[#F8DFE7]/35 dark:bg-[#36202A]/50 p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[#252638] dark:text-[#F1F2F8] inline-flex items-center gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 text-[#B54768] shrink-0" />
                                  <span>{topic.topic}</span>
                                </span>
                                <span className="font-mono tabular-nums text-[#9E3254] dark:text-[#F09EB6] font-semibold shrink-0">
                                  {topic.wrong} erro(s) · {topic.accuracyPct}% acerto
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-white/80 dark:bg-[#1A1C28] overflow-hidden">
                                <div
                                  className="h-full bg-[#C75A7B]"
                                  style={{ width: `${100 - topic.accuracyPct}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Onde estou acertando mais */}
                    <section className="space-y-2.5">
                      <h3 className="text-sm font-semibold text-[#1D5C3E] dark:text-[#98E2BD] inline-flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4" />
                        <span>Onde você está acertando mais</span>
                      </h3>

                      {scopedMetrics.strongestTopics.length === 0 ? (
                        <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                          Continue praticando para mapear seus tópicos mais fortes.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {scopedMetrics.strongestTopics.slice(0, 6).map((topic) => (
                            <div
                              key={`strong-${topic.subjectId}-${topic.topic}`}
                              className="rounded-xl border border-[#C6E8D6] dark:border-[#2A5344] bg-[#D9F2E5]/35 dark:bg-[#183029]/45 p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                                  {topic.topic}
                                </span>
                                <span className="font-mono tabular-nums text-[#1D5C3E] dark:text-[#98E2BD] font-semibold shrink-0">
                                  {topic.correct}/{topic.answered} ({topic.accuracyPct}%)
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-white/80 dark:bg-[#1A1C28] overflow-hidden">
                                <div
                                  className="h-full bg-[#2E855E]"
                                  style={{ width: `${topic.accuracyPct}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Recent Submissions */}
                    {scopedMetrics.recentSubmissions.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#697386] dark:text-[#A1A8BD]">
                          Últimas rodadas enviadas
                        </h3>
                        <div className="space-y-1.5">
                          {scopedMetrics.recentSubmissions.map((sub) => (
                            <div
                              key={sub.id}
                              className="rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#151722] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-[#252638] dark:text-[#F1F2F8] truncate">
                                  {sub.lessonTitle}
                                </p>
                                <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                                  {new Date(sub.submittedAt).toLocaleString('pt-BR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}{' '}
                                  · {sub.correctCount}C / {sub.wrongCount}E
                                </p>
                              </div>
                              <span
                                className={`font-mono font-bold tabular-nums shrink-0 ${
                                  sub.netScore >= 0
                                    ? 'text-[#1D5C3E] dark:text-[#98E2BD]'
                                    : 'text-[#9E3254] dark:text-[#F09EB6]'
                                }`}
                              >
                                {sub.netScore > 0 ? '+' : ''}
                                {sub.netScore} pt{Math.abs(sub.netScore) === 1 ? '' : 's'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
