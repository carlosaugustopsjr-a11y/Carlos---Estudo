import React from 'react';
import { AlertCircle, ArrowRight, BookOpen, CheckCircle2, Layers, RotateCcw } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatDatePtBr } from '../utils/dateTime';

export const ReviewsView: React.FC = () => {
  const {
    state,
    todayKey,
    dueFlashcards,
    officialDueFlashcards,
    activeMistakesList,
    officialActiveMistakesList,
    setActiveSection,
    openLesson,
  } = useStudy();

  const lessonsNeedingReview = state.lessons.filter((l) => {
    const p = state.lessonProgress[l.id];
    return Boolean(p?.needsRecovery || p?.needsReview);
  });

  const upcomingFlashcards = state.flashcards
    .filter((fc) => fc.nextReviewDate > todayKey)
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Revisões programadas</h1>
        <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
          Central de retenção: fila de flashcards a partir de 18 dez (até 15 jan, preservando o descanso obrigatório de 16 jan), aulas em recuperação e erros ativos.
        </p>
      </div>

      {/* Top 3 Actionable Queues */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
              <span>Flashcards vencidos hoje</span>
              <Layers className="w-4 h-4 text-[#9674C4]" />
            </div>
            <p className="text-3xl font-semibold font-mono tabular-nums">
              {officialDueFlashcards.length}
            </p>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Intervalos de 1, 3, 7 e 14 dias entre 18 dez e 15 jan.
              {dueFlashcards.length > officialDueFlashcards.length
                ? ` (+${dueFlashcards.length - officialDueFlashcards.length} de demonstração)`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('flashcards')}
            className="w-full py-2.5 px-4 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <span>Revisar flashcards</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
              <span>Erros oficiais na fila</span>
              <AlertCircle className="w-4 h-4 text-[#B54768]" />
            </div>
            <p className="text-3xl font-semibold font-mono tabular-nums">
              {officialActiveMistakesList.length}
            </p>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Exigem 4 acertos seguidos em tentativas separadas para alta.
              {activeMistakesList.length > officialActiveMistakesList.length
                ? ` (+${activeMistakesList.length - officialActiveMistakesList.length} de demonstração)`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('erros')}
            className="w-full py-2.5 px-4 rounded-xl bg-[#F3F4F9] dark:bg-[#222536] hover:bg-[#E9DFF8] dark:hover:bg-[#2D2340] text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <span>Abrir Caderno de erros</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
              <span>Aulas em recuperação / revisão</span>
              <RotateCcw className="w-4 h-4 text-[#C89B2D]" />
            </div>
            <p className="text-3xl font-semibold font-mono tabular-nums">
              {lessonsNeedingReview.length}
            </p>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Aulas abaixo de {state.settings.masteryThreshold}% ou marcadas para revisão turbo.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              openLesson(lessonsNeedingReview[0]?.id ?? 'lesson-ri-01', 'turbo')
            }
            className="w-full py-2.5 px-4 rounded-xl bg-[#F3F4F9] dark:bg-[#222536] hover:bg-[#E9DFF8] dark:hover:bg-[#2D2340] text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <span>Abrir Revisão turbo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Lessons Flagged for Recovery / Turbo */}
      {lessonsNeedingReview.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
          <h2 className="text-base font-semibold">Aulas com trilha de recuperação pendente</h2>
          <div className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
            {lessonsNeedingReview.map((lesson) => {
              const prog = state.lessonProgress[lesson.id];
              return (
                <div
                  key={lesson.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium">{lesson.title}</p>
                    <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                      Aproveitamento atual: {prog?.practiceAccuracy ?? 0}% · Meta:{' '}
                      {state.settings.masteryThreshold}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openLesson(lesson.id, 'exercicios')}
                    className="px-3.5 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-medium"
                  >
                    Retomar recuperação
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Upcoming Scheduled Reviews */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Próximas revisões agendadas</h2>
          <span className="text-xs text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums">
            {upcomingFlashcards.length} agendado(s)
          </span>
        </div>

        {upcomingFlashcards.length === 0 ? (
          <div className="py-6 text-center text-sm text-[#697386] dark:text-[#A1A8BD] space-y-1">
            <BookOpen className="w-6 h-6 mx-auto text-[#9674C4]" />
            <p>
              Os cartões revisados hoje aparecerão aqui com suas datas futuras de 1, 3, 7 e 14 dias.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
            {upcomingFlashcards.slice(0, 10).map((fc) => {
              const subj = state.subjects.find((s) => s.id === fc.subjectId);
              return (
                <div
                  key={fc.id}
                  className="py-3 flex items-center justify-between gap-4 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {fc.front.replace(/\{\{([^}]+)\}\}/g, '$1')}
                    </p>
                    <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                      {subj?.name} · {fc.reviewHistory.length} revisão(ões) feita(s)
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#2E855E] dark:text-[#7AD3A8] shrink-0 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {formatDatePtBr(fc.nextReviewDate)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
