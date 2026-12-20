import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ListChecks,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { CommitmentExceptionType } from '../types/study';
import { EXCEPTION_TYPE_LABELS } from '../utils/commitment';
import { formatDatePtBr } from '../utils/dateTime';

export const FloatingAgendaWidget: React.FC = () => {
  const {
    state,
    todayKey,
    isPrepDay,
    isRestDay,
    isExamDay,
    todayMissions,
    proactiveReminderStatus,
    registerCommitmentException,
    setActiveSection,
    openLesson,
    pdfViewerRequest,
  } = useStudy();

  const [expanded, setExpanded] = useState(false);
  const [dismissedWarningForSession, setDismissedWarningForSession] = useState(false);
  const [exceptionModalType, setExceptionModalType] = useState<CommitmentExceptionType | null>(
    null
  );
  const [exceptionReason, setExceptionReason] = useState('');

  // Keep UI clean during distraction-free reading or while full PDF panel is open on small screens
  if (state.pomodoro.distractionFree || pdfViewerRequest) {
    return null;
  }

  const pendingMissions = todayMissions.filter((m) => !m.completed);
  const completedMissions = todayMissions.length - pendingMissions.length;
  const isEndOfDayAlert =
    proactiveReminderStatus.isEndOfDayWarning && !dismissedWarningForSession;

  const handleSaveQuickException = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exceptionModalType) return;
    registerCommitmentException({
      dateKey: todayKey,
      type: exceptionModalType,
      reason: exceptionReason.trim() || EXCEPTION_TYPE_LABELS[exceptionModalType],
    });
    setExceptionReason('');
    setExceptionModalType(null);
    setExpanded(false);
  };

  return (
    <div className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-6 left-3 sm:left-4 z-30 max-w-[calc(100vw-8.5rem)] sm:max-w-sm">
      {/* Compact Trigger Chip */}
      {!expanded && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className={`rounded-2xl border px-3.5 py-2 shadow-md flex items-center gap-2 text-xs font-medium transition-colors ${
            isEndOfDayAlert
              ? 'bg-[#F5E8BB] dark:bg-[#332B19] border-[#E4D191] dark:border-[#6B541F] text-[#5C3F08] dark:text-[#FCE39D]'
              : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#252638] dark:text-[#F1F2F8] hover:border-[#9674C4]'
          }`}
        >
          {isEndOfDayAlert ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-[#B47812] dark:text-[#F5D378]" />
          ) : (
            <ListChecks className="w-4 h-4 shrink-0 text-[#7B58AD] dark:text-[#C5AEED]" />
          )}

          <span className="whitespace-nowrap">
            {isPrepDay
              ? 'Agenda · Preparação (17 dez)'
              : isRestDay
              ? 'Descanso obrigatório'
              : isExamDay
              ? 'Dia da prova'
              : proactiveReminderStatus.protectionReason
              ? 'Dia protegido'
              : pendingMissions.length === 0 && todayMissions.length > 0
              ? 'Agenda concluída'
              : isEndOfDayAlert
              ? `Lembrete: ${pendingMissions.length} pendente(s) hoje`
              : `Agenda: ${completedMissions}/${todayMissions.length}`}
          </span>

          <ChevronUp className="w-3.5 h-3.5 opacity-70" />
        </button>
      )}

      {/* Expanded Proactive Agenda Card */}
      {expanded && (
        <div className="w-[320px] sm:w-[356px] rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-xl overflow-hidden">
          <div
            className={`px-4 py-3 border-b border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-2 ${
              isEndOfDayAlert
                ? 'bg-[#F5E8BB]/70 dark:bg-[#332B19]'
                : 'bg-[#F8F9FC] dark:bg-[#12131C]'
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">
                {isEndOfDayAlert
                  ? 'Lembrete proativo de fim de dia'
                  : `Agenda de hoje · ${formatDatePtBr(todayKey)}`}
              </p>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] truncate">
                {isPrepDay
                  ? 'Dia de preparação (sem metas obrigatórias)'
                  : proactiveReminderStatus.protectionReason
                  ? proactiveReminderStatus.protectionReason
                  : proactiveReminderStatus.hasMeaningfulStudyToday
                  ? 'Presença mínima do dia já assegurada'
                  : 'Conclua 1 atividade de estudo para confirmar o dia'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                if (isEndOfDayAlert) setDismissedWarningForSession(true);
              }}
              aria-label="Recolher agenda"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#697386] hover:bg-black/5 dark:hover:bg-white/5"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3.5 max-h-[65vh] overflow-y-auto">
            {isPrepDay ? (
              <div className="space-y-2.5 text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                <p>
                  Hoje (17 dez) é dia de preparação sem penalidades. Que tal explorar a{' '}
                  <strong>Aula 00 — Conhecendo minha futura carreira</strong>?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    setActiveSection('aula-inaugural');
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-medium"
                >
                  Abrir Aula 00 agora
                </button>
              </div>
            ) : (
              <>
                {todayMissions.length > 0 && (
                  <ul className="space-y-1.5 text-xs">
                    {todayMissions.map((m) => (
                      <li key={m.id} className="flex items-start gap-2">
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            m.completed
                              ? 'text-[#2E855E] dark:text-[#7AD3A8]'
                              : 'text-[#C2C7D6] dark:text-[#454B66]'
                          }`}
                        />
                        <span
                          className={
                            m.completed
                              ? 'line-through text-[#697386] dark:text-[#8E96AD]'
                              : 'text-[#252638] dark:text-[#F1F2F8]'
                          }
                        >
                          {m.title} ({m.progress}/{m.target})
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {exceptionModalType ? (
                  <form
                    onSubmit={handleSaveQuickException}
                    className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{EXCEPTION_TYPE_LABELS[exceptionModalType]}</span>
                      <button
                        type="button"
                        onClick={() => setExceptionModalType(null)}
                        aria-label="Cancelar"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={exceptionReason}
                      onChange={(e) => setExceptionReason(e.target.value)}
                      placeholder="Informe o motivo para proteger o dia de hoje no Modo compromisso..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs"
                    />
                    <button
                      type="submit"
                      className="w-full px-3 py-2 rounded-xl bg-[#2E855E] text-white text-xs font-medium"
                    >
                      Confirmar proteção para hoje
                    </button>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setExpanded(false);
                        openLesson(state.activeLessonId, 'teoria');
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-medium flex items-center justify-center gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Continuar estudando</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExpanded(false);
                        setActiveSection('calendario');
                      }}
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium flex items-center justify-center gap-1.5 hover:border-[#9674C4]"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>Reagendar atividades restantes</span>
                    </button>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setExceptionModalType('imprevisto')}
                        className="px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-[11px] font-medium hover:border-[#9674C4]"
                      >
                        Registrar imprevisto
                      </button>
                      <button
                        type="button"
                        onClick={() => setExceptionModalType('doenca_emergencia')}
                        className="px-2.5 py-1.5 rounded-xl border border-[#B5E2CC] dark:border-[#2A5344] bg-[#D9F2E5]/45 dark:bg-[#183029] text-[11px] font-medium text-[#1D5E41] dark:text-[#A5E2C4] inline-flex items-center justify-center gap-1"
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>Emergência</span>
                      </button>
                    </div>
                  </div>
                )}

                <p className="text-[10.5px] text-[#697386] dark:text-[#8E96AD] leading-snug">
                  Lembretes são exibidos enquanto o aplicativo estiver aberto (horário de Brasília).
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
