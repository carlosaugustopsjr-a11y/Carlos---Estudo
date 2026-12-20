import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Coffee,
  Flag,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { EXCEPTION_TYPE_LABELS, isWeekendDateKey } from '../utils/commitment';
import {
  EXAM_DATE,
  formatDatePtBr,
  formatHoursHuman,
  formatMinutesHuman,
  MOCK_PHASE_END,
  MOCK_PHASE_START,
  parseDateKey,
  PREP_DAY_DATE,
  REST_DAY_DATE,
  STUDY_START_DATE,
  THEORY_CUTOFF_DATE,
} from '../utils/dateTime';

const WEEKDAY_HEADERS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function getGreenHeatmapClass(
  completedMissions: number,
  totalMissions: number,
  hasActivity: boolean
): string {
  if (!hasActivity && completedMissions === 0) {
    return 'bg-[#ECEEF5] dark:bg-[#222536] text-[#697386] dark:text-[#A1A8BD] border-[#E0E3EE] dark:border-[#2C3044]';
  }
  const ratio = totalMissions > 0 ? completedMissions / totalMissions : 0;
  if (ratio >= 1) {
    return 'bg-[#2E855E] text-white border-[#246E4D]';
  }
  if (ratio >= 0.75) {
    return 'bg-[#5CB88A] text-[#112A1F] border-[#4CA679]';
  }
  if (ratio >= 0.5) {
    return 'bg-[#99DBB8] text-[#153526] border-[#82CFA6]';
  }
  return 'bg-[#D9F2E5] dark:bg-[#1C3D31] text-[#1F4B36] dark:text-[#BCEAD4] border-[#B6E2CC] dark:border-[#2A5947]';
}

