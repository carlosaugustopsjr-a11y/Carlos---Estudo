import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Circle,
  Coffee,
  Flame,
  GraduationCap,
  Play,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Target,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  EXAM_DATE,
  formatDatePtBr,
  formatHoursHuman,
  formatMinutesHuman,
  getCountdownToExam,
  getCountdownToOfficialStart,
  getSaoPauloNowParts,
  STUDY_START_DATE,
} from '../utils/dateTime';

export const DashboardView: React.FC = () => {
  const {
    state,
    todayKey,
    isPrepDay,
    isRestDay,
    isExamDay,
    todayLog,
    todayMissions,
    optionalPrepChecklist,
    levelInfo,
    officialDueFlashcards,
    officialActiveMistakesList,
    officialExamSessions,
    demoActivityExcludedCount,
    totalStudyMinutes,
    overallNetScore,
    syllabusCoveragePct,
    adaptiveSchedule,
    scheduleFeasibility,
    setActiveSection,
    openLesson,
    completeRecoveryTask,
  } = useStudy();

  const [countdown, setCountdown] = useState(() => getCountdownToExam());
  const [startCountdown, setStartCountdown] = useState(() =>
    getCountdownToOfficialStart()
  );
  const nowParts = getSaoPauloNowParts();

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getCountdownToExam());
      setStartCountdown(getCountdownToOfficialStart());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const activeLesson =
    state.lessons.find((l) => l.id === state.activeLessonId) ?? state.lessons[0];
  const activeSubject = state.subjects.find((s) => s.id === activeLesson?.subjectId);
  const activeProg = state.lessonProgress[activeLesson.id];

  const stageOrder = [
    { id: 'panorama' as const, label: '1. Panorama estratégico' },
    { id: 'teoria' as const, label: '2. Teoria completa' },
    { id: 'recuperacao' as const, label: '3. Recuperação ativa' },
    { id: 'exercicios' as const, label: '4. Exercícios de fixação' },
    { id: 'flashcards' as const, label: '5. Flashcards' },
    { id: 'turbo' as const, label: '6. Revisão turbo' },
    { id: 'simulado' as const, label: '7. Simulado da aula' },
  ];
  const nextStage =
    stageOrder.find((st) => !activeProg?.completedStages.includes(st.id)) ??
    stageOrder[0];

  const missionsDone = todayMissions.filter((m) => m.completed).length;
  const dailyMissionPct =
    todayMissions.length > 0
      ? Math.round((missionsDone / todayMissions.length) * 100)
      : 0;

  const optionalDone = optionalPrepChecklist.filter((m) => m.completed).length;
  const optionalPct =
    optionalPrepChecklist.length > 0
      ? Math.round((optionalDone / optionalPrepChecklist.length) * 100)
      : 0;

  const weeklyProgressPct = Math.round(
    (state.weeklyChallenges.reduce(
      (acc, c) => acc + Math.min(1, c.progress / Math.max(1, c.target)),
      0
    ) /
      Math.max(1, state.weeklyChallenges.length)) *
      100
  );

  const nextAchievement = state.achievements.find((a) => !a.unlockedAt);
  const todayPlan =
    adaptiveSchedule.find((d) => d.dateKey === todayKey) ?? adaptiveSchedule[0];
  const launchDayPlan = adaptiveSchedule.find(
    (d) => d.dateKey === STUDY_START_DATE
  );

  return (
    <div className="space-y-8">
      {/* Primary Hero Anchor: Personalized Greeting + Exam Countdown + Continue Studying CTA */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-medium text-[#697386] dark:text-[#A1A8BD]">
              {nowParts.weekdayPt} · {formatDatePtBr(todayKey)} ·{' '}
              {isPrepDay
                ? 'Dia de preparação e configuração · '
                : isRestDay
                ? 'Dia de descanso obrigatório · '
                : isExamDay
                ? 'Dia da prova · '
                : ''}
              Brasília (America/Sao_Paulo)
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
              Bom retorno, {state.settings.studentName}.
            </h1>
            {isPrepDay ? (
              <p className="text-sm sm:text-[15px] text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
                Hoje (17 dez) é o seu <strong className="text-[#252638] dark:text-[#F1F2F8] font-medium">dia de preparação e configuração</strong>, sem missões obrigatórias nem penalidade. A jornada oficial intensiva (até{' '}
                {formatMinutesHuman(state.settings.intensiveDayMinutes)}/dia) e a sequência oficial começam amanhã,{' '}
                <strong className="text-[#252638] dark:text-[#F1F2F8] font-medium">18 de dezembro de 2026</strong>.
              </p>
            ) : isRestDay ? (
              <p className="text-sm sm:text-[15px] text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
                Hoje (16 jan) é o seu <strong className="text-[#252638] dark:text-[#F1F2F8] font-medium">dia de descanso obrigatório</strong>. Sua sequência oficial está protegida — priorize sono, hidratação e tranquilidade para a prova de amanhã.
              </p>
            ) : isExamDay ? (
              <p className="text-sm sm:text-[15px] text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
                Chegou o dia da prova da Câmara dos Deputados (17 jan 2027). Confie na estratégia Cebraspe construída ao longo de toda a preparação.
              </p>
            ) : (
              <p className="text-sm sm:text-[15px] text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
                Próximo passo recomendado:{' '}
                <strong className="text-[#252638] dark:text-[#F1F2F8] font-medium">
                  {activeLesson.title}
                </strong>{' '}
                ({nextStage.label}).
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openLesson(activeLesson.id, nextStage.id)}
                className="px-5 py-3 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Continuar estudando</span>
              </button>

              {isPrepDay ? (
                <button
                  type="button"
                  onClick={() => setActiveSection('aula-inaugural')}
                  className="px-4 py-3 rounded-xl bg-[#E9DFF8] dark:bg-[#2D2340] hover:bg-[#DCCCF4] dark:hover:bg-[#392B52] text-[#252638] dark:text-[#F1F2F8] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <GraduationCap className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
                  <span>Abrir Aula 00 · Carreira</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveSection('simulados')}
                  className="px-4 py-3 rounded-xl bg-[#F3F4F9] dark:bg-[#222536] hover:bg-[#E9DFF8] dark:hover:bg-[#2D2340] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Praticar Cebraspe</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveSection('anotacoes')}
                className="px-4 py-3 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <StickyNote className="w-4 h-4 text-[#9674C4]" />
                <span>
                  Minhas anotações
                  {(state.pdfAnnotations?.length ?? 0) > 0
                    ? ` (${state.pdfAnnotations!.length})`
                    : ''}
                </span>
              </button>
            </div>
          </div>

          {/* Countdown Block */}
          <div className="rounded-2xl bg-[#E9DFF8]/55 dark:bg-[#2D2340]/70 border border-[#DCCCF4] dark:border-[#49376B] px-6 py-5 shrink-0 min-w-[270px]">
            <div className="text-xs font-medium text-[#697386] dark:text-[#C5AEED]">
              Contagem regressiva · Prova {formatDatePtBr(EXAM_DATE)}
            </div>
            <div className="mt-2 flex items-baseline gap-4 font-mono tabular-nums">
              <div>
                <span className="text-3xl sm:text-4xl font-semibold text-[#252638] dark:text-[#F1F2F8]">
                  {countdown.days}
                </span>
                <span className="text-xs text-[#697386] dark:text-[#A1A8BD] ml-1">dias</span>
              </div>
              <div>
                <span className="text-xl font-semibold text-[#252638] dark:text-[#F1F2F8]">
                  {String(countdown.hours).padStart(2, '0')}
                </span>
                <span className="text-xs text-[#697386] dark:text-[#A1A8BD] ml-1">h</span>
              </div>
              <div>
                <span className="text-xl font-semibold text-[#252638] dark:text-[#F1F2F8]">
                  {String(countdown.minutes).padStart(2, '0')}
                </span>
                <span className="text-xs text-[#697386] dark:text-[#A1A8BD] ml-1">min</span>
              </div>
            </div>
            <div className="mt-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
              Câmara dos Deputados · Analista Legislativo (Jornalismo)
            </div>
            {!startCountdown.hasStarted && (
              <div className="mt-3 pt-2.5 border-t border-[#D3C0F0] dark:border-[#49376B] flex items-center justify-between gap-2 text-[11px] font-medium text-[#5A3D8A] dark:text-[#D9C6FA]">
                <span>Largada oficial (18 dez)</span>
                <span className="font-mono tabular-nums">
                  em {startCountdown.hours}h {String(startCountdown.minutes).padStart(2, '0')}min
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Special Inaugural Lesson Spotlight — Aula 00 */}
      {(() => {
        const inaugural = state.inauguralLesson;
        const doneCount = inaugural?.completedChapterIds?.length ?? 0;
        const unlocked = Boolean(inaugural?.achievementUnlockedAt);
        return (
          <section className="rounded-2xl bg-[#E9DFF8]/45 dark:bg-[#251D36] border border-[#D8C5F2] dark:border-[#463466] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#D8C5F2] dark:border-[#463466] text-[#7B58AD] dark:text-[#C5AEED] flex items-center justify-center shrink-0 mt-0.5">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#64429A] dark:text-[#D5C0FA]">
                    Aula Inaugural Especial · 35–45 min · Sem penalidade
                  </span>
                  <span className="text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums">
                    {doneCount}/7 capítulos
                    {unlocked ? ' · Conquista desbloqueada (+100 XP)' : ' · +100 XP ao concluir'}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-[#252638] dark:text-[#F1F2F8]">
                  Aula 00 — Conhecendo minha futura carreira: Seu caminho até a Câmara dos Deputados
                </h2>
                <p className="text-xs text-[#4F4863] dark:text-[#C4BED6] leading-relaxed">
                  Explore a missão institucional da Câmara, a carreira de Analista Legislativo (Jornalismo), o edital Cebraspe, as 12 disciplinas, o tour completo da plataforma e o Primeiro Desafio — livre de obrigatoriedade hoje e sem distorcer estatísticas oficiais.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('aula-inaugural')}
              className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center gap-2 shrink-0 whitespace-nowrap"
            >
              <span>{doneCount > 0 ? 'Continuar Aula 00' : 'Iniciar Aula 00'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </section>
        );
      })()}

      {/* Positive Recovery Missions after any missed mandatory study day */}
      {(state.commitment?.recoveryMissions ?? []).some((m) => !m.completed) && (
        <section className="rounded-2xl bg-[#D9F2E5]/55 dark:bg-[#173026] border border-[#B0E0C8] dark:border-[#285341] px-5 py-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E5C3E] dark:text-[#98E2BD]">
            <Sparkles className="w-4 h-4" />
            <span>Missão de Recuperação ativa — retome o ritmo com bônus de XP</span>
          </div>
          <div className="space-y-2.5">
            {(state.commitment?.recoveryMissions ?? [])
              .filter((m) => !m.completed)
              .map((mission) => (
                <div
                  key={mission.id}
                  className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#C6E8D6] dark:border-[#2A5344] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-semibold">
                      {mission.title}{' '}
                      <span className="font-mono text-xs text-[#2E855E] dark:text-[#7AD3A8]">
                        (+{mission.xpBonus} XP)
                      </span>
                    </p>
                    <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                      {mission.description} · Progresso:{' '}
                      <span className="font-mono font-medium">
                        {mission.completedTasks}/{mission.targetTasks} etapa(s)
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => completeRecoveryTask(mission.id)}
                      className="px-3.5 py-2 rounded-xl bg-[#2E855E] hover:bg-[#256D4C] text-white text-xs font-medium whitespace-nowrap"
                    >
                      Registrar etapa concluída
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Schedule Feasibility Alert when syllabus exceeds remaining intensive window */}
      {!scheduleFeasibility.fitsSchedule && (
        <section className="rounded-2xl bg-[#F5E8BB]/55 dark:bg-[#332B19]/65 border border-[#E4D191] dark:border-[#574828] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#9B6F12] dark:text-[#E8C56E] shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                Atenção de viabilidade: {scheduleFeasibility.flaggedSubjects.length} disciplina(s) excedem a janela teórica até 10 jan
              </p>
              <p className="text-[#564821] dark:text-[#DFCFA0] leading-relaxed">
                Carga restante estimada de{' '}
                <span className="font-mono font-medium">
                  {formatHoursHuman(scheduleFeasibility.totalRequiredHours)}
                </span>{' '}
                para{' '}
                <span className="font-mono font-medium">
                  {formatHoursHuman(scheduleFeasibility.availableIntensiveHours)}
                </span>{' '}
                disponíveis entre 18 dez e 10 jan (+{formatHoursHuman(scheduleFeasibility.overflowHours)} de excedente). Priorize matérias de maior peso no Calendário ou na Trilha.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('calendario')}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E4D191] dark:border-[#574828] text-xs font-medium whitespace-nowrap hover:border-[#9674C4] shrink-0"
          >
            Revisar cronograma
          </button>
        </section>
      )}

      {/* Key Metrics Strip (Official statistics — demo activity excluded) */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5">
          <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
            <span>Nível e Experiência</span>
            <span className="font-mono tabular-nums">Nível {levelInfo.level}</span>
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums">
            {state.xp} XP
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
            <div
              className="h-full bg-[#9674C4]"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#697386] dark:text-[#A1A8BD] truncate">
            {levelInfo.title}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5">
          <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
            <span>Sequência Oficial</span>
            <Flame className="w-4 h-4 text-[#9674C4]" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums">
            {state.streakDays} {state.streakDays === 1 ? 'dia' : 'dias'}
          </div>
          {isPrepDay ? (
            <>
              <p className="mt-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
                Inicia em 18 dez · Sem penalidade hoje
              </p>
              <p className="mt-0.5 text-xs text-[#697386] dark:text-[#A1A8BD] tabular-nums">
                Tempo oficial: {formatMinutesHuman(totalStudyMinutes)}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-xs text-[#697386] dark:text-[#A1A8BD] tabular-nums">
                Total oficial: {formatMinutesHuman(totalStudyMinutes)}
              </p>
              <p className="mt-0.5 text-xs text-[#697386] dark:text-[#A1A8BD] tabular-nums">
                Hoje: {formatMinutesHuman(todayLog.studyMinutes)}
              </p>
            </>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5">
          <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
            <span>Saldo Líquido Cebraspe</span>
            <Target className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums">
            {overallNetScore > 0 ? `+${overallNetScore}` : overallNetScore}
          </div>
          <p className="mt-2 text-xs text-[#697386] dark:text-[#A1A8BD] tabular-nums">
            {officialExamSessions.length} simulado(s) oficial(is) · Edital: {syllabusCoveragePct}%
          </p>
          <button
            type="button"
            onClick={() => setActiveSection('auditoria')}
            className="mt-0.5 text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
          >
            Ver auditoria do edital
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5">
          <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
            <span>Revisões e Erros Oficiais</span>
            <AlertCircle className="w-4 h-4 text-[#B05C7A] dark:text-[#E8A2B8]" />
          </div>
          <div className="mt-2 flex items-baseline gap-3 font-mono tabular-nums">
            <span className="text-2xl font-semibold">{officialDueFlashcards.length}</span>
            <span className="text-xs text-[#697386] dark:text-[#A1A8BD]">revisões</span>
            <span className="text-[#697386] dark:text-[#A1A8BD]">·</span>
            <span className="text-2xl font-semibold">{officialActiveMistakesList.length}</span>
            <span className="text-xs text-[#697386] dark:text-[#A1A8BD]">erros</span>
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setActiveSection('revisoes')}
              className="font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
            >
              Revisar agora
            </button>
            <span className="text-[#697386]">·</span>
            <button
              type="button"
              onClick={() => setActiveSection('erros')}
              className="font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
            >
              Caderno de erros
            </button>
          </div>
        </div>
      </section>

      {/* Main Two-Column Action Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Today's Study Missions or Prep/Rest State (7 cols) */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6">
          {isPrepDay ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E7F0] dark:border-[#2C3044]">
                <div>
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#9674C4]" />
                    <span>Preparação opcional de hoje (17 dez)</span>
                  </h2>
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                    Nenhuma missão obrigatória nem penalidade hoje. Deixe seu ambiente pronto para começar em ritmo intensivo amanhã (18 dez).
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <span className="text-sm font-semibold">
                    {optionalDone}/{optionalPrepChecklist.length}
                  </span>
                  <span className="text-xs text-[#697386] dark:text-[#A1A8BD] ml-1.5">
                    ({optionalPct}%)
                  </span>
                </div>
              </div>

              <div className="mt-4 divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
                {optionalPrepChecklist.map((item) => (
                  <div
                    key={item.id}
                    className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {item.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-[#2E855E] dark:text-[#7AD3A8] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#C1C7D6] dark:text-[#454B63] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-sm font-medium ${
                              item.completed ? 'line-through text-[#697386] dark:text-[#A1A8BD]' : ''
                            }`}
                          >
                            {item.title}
                          </p>
                          <span className="text-[11px] font-medium text-[#7B58AD] dark:text-[#C5AEED] shrink-0">
                            Opcional
                          </span>
                        </div>
                        <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection(item.targetSection)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:bg-[#E9DFF8]/60 dark:hover:bg-[#2D2340] transition-colors shrink-0 whitespace-nowrap"
                    >
                      {item.completed ? 'Revisar' : 'Configurar'}
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : isRestDay ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#D9F2E5] dark:bg-[#183029] text-[#2E855E] dark:text-[#7AD3A8] flex items-center justify-center mx-auto">
                <Coffee className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold">
                Dia de descanso obrigatório (16 jan 2027)
              </h2>
              <p className="text-xs sm:text-sm text-[#697386] dark:text-[#A1A8BD] max-w-md mx-auto leading-relaxed">
                Nenhuma missão obrigatória hoje. Sua sequência oficial está protegida automaticamente. Separe documento com foto, caneta preta transparente e descanse bem para a prova.
              </p>
            </div>
          ) : isExamDay ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#E9DFF8] dark:bg-[#2D2340] text-[#7B58AD] dark:text-[#C5AEED] flex items-center justify-center mx-auto">
                <Award className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold">
                Dia da Prova — 17 de janeiro de 2027
              </h2>
              <p className="text-xs sm:text-sm text-[#697386] dark:text-[#A1A8BD] max-w-md mx-auto leading-relaxed">
                Câmara dos Deputados · Analista Legislativo (Jornalismo). Mantenha gestão de tempo, deixe em branco apenas o que gerar dúvida real e boa prova, {state.settings.studentName}.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E7F0] dark:border-[#2C3044]">
                <div>
                  <h2 className="text-base font-semibold">Missões oficiais de hoje</h2>
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                    Conclua as {todayMissions.length} missões para desbloquear o bônus diário de +150 XP
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <span className="text-sm font-semibold">
                    {missionsDone}/{todayMissions.length}
                  </span>
                  <span className="text-xs text-[#697386] dark:text-[#A1A8BD] ml-1.5">
                    ({dailyMissionPct}%)
                  </span>
                </div>
              </div>

              <div className="mt-4 divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
                {todayMissions.map((mission) => {
                  const pct =
                    mission.target > 0
                      ? Math.min(100, Math.round((mission.progress / mission.target) * 100))
                      : 0;
                  return (
                    <div
                      key={mission.id}
                      className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {mission.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-[#2E855E] dark:text-[#7AD3A8] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-5 h-5 text-[#C1C7D6] dark:text-[#454B63] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`text-sm font-medium ${
                                mission.completed
                                  ? 'line-through text-[#697386] dark:text-[#A1A8BD]'
                                  : ''
                              }`}
                            >
                              {mission.title}
                            </p>
                            <span className="text-xs font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD] shrink-0">
                              {mission.progress}/{mission.target} {mission.unit}
                            </span>
                          </div>
                          <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                            {mission.description}
                          </p>
                          <div className="mt-2 h-1.5 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                mission.completed ? 'bg-[#4BA87C]' : 'bg-[#9674C4]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveSection(mission.targetSection)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:bg-[#E9DFF8]/60 dark:hover:bg-[#2D2340] transition-colors shrink-0 whitespace-nowrap"
                      >
                        {mission.completed ? 'Revisitar' : 'Ir agora'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Right: Adaptive Plan Today + Launch Preview (on Prep Day) + Weekly Progress & Next Achievement (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Today's Adaptive Budget */}
          <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold">
                {isPrepDay ? 'Cronograma de hoje e largada (18 dez)' : 'Plano adaptativo de hoje'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('calendario')}
                className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
              >
                Abrir calendário
              </button>
            </div>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mb-4">
              {todayPlan.phaseLabel} · Orçamento:{' '}
              <span className="font-mono tabular-nums font-medium text-[#252638] dark:text-[#F1F2F8]">
                {todayPlan.isPrepDay
                  ? 'Opcional (0h obrigatórias)'
                  : formatMinutesHuman(todayPlan.totalBudgetMinutes)}
              </span>
            </p>
            <div className="space-y-2.5">
              {todayPlan.blocks.map((block, i) => (
                <div
                  key={`${block.type}-${i}`}
                  className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-[#E5E7F0] dark:border-[#2C3044] text-sm"
                >
                  <span className="truncate">{block.label}</span>
                  {block.minutes > 0 && (
                    <span className="font-mono text-xs tabular-nums text-[#697386] dark:text-[#A1A8BD] shrink-0">
                      {formatMinutesHuman(block.minutes)}
                    </span>
                  )}
                </div>
              ))}
            </div>
            {todayPlan.subjects.length > 0 && (
              <p className="mt-3 text-xs text-[#697386] dark:text-[#A1A8BD]">
                Disciplinas previstas (máx. 3):{' '}
                <span className="text-[#252638] dark:text-[#F1F2F8]">
                  {todayPlan.subjects.map((s) => s.shortName).join(' · ')}
                </span>
              </p>
            )}

            {/* Preview of Official Intensive Launch on Dec 18 when viewing on Dec 17 Prep Day */}
            {isPrepDay && launchDayPlan && (
              <div className="mt-4 pt-4 border-t border-[#E5E7F0] dark:border-[#2C3044] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#7B58AD] dark:text-[#C5AEED] inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Amanhã (18 dez) · Início intensivo
                  </span>
                  <span className="font-mono tabular-nums font-medium">
                    {formatMinutesHuman(launchDayPlan.totalBudgetMinutes)}
                  </span>
                </div>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  3 disciplinas previstas:{' '}
                  <strong className="text-[#252638] dark:text-[#F1F2F8] font-medium">
                    {launchDayPlan.subjects.map((s) => s.shortName).join(' · ')}
                  </strong>
                </p>
                <div className="space-y-1.5">
                  {launchDayPlan.blocks.map((block, idx) => (
                    <div
                      key={`launch-${block.type}-${idx}`}
                      className="flex items-center justify-between gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]"
                    >
                      <span className="truncate">{block.label}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatMinutesHuman(block.minutes)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Weekly Progress & Next Achievement */}
          <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-semibold">Progresso semanal</span>
                <span className="font-mono text-xs tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                  {weeklyProgressPct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
                <div
                  className="h-full bg-[#9674C4] transition-all duration-300"
                  style={{ width: `${weeklyProgressPct}%` }}
                />
              </div>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-2">
                Disciplina ativa em foco: {activeSubject?.name ?? 'Regimento Interno'}
              </p>
            </div>

            {nextAchievement && (
              <div className="pt-4 border-t border-[#E5E7F0] dark:border-[#2C3044]">
                <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD] mb-2">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Award className="w-3.5 h-3.5 text-[#9674C4]" />
                    Próxima conquista desbloqueável
                  </span>
                  <span className="font-mono tabular-nums">+{nextAchievement.xpReward} XP</span>
                </div>
                <p className="text-sm font-semibold">{nextAchievement.title}</p>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                  {nextAchievement.description}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('conquistas')}
                  className="mt-2.5 text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                >
                  Ver todas as conquistas
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Transparent Demonstration Banner */}
      <div className="rounded-2xl bg-[#DCEBFA]/55 dark:bg-[#1D2B3D]/70 border border-[#C2DCF6] dark:border-[#2B405A] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <p className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
            Atividades de demonstração são excluídas das estatísticas oficiais
          </p>
          <p className="text-[#4F5A70] dark:text-[#B9C5DA]">
            A Aula 01 demonstrativa, questões iniciais e flashcards de teste permanecem separados para experimentar a plataforma sem distorcer seu tempo oficial, sequência, saldo Cebraspe ou conquistas.
            {demoActivityExcludedCount > 0
              ? ` (${demoActivityExcludedCount} registro(s) de demonstração isolado(s) das métricas oficiais.)`
              : ''}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveSection('biblioteca')}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#C2DCF6] dark:border-[#2B405A] font-medium whitespace-nowrap hover:border-[#9674C4]"
          >
            Ir para Biblioteca
          </button>
        </div>
      </div>
    </div>
  );
};

