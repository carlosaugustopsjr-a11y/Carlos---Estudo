import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { Lesson } from '../types/study';
import {
  formatDatePtBr,
  formatMinutesHuman,
  STUDY_START_DATE,
} from '../utils/dateTime';

export const FloatingDailyLessonsDrawer: React.FC = () => {
  const {
    state,
    todayKey,
    adaptiveSchedule,
    lessonScheduleMap,
    openLesson,
    setActiveSection,
    isLessonReaderOpen,
    pdfViewerRequest,
  } = useStudy();

  const [open, setOpen] = useState(false);

  const studyDays = useMemo(
    () => adaptiveSchedule.filter((d) => d.dateKey >= STUDY_START_DATE),
    [adaptiveSchedule]
  );

  const defaultDateKey = useMemo(() => {
    const matchToday = studyDays.find((d) => d.dateKey === todayKey);
    return matchToday ? matchToday.dateKey : (studyDays[0]?.dateKey ?? STUDY_START_DATE);
  }, [studyDays, todayKey]);

  const [selectedDateKey, setSelectedDateKey] = useState<string>(defaultDateKey);
  const activeDayBtnRef = useRef<HTMLButtonElement | null>(null);

  // Sync to today when drawer opens if nothing explicitly chosen
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Smoothly scroll the selected date button into view when opening or changing day
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      activeDayBtnRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, selectedDateKey]);

  const subjectById = useMemo(
    () => new Map(state.subjects.map((s) => [s.id, s])),
    [state.subjects]
  );

  const selectedDayIdx = useMemo(
    () => Math.max(0, studyDays.findIndex((d) => d.dateKey === selectedDateKey)),
    [studyDays, selectedDateKey]
  );

  const selectedDay = studyDays[selectedDayIdx] ?? studyDays[0];

  // Collect concrete lessons scheduled for the selected day (plus combined Dec 18+19 on Dec 19)
  const dayLessons = useMemo(() => {
    if (!selectedDay || selectedDay.isRestDay || selectedDay.isExamDay) {
      return [] as Array<{ lesson: Lesson; isDirectSlot: boolean; fromCombinedDec18?: boolean }>;
    }

    const isDec20Catchup = selectedDay.dateKey === '2026-12-20';
    const isDec19Combined = selectedDay.dateKey === '2026-12-19';
    const targetDateKeys = new Set<string>(
      isDec20Catchup
        ? ['2026-12-18', '2026-12-19', '2026-12-20']
        : isDec19Combined
        ? ['2026-12-18', '2026-12-19']
        : [selectedDay.dateKey]
    );

    const dec18Plan =
      isDec20Catchup || isDec19Combined
        ? studyDays.find((d) => d.dateKey === '2026-12-18')
        : undefined;
    const dec19Plan = isDec20Catchup
      ? studyDays.find((d) => d.dateKey === '2026-12-19')
      : undefined;

    const subjectOrderIds = Array.from(
      new Set([
        ...(dec18Plan ? dec18Plan.subjects.map((s) => s.id) : []),
        ...(dec19Plan ? dec19Plan.subjects.map((s) => s.id) : []),
        ...selectedDay.subjects.map((s) => s.id),
      ])
    );

    const sortLessons = (list: Lesson[]) =>
      [...list].sort((a, b) => {
        const subA = subjectOrderIds.indexOf(a.subjectId);
        const subB = subjectOrderIds.indexOf(b.subjectId);
        const rankA = subA === -1 ? 99 : subA;
        const rankB = subB === -1 ? 99 : subB;
        if (rankA !== rankB) return rankA - rankB;
        const realA = a.origin !== 'demonstracao' ? 0 : 1;
        const realB = b.origin !== 'demonstracao' ? 0 : 1;
        if (realA !== realB) return realA - realB;
        return a.order - b.order;
      });

    // 1. Lessons directly mapped to this date in lessonScheduleMap
    const directLessons = sortLessons(
      state.lessons.filter((l) => {
        const info = lessonScheduleMap[l.id];
        return info && targetDateKeys.has(info.scheduledDateKey);
      })
    );

    const seen = new Set(directLessons.map((l) => l.id));
    const results: Array<{ lesson: Lesson; isDirectSlot: boolean; fromCombinedDec18?: boolean }> =
      directLessons.map((lesson) => ({
        lesson,
        isDirectSlot: true,
        fromCombinedDec18:
          (isDec20Catchup &&
            (lessonScheduleMap[lesson.id]?.scheduledDateKey === '2026-12-18' ||
              lessonScheduleMap[lesson.id]?.scheduledDateKey === '2026-12-19')) ||
          (isDec19Combined && lessonScheduleMap[lesson.id]?.scheduledDateKey === '2026-12-18'),
      }));

    // 2. Ensure every prioritized discipline of the day has at least one concrete lesson listed
    for (const sid of subjectOrderIds) {
      const alreadyHasSubject = results.some((r) => r.lesson.subjectId === sid);
      if (alreadyHasSubject) continue;

      const subjectLessons = sortLessons(
        state.lessons.filter((l) => l.subjectId === sid && !seen.has(l.id))
      );
      const nextUnfinished =
        subjectLessons.find((l) => !state.lessonProgress[l.id]?.completedAt) ??
        subjectLessons[0];

      if (nextUnfinished) {
        seen.add(nextUnfinished.id);
        results.push({
          lesson: nextUnfinished,
          isDirectSlot: false,
          fromCombinedDec18:
            (isDec20Catchup &&
              Boolean(
                dec18Plan?.subjects.some((s) => s.id === sid) ||
                  dec19Plan?.subjects.some((s) => s.id === sid)
              )) ||
            (isDec19Combined &&
              Boolean(dec18Plan?.subjects.some((s) => s.id === sid)) &&
              !selectedDay.subjects.some((s) => s.id === sid)),
        });
      }
    }

    return results;
  }, [selectedDay, studyDays, state.lessons, state.lessonProgress, lessonScheduleMap]);

  const nextRecommendedLesson = useMemo(() => {
    const firstPending = dayLessons.find(
      (item) => !state.lessonProgress[item.lesson.id]?.completedAt
    );
    return firstPending?.lesson ?? dayLessons[0]?.lesson ?? null;
  }, [dayLessons, state.lessonProgress]);

  const completedOnDayCount = useMemo(
    () =>
      dayLessons.filter((item) => Boolean(state.lessonProgress[item.lesson.id]?.completedAt))
        .length,
    [dayLessons, state.lessonProgress]
  );

  // Keep screen unobstructed during fullscreen Pomodoro or open PDF side viewer
  if (state.pomodoro.fullscreenOpen || state.pomodoro.distractionFree || pdfViewerRequest) {
    return null;
  }

  const handleOpenLesson = (lessonId: string) => {
    setOpen(false);
    openLesson(lessonId, 'teoria');
  };

  const canGoPrev = selectedDayIdx > 0;
  const canGoNext = selectedDayIdx < studyDays.length - 1;

  return (
    <>
      {/* Translucent Right-Edge Floating Handle (stays subtle until hovered/clicked) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir próximas aulas do dia e de outros dias"
        title="Próximas aulas do dia e outros dias"
        className="fixed right-0 top-1/2 -translate-y-1/2 z-40 group flex flex-col items-center gap-2 py-3.5 px-2.5 rounded-l-2xl border-y border-l border-[#D8DDE9]/75 dark:border-[#2C3044]/75 bg-white/55 dark:bg-[#1A1C28]/55 backdrop-blur-sm text-[#4A5268] dark:text-[#C8CEE0] opacity-35 hover:opacity-100 focus-visible:opacity-100 hover:bg-white dark:hover:bg-[#1A1C28] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-[#F1F2F8] shadow-sm hover:shadow-lg transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#9674C4]"
      >
        <ChevronLeft className="w-3.5 h-3.5 text-[#7B58AD] dark:text-[#C5AEED] transition-transform duration-200 group-hover:-translate-x-0.5" />
        <BookOpen className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
        <span
          className="text-[11px] font-medium tracking-wide select-none whitespace-nowrap"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          Aulas do dia
        </span>
      </button>

      {/* Slide-Over Right Drawer */}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Aulas do dia e de outros dias"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-white dark:bg-[#1A1C28] border-l border-[#E5E7F0] dark:border-[#2C3044] shadow-2xl flex flex-col"
            >
              {/* Drawer Header */}
              <div className="px-5 py-4 border-b border-[#E5E7F0] dark:border-[#2C3044] flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-[#252638] dark:text-[#F1F2F8]">
                    Aulas do dia
                  </h2>
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                    Navegue entre hoje e os outros dias do seu cronograma
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar painel de aulas"
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:bg-[#F3F4F9] dark:hover:bg-[#222536] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Day Switcher Bar */}
              <div className="px-5 py-3.5 border-b border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canGoPrev}
                      onClick={() =>
                        canGoPrev && setSelectedDateKey(studyDays[selectedDayIdx - 1].dateKey)
                      }
                      aria-label="Dia anterior"
                      className="w-8 h-8 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] flex items-center justify-center disabled:opacity-35 hover:border-[#9674C4] transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!canGoNext}
                      onClick={() =>
                        canGoNext && setSelectedDateKey(studyDays[selectedDayIdx + 1].dateKey)
                      }
                      aria-label="Próximo dia"
                      className="w-8 h-8 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] flex items-center justify-center disabled:opacity-35 hover:border-[#9674C4] transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="pl-1 min-w-0">
                      <p className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8] truncate">
                        {selectedDay ? formatDatePtBr(selectedDay.dateKey, true) : ''}
                      </p>
                      <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] truncate">
                        {selectedDay?.dateKey === todayKey
                          ? 'Hoje'
                          : selectedDay?.dateKey === '2026-12-19'
                          ? 'Mutirão 18 + 19 dez'
                          : selectedDay?.isRestDay
                          ? 'Descanso obrigatório'
                          : selectedDay?.isExamDay
                          ? 'Dia da prova'
                          : `${formatMinutesHuman(selectedDay?.totalBudgetMinutes ?? 0)} previstos`}
                      </p>
                    </div>
                  </div>

                  {selectedDateKey !== defaultDateKey && (
                    <button
                      type="button"
                      onClick={() => setSelectedDateKey(defaultDateKey)}
                      className="px-2.5 py-1 rounded-lg bg-[#E9DFF8] dark:bg-[#2D2340] text-[#5B3A91] dark:text-[#D5C2F7] text-[11px] font-medium hover:opacity-90 shrink-0"
                    >
                      Voltar para hoje
                    </button>
                  )}
                </div>

                {/* Horizontal Scrollable Days Strip */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {studyDays.map((day) => {
                    const isSelected = day.dateKey === selectedDateKey;
                    const isToday = day.dateKey === todayKey;
                    const dayNum = day.dateKey.slice(8, 10);
                    const monthAbbr = day.dateKey.startsWith('2026-12') ? 'dez' : 'jan';

                    return (
                      <button
                        key={day.dateKey}
                        ref={isSelected ? activeDayBtnRef : undefined}
                        type="button"
                        onClick={() => setSelectedDateKey(day.dateKey)}
                        className={`px-2.5 py-1.5 rounded-xl border text-center shrink-0 min-w-[52px] transition-colors ${
                          isSelected
                            ? 'bg-[#9674C4] text-white border-[#9674C4]'
                            : isToday
                            ? 'bg-[#F5F0FD] dark:bg-[#261D38] text-[#5B3A91] dark:text-[#D5C2F7] border-[#D5C3F0] dark:border-[#49376B]'
                            : 'bg-white dark:bg-[#1A1C28] text-[#4A5268] dark:text-[#C8CEE0] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
                        }`}
                      >
                        <span className="block font-mono text-xs font-semibold tabular-nums leading-tight">
                          {dayNum}
                        </span>
                        <span className="block text-[10px] opacity-80 leading-tight">
                          {isToday ? 'hoje' : monthAbbr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                {selectedDay && (
                  <div className="space-y-1 text-xs text-[#697386] dark:text-[#A1A8BD]">
                    <p className="font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                      {selectedDay.phaseLabel}
                    </p>
                    {selectedDay.subjects.length > 0 && (
                      <p>
                        Disciplinas do dia:{' '}
                        <span className="text-[#252638] dark:text-[#F1F2F8] font-medium">
                          {selectedDay.subjects
                            .map((s) => `${s.code}. ${s.shortName}`)
                            .join(' · ')}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {selectedDay?.isRestDay ? (
                  <div className="rounded-2xl bg-[#F5E8BB]/45 dark:bg-[#332B19]/70 border border-[#E4D191] dark:border-[#574828] p-4 text-xs text-[#5B4716] dark:text-[#F0D890] leading-relaxed">
                    <strong>16 de janeiro</strong> é seu dia obrigatório de descanso antes da prova. Sem novas aulas — priorize sono, hidratação e tranquilidade.
                  </div>
                ) : selectedDay?.isExamDay ? (
                  <div className="rounded-2xl bg-[#E9DFF8]/60 dark:bg-[#2D2340] border border-[#D5C3F0] dark:border-[#49376B] p-4 text-xs text-[#4A2B78] dark:text-[#DEC9FF] leading-relaxed">
                    <strong>17 de janeiro de 2027 — Dia da Prova!</strong> Confie em toda a preparação acumulada até aqui.
                  </div>
                ) : (
                  <>
                    {/* Primary Next Lesson Recommendation */}
                    {nextRecommendedLesson && (
                      <div className="rounded-2xl bg-[#F5F0FD] dark:bg-[#241C35] border border-[#D8C7F2] dark:border-[#49376B] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#7B58AD] dark:text-[#C5AEED] font-medium">
                          <span>
                            {selectedDateKey === todayKey
                              ? 'Próxima aula recomendada hoje'
                              : `Próxima aula de ${formatDatePtBr(selectedDateKey)}`}
                          </span>
                          <span className="font-mono tabular-nums">
                            {completedOnDayCount}/{dayLessons.length} concluídas
                          </span>
                        </div>

                        <div className="space-y-1">
                          <p className="text-[11px] text-[#5B487B] dark:text-[#C5B4E3]">
                            {subjectById.get(nextRecommendedLesson.subjectId)?.code}.{' '}
                            {subjectById.get(nextRecommendedLesson.subjectId)?.name}
                            {' · '}Aula {String(nextRecommendedLesson.order).padStart(2, '0')}
                          </p>
                          <h3 className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8] leading-snug">
                            {nextRecommendedLesson.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenLesson(nextRecommendedLesson.id)}
                          className="w-full py-2.5 px-4 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <span>Abrir aula agora</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Full Day Lesson Queue */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                          Fila de aulas deste dia ({dayLessons.length})
                        </span>
                        {selectedDateKey === '2026-12-19' && (
                          <span className="text-[11px] text-[#246648] dark:text-[#98E2BD]">
                            Inclui metas de 18 + 19 dez
                          </span>
                        )}
                      </div>

                      {dayLessons.length === 0 ? (
                        <p className="text-xs text-[#697386] dark:text-[#A1A8BD] py-4">
                          Nenhuma aula vinculada especificamente a esta data. Acesse a Trilha de estudos para escolher qualquer aula.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#ECEEF5] dark:divide-[#272B3E] border-y border-[#ECEEF5] dark:border-[#272B3E]">
                          {dayLessons.map(({ lesson, fromCombinedDec18 }) => {
                            const subject = subjectById.get(lesson.subjectId);
                            const prog = state.lessonProgress[lesson.id];
                            const isDone = Boolean(prog?.completedAt);
                            const totalChaps = lesson.chapters.length;
                            const doneChaps = prog?.completedChapterIds?.length ?? 0;
                            const isCurrentOpen =
                              isLessonReaderOpen && state.activeLessonId === lesson.id;

                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() => handleOpenLesson(lesson.id)}
                                className={`w-full text-left py-3.5 px-2 -mx-2 rounded-xl transition-colors flex items-start gap-3 ${
                                  isCurrentOpen
                                    ? 'bg-[#F5F0FD]/75 dark:bg-[#241C35]/75'
                                    : 'hover:bg-[#F8F9FC] dark:hover:bg-[#12131C]'
                                }`}
                              >
                                <div className="mt-0.5 shrink-0">
                                  {isDone ? (
                                    <CheckCircle2 className="w-4 h-4 text-[#2E855E] dark:text-[#7AD3A8]" />
                                  ) : (
                                    <BookOpen className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
                                  )}
                                </div>

                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="flex items-center gap-1.5 text-[11px] text-[#697386] dark:text-[#A1A8BD] flex-wrap">
                                    <span>
                                      {subject?.code}. {subject?.shortName ?? subject?.name}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      Aula {String(lesson.order).padStart(2, '0')}
                                    </span>
                                    {fromCombinedDec18 && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-[#246648] dark:text-[#98E2BD]">
                                          Dia 18
                                        </span>
                                      </>
                                    )}
                                    {isCurrentOpen && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-[#7B58AD] dark:text-[#C5AEED] font-medium">
                                          Aberta agora
                                        </span>
                                      </>
                                    )}
                                  </div>

                                  <p className="text-sm font-medium text-[#252638] dark:text-[#F1F2F8] leading-snug">
                                    {lesson.title}
                                  </p>

                                  <div className="flex items-center gap-2.5 text-[11px] text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums">
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      ~{lesson.estimatedMinutes} min
                                    </span>
                                    {totalChaps > 0 && (
                                      <span>
                                        {doneChaps}/{totalChaps} cap.
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <ChevronRight className="w-4 h-4 text-[#8E96AD] shrink-0 mt-1" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Drawer Footer Shortcuts */}
              <div className="px-5 py-3.5 border-t border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setActiveSection('trilha');
                  }}
                  className="py-2 px-3 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] hover:border-[#9674C4] text-xs font-medium text-[#252638] dark:text-[#F1F2F8] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Layers className="w-3.5 h-3.5 text-[#7B58AD]" />
                  <span>Trilha completa</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setActiveSection('calendario');
                  }}
                  className="py-2 px-3 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] hover:border-[#9674C4] text-xs font-medium text-[#252638] dark:text-[#F1F2F8] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#7B58AD]" />
                  <span>Ver calendário</span>
                </button>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
};