export const CalendarView: React.FC = () => {
  const {
    state,
    todayKey,
    adaptiveSchedule,
    scheduleFeasibility,
    setDayBudgetOverride,
  } = useStudy();

  const initialSelected =
    adaptiveSchedule.find((d) => d.dateKey === todayKey)?.dateKey ??
    STUDY_START_DATE;
  const [selectedDateKey, setSelectedDateKey] = useState<string>(initialSelected);

  // Leading empty slots so Dec 17, 2026 (Preparation Day) aligns accurately to Thursday (4)
  const leadingEmptyDays = useMemo(() => {
    return parseDateKey(PREP_DAY_DATE).getUTCDay();
  }, []);

  const selectedPlan =
    adaptiveSchedule.find((d) => d.dateKey === selectedDateKey) ??
    adaptiveSchedule[0];
  const selectedLog = state.dailyLogs[selectedDateKey];
  const selectedException = (state.commitment?.exceptions ?? []).find(
    (e) => e.dateKey === selectedDateKey
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendário adaptativo</h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Preparação 17 dez · Jornada oficial 18 dez 2026 a 17 jan 2027 · Intensivo 18 dez–10 jan · Simulados 11–15 jan · Descanso obrigatório 16 jan · Prova 17 jan.
          </p>
        </div>

        {/* Heatmap Legend */}
        <div className="flex items-center gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
          <span>Sem atividade</span>
          <span className="w-3.5 h-3.5 rounded bg-[#ECEEF5] dark:bg-[#222536] border border-[#E0E3EE] dark:border-[#2C3044]" />
          <span className="w-3.5 h-3.5 rounded bg-[#D9F2E5] border border-[#B6E2CC]" />
          <span className="w-3.5 h-3.5 rounded bg-[#99DBB8] border border-[#82CFA6]" />
          <span className="w-3.5 h-3.5 rounded bg-[#5CB88A] border border-[#4CA679]" />
          <span className="w-3.5 h-3.5 rounded bg-[#2E855E] border border-[#246E4D]" />
          <span>100% missões</span>
        </div>
      </div>

      {/* Finais de semana livres + aulas de 18 e 19 passadas para domingo (20/12) */}
      <div className="rounded-2xl bg-[#D9F2E5]/55 dark:bg-[#183029]/80 border border-[#B0E0C8] dark:border-[#2A5344] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#1E5C3E] dark:text-[#A3E4C3]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Todos os finais de semana livres sem penalidade · Aulas de 18 e 19/12 reunidas em 20/12
            </p>
            <p className="mt-0.5 opacity-90">
              Sábados e domingos estão sempre protegidos no Modo compromisso (zero perda de XP). As aulas dos dias 18 e 19 foram organizadas para domingo (20/12) para você concluir com tranquilidade.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedDateKey('2026-12-20')}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
              selectedDateKey === '2026-12-20'
                ? 'bg-[#2E855E] text-white border-[#2E855E]'
                : 'bg-white/80 dark:bg-[#12131C]/60 border-[#A3D9BE] dark:border-[#2A5344] hover:border-[#2E855E]'
            }`}
          >
            Ver 20 dez (Aulas 18+19)
          </button>
          <button
            type="button"
            onClick={() => setSelectedDateKey('2026-12-18')}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
              selectedDateKey === '2026-12-18'
                ? 'bg-[#2E855E] text-white border-[#2E855E]'
                : 'bg-white/80 dark:bg-[#12131C]/60 border-[#A3D9BE] dark:border-[#2A5344] hover:border-[#2E855E]'
            }`}
          >
            18 dez
          </button>
          <button
            type="button"
            onClick={() => setSelectedDateKey('2026-12-19')}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
              selectedDateKey === '2026-12-19'
                ? 'bg-[#2E855E] text-white border-[#2E855E]'
                : 'bg-white/80 dark:bg-[#12131C]/60 border-[#A3D9BE] dark:border-[#2A5344] hover:border-[#2E855E]'
            }`}
          >
            19 dez
          </button>
        </div>
      </div>

      {/* Main Split: Calendar Grid (7 cols) + Selected Day Detail & Budget (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
            <span>Dezembro 2026 – Janeiro 2027</span>
            <span>Clique em qualquer dia para ajustar o tempo ou ver os blocos</span>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center">
            {WEEKDAY_HEADERS.map((w) => (
              <div
                key={w}
                className="text-[11px] font-semibold text-[#697386] dark:text-[#A1A8BD] py-1"
              >
                {w}
              </div>
            ))}

            {Array.from({ length: leadingEmptyDays }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {adaptiveSchedule.map((day) => {
              const log = state.dailyLogs[day.dateKey];
              const hasActivity = Boolean(
                log &&
                  (log.xpEarned > 0 ||
                    log.studyMinutes > 0 ||
                    log.missionsCompletedCount > 0)
              );

              let tileCls = getGreenHeatmapClass(
                log?.missionsCompletedCount ?? 0,
                log?.totalMissionsCount ?? (day.isMockPhase ? 4 : 5),
                hasActivity
              );

              if (day.isPrepDay) {
                tileCls =
                  'bg-[#DCEBFA]/70 dark:bg-[#1D2B3D] text-[#26466B] dark:text-[#BBD8F6] border-[#B8D5F2] dark:border-[#2E4868]';
              } else if (day.isRestDay) {
                tileCls =
                  'bg-[#F5E8BB]/60 dark:bg-[#332B19] text-[#5B4716] dark:text-[#ECD89A] border-[#E4D191] dark:border-[#574828]';
              } else if (day.isExamDay) {
                tileCls =
                  'bg-[#E9DFF8] dark:bg-[#2D2340] text-[#4A2B78] dark:text-[#DEC9FF] border-[#9674C4]';
              }

              const isSelected = day.dateKey === selectedDateKey;
              const isToday = day.dateKey === todayKey;
              const dayNum = day.dateKey.slice(8, 10);
              const monthAbbr = day.dateKey.startsWith('2026-12') ? 'dez' : 'jan';

              const isWeekend = isWeekendDateKey(day.dateKey);
              const hasException =
                isWeekend ||
                (state.commitment?.exceptions ?? []).some(
                  (e) => e.dateKey === day.dateKey
                );

              let bottomLabel = `${Math.round(day.totalBudgetMinutes / 60)}h`;
              if (day.isExamDay) bottomLabel = 'PROVA';
              else if (day.isRestDay) bottomLabel = 'Descanso';
              else if (day.isPrepDay) bottomLabel = isToday ? 'Hoje · Prep' : 'Prep';
              else if (day.dateKey === '2026-12-20') bottomLabel = 'Livre · 18+19';
              else if (day.dateKey === '2026-12-18' || day.dateKey === '2026-12-19')
                bottomLabel = 'Passou p/ 20';
              else if (isWeekend) bottomLabel = 'FDS Livre';
              else if (hasException) bottomLabel = 'Protegido';
              else if (day.dateKey === STUDY_START_DATE)
                bottomLabel = isToday
                  ? 'Hoje · Início'
                  : `Início ${Math.round(day.totalBudgetMinutes / 60)}h`;
              else if (isToday) bottomLabel = 'Hoje';
              else if (day.isMockPhase)
                bottomLabel = `Sim ${Math.round(day.totalBudgetMinutes / 60)}h`;

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(day.dateKey)}
                  className={`relative rounded-xl border p-2 sm:p-2.5 flex flex-col items-center justify-between min-h-[68px] transition-transform active:scale-95 ${tileCls} ${
                    isSelected
                      ? 'ring-2 ring-[#9674C4] ring-offset-2 dark:ring-offset-[#1A1C28]'
                      : ''
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] opacity-85">
                    <span>{monthAbbr}</span>
                    {day.isPrepDay && <Wrench className="w-3 h-3" />}
                    {day.isExamDay && <Flag className="w-3 h-3" />}
                    {day.isRestDay && <Coffee className="w-3 h-3" />}
                    {!day.isPrepDay && !day.isExamDay && !day.isRestDay && hasException && (
                      <ShieldCheck className="w-3 h-3" />
                    )}
                  </div>
                  <span className="font-mono text-sm sm:text-base font-semibold tabular-nums">
                    {dayNum}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums opacity-90 truncate max-w-full">
                    {bottomLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Phase Milestones Legend */}
          <div className="pt-3 border-t border-[#E5E7F0] dark:border-[#2C3044] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-[#697386] dark:text-[#A1A8BD]">
            <div>
              <strong className="text-[#252638] dark:text-[#F1F2F8]">17 dez:</strong> Preparação (opcional)
            </div>
            <div>
              <strong className="text-[#252638] dark:text-[#F1F2F8]">18 dez–10 jan:</strong> Intensivo (até 8h)
            </div>
            <div>
              <strong className="text-[#252638] dark:text-[#F1F2F8]">11–15 jan:</strong> Simulados e revisão
            </div>
            <div>
              <strong className="text-[#252638] dark:text-[#F1F2F8]">16 / 17 jan:</strong> Descanso / Prova
            </div>
          </div>
        </section>

        {/* Right: Selected Day Details + Adaptive Schedule Blocks (5 cols) */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Day Activity Metrics */}
          <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-[#7B58AD] dark:text-[#C5AEED] font-medium">
                  {selectedPlan.phaseLabel}
                </p>
                <h2 className="text-lg font-semibold mt-0.5 flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-[#9674C4]" />
                  <span>{formatDatePtBr(selectedDateKey, true)}</span>
                </h2>
              </div>
              {selectedDateKey === PREP_DAY_DATE && (
                <span className="text-xs font-semibold text-[#3B6A9C] dark:text-[#98C2EC]">
                  Sem penalidade
                </span>
              )}
              {selectedDateKey === STUDY_START_DATE && (
                <span className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                  Largada oficial
                </span>
              )}
              {selectedDateKey === EXAM_DATE && (
                <span className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                  Dia D
                </span>
              )}
              {selectedDateKey === REST_DAY_DATE && (
                <span className="text-xs font-semibold text-[#2E855E] dark:text-[#7AD3A8]">
                  Descanso
                </span>
              )}
            </div>

            {selectedException && (
              <div className="rounded-xl bg-[#D9F2E5]/60 dark:bg-[#183029] border border-[#B0E0C8] dark:border-[#2A5344] p-3.5 text-xs leading-relaxed text-[#1E5C3E] dark:text-[#A3E4C3] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Dia protegido no Modo compromisso ({EXCEPTION_TYPE_LABELS[selectedException.type]})
                  </p>
                  <p className="mt-0.5">{selectedException.reason}</p>
                </div>
              </div>
            )}

            {selectedPlan.isPrepDay ? (
              <div className="rounded-xl bg-[#DCEBFA]/45 dark:bg-[#1D2B3D]/70 border border-[#C2DCF6] dark:border-[#2B405A] p-4 text-xs leading-relaxed text-[#364B66] dark:text-[#C4D7EC]">
                <strong>17 de dezembro de 2026</strong> é reservado exclusivamente para organização da Biblioteca, conexão opcional ao Google Drive e ajustes de acessibilidade. Nenhuma meta obrigatória é cobrada hoje e a sequência oficial inicia em 18 dez sem qualquer penalidade.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    label: 'Tempo oficial',
                    value: formatMinutesHuman(selectedLog?.studyMinutes ?? 0),
                  },
                  {
                    label: 'Aulas concluídas',
                    value: String(selectedLog?.completedLessons.length ?? 0),
                  },
                  {
                    label: 'XP oficial',
                    value: `+${selectedLog?.xpEarned ?? 0}`,
                  },
                  {
                    label: 'Acertos',
                    value: String(selectedLog?.correctAnswers ?? 0),
                  },
                  {
                    label: 'Erros',
                    value: String(selectedLog?.wrongAnswers ?? 0),
                  },
                  {
                    label: 'Em branco',
                    value: String(selectedLog?.blankAnswers ?? 0),
                  },
                  {
                    label: 'Nota líquida',
                    value:
                      (selectedLog?.netScore ?? 0) > 0
                        ? `+${selectedLog?.netScore}`
                        : String(selectedLog?.netScore ?? 0),
                  },
                  {
                    label: 'Flashcards',
                    value: String(selectedLog?.flashcardsReviewed ?? 0),
                  },
                  {
                    label: 'Discursivas',
                    value: String(selectedLog?.writtenExercisesCompleted ?? 0),
                  },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3"
                  >
                    <span className="block text-[10px] text-[#697386] dark:text-[#A1A8BD] truncate">
                      {m.label}
                    </span>
                    <span className="block font-mono text-sm font-semibold tabular-nums mt-0.5">
                      {m.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Adaptive Schedule Allocation for Selected Day */}
          <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Alocação adaptativa do dia</h3>
              <span className="font-mono text-xs tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                {selectedPlan.isPrepDay
                  ? 'Preparação opcional'
                  : selectedPlan.isRestDay
                  ? 'Descanso obrigatório'
                  : selectedPlan.isExamDay
                  ? 'Dia da prova'
                  : `Orçamento: ${formatMinutesHuman(selectedPlan.totalBudgetMinutes)}`}
              </span>
            </div>

            {!selectedPlan.isPrepDay &&
              !selectedPlan.isRestDay &&
              !selectedPlan.isExamDay && (
                <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#9674C4]" />
                      Ajustar tempo disponível deste dia
                    </span>
                    <span className="font-mono tabular-nums font-semibold">
                      {formatMinutesHuman(selectedPlan.totalBudgetMinutes)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={480}
                    step={30}
                    value={selectedPlan.totalBudgetMinutes}
                    onChange={(e) =>
                      setDayBudgetOverride(selectedDateKey, Number(e.target.value))
                    }
                    className="w-full accent-[#9674C4]"
                  />
                  <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                    Distribui automaticamente até 3 disciplinas (por prioridade, cobertura do edital e desempenho) com teoria, questões Cebraspe, correções, flashcards e prática discursiva.
                  </p>
                </div>
              )}

            <div className="space-y-2">
              {selectedPlan.blocks.map((block, i) => (
                <div
                  key={`${block.type}-${i}`}
                  className="rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <span>{block.label}</span>
                  {block.minutes > 0 && (
                    <span className="font-mono text-xs tabular-nums text-[#697386] dark:text-[#A1A8BD] shrink-0">
                      {formatMinutesHuman(block.minutes)}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {selectedPlan.subjects.length > 0 && (
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Disciplinas priorizadas (máx. 3):{' '}
                <strong className="text-[#252638] dark:text-[#F1F2F8] font-medium">
                  {selectedPlan.subjects
                    .map((s) => `${s.code}. ${s.shortName}`)
                    .join(' · ')}
                </strong>
              </p>
            )}

            {selectedDateKey === THEORY_CUTOFF_DATE && (
              <p className="text-xs text-[#7B58AD] dark:text-[#C5AEED]">
                Encerramento do período intensivo de teoria, questões, flashcards e discursivas (10 jan 2027).
              </p>
            )}
            {selectedDateKey >= MOCK_PHASE_START &&
              selectedDateKey <= MOCK_PHASE_END && (
                <p className="text-xs text-[#7B58AD] dark:text-[#C5AEED]">
                  Fase de simulados abrangentes, correções detalhadas e revisão estratégica (11–15 jan 2027).
                </p>
              )}
          </section>
        </aside>
      </div>

      {/* Adaptive Schedule Feasibility & Syllabus Capacity Audit */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold flex items-center gap-2">
              {scheduleFeasibility.fitsSchedule ? (
                <CheckCircle2 className="w-4 h-4 text-[#2E855E]" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#B57B14]" />
              )}
              <span>Viabilidade do edital e carga adaptativa (18 dez – 10 jan)</span>
            </h2>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Compara o tempo disponível no calendário intensivo com a carga estimada das 12 disciplinas, considerando prioridade, cobertura auditada e domínio oficial.
            </p>
          </div>
          <span
            className={`text-xs font-medium px-3 py-1 rounded-lg ${
              scheduleFeasibility.fitsSchedule
                ? 'bg-[#D9F2E5] dark:bg-[#183029] text-[#225C41] dark:text-[#9FD8BD]'
                : 'bg-[#F5E8BB] dark:bg-[#332B19] text-[#6B4E10] dark:text-[#EED78E]'
            }`}
          >
            {scheduleFeasibility.fitsSchedule
              ? 'Compatível com o cronograma'
              : `Excede em +${formatHoursHuman(scheduleFeasibility.overflowHours)}`}
          </span>
        </div>

        {/* Capacity Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              label: 'Dias intensivos restantes',
              value: `${scheduleFeasibility.remainingIntensiveDays} dias`,
            },
            {
              label: 'Capacidade total (18 dez–10 jan)',
              value: formatHoursHuman(scheduleFeasibility.availableIntensiveHours),
            },
            {
              label: 'Carga restante do edital',
              value: formatHoursHuman(scheduleFeasibility.totalRequiredHours),
            },
            {
              label: 'Disciplinas sinalizadas',
              value: String(scheduleFeasibility.flaggedSubjects.length),
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3.5"
            >
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">{stat.label}</p>
              <p className="font-mono text-base font-semibold tabular-nums mt-0.5">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Per-Subject Feasibility Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="text-[#697386] dark:text-[#A1A8BD] border-b border-[#E5E7F0] dark:border-[#2C3044]">
              <tr>
                <th className="py-2 pr-3 font-semibold">Disciplina</th>
                <th className="py-2 px-3 font-semibold">Alocado</th>
                <th className="py-2 px-3 font-semibold">Necessário</th>
                <th className="py-2 px-3 font-semibold">Cobertura / Domínio</th>
                <th className="py-2 pl-3 font-semibold text-right">Situação até 10 jan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
              {scheduleFeasibility.allSubjects.map((item) => (
                <tr key={item.subjectId}>
                  <td className="py-2.5 pr-3 font-medium">
                    <span className="font-mono text-[#7B58AD] dark:text-[#C5AEED] mr-1.5">
                      {item.subjectCode}.
                    </span>
                    {item.subjectName}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">
                    {formatHoursHuman(item.allocatedHours)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">
                    {formatHoursHuman(item.remainingRequiredHours)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                    {item.coveragePct}% edital · {item.masteryPct}% domínio
                  </td>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                    {item.status === 'excede_cronograma' ? (
                      <span className="text-[#9E3254] dark:text-[#F09EB6] font-medium">
                        Excede (+{formatHoursHuman(item.deficitHours)})
                      </span>
                    ) : item.status === 'apertado' ? (
                      <span className="text-[#9B6F12] dark:text-[#E8C56E] font-medium">
                        Apertado
                      </span>
                    ) : (
                      <span className="text-[#2E855E] dark:text-[#7AD3A8] font-medium">
                        Adequado
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Recommendations */}
        {scheduleFeasibility.recommendations.length > 0 && (
          <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1.5 text-xs">
            <p className="font-semibold">Recomendações do motor adaptativo</p>
            <ul className="space-y-1 text-[#4A5268] dark:text-[#C8CEE0] list-disc pl-4">
              {scheduleFeasibility.recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
};

