import React from 'react';
import { Award, CheckCircle2, Flame, Lock, ShieldCheck, Trophy } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatMinutesHuman } from '../utils/dateTime';

export const AchievementsView: React.FC = () => {
  const {
    state,
    isPrepDay,
    levelInfo,
    totalStudyMinutes,
    officialExamSessions,
    officialRecoveredMistakesList,
  } = useStudy();

  const unlockedCount = state.achievements.filter((a) => Boolean(a.unlockedAt)).length;
  const bestNetScore = officialExamSessions.reduce(
    (best, s) => Math.max(best, s.netScore),
    0
  );
  const officialRewards = state.rewardEvents.filter((ev) => !ev.isDemo);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Conquistas e progresso</h1>
        <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
          Recompensas baseadas em esforço oficial consistente (início em 18 dez 2026) e domínio demonstrado. Atividades de demonstração não contam para conquistas nem recordes oficiais.
        </p>
      </div>

      {/* Personal Records & Level Banner */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="md:col-span-2 space-y-2">
          <p className="text-xs text-[#7B58AD] dark:text-[#C5AEED] font-medium">
            Nível {levelInfo.level} · {levelInfo.title}
          </p>
          <p className="text-3xl font-semibold font-mono tabular-nums">{state.xp} XP</p>
          <div className="h-2 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
            <div
              className="h-full bg-[#9674C4]"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
          <p className="text-xs text-[#697386] dark:text-[#A1A8BD] tabular-nums">
            {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP oficial para o próximo nível
          </p>
        </div>

        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#697386] dark:text-[#A1A8BD]">
            <Flame className="w-3.5 h-3.5 text-[#9674C4]" />
            <span>Sequência oficial</span>
          </div>
          <p className="text-xl font-semibold font-mono tabular-nums">
            {state.longestStreak} dia(s)
          </p>
          <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
            {isPrepDay && state.longestStreak === 0
              ? 'Inicia 18 dez · Sem penalidade em 17 dez'
              : `Tempo oficial: ${formatMinutesHuman(totalStudyMinutes)}`}
          </p>
        </div>

        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#697386] dark:text-[#A1A8BD]">
            <Trophy className="w-3.5 h-3.5 text-[#C89B2D]" />
            <span>Melhor nota líquida oficial</span>
          </div>
          <p className="text-xl font-semibold font-mono tabular-nums">
            {bestNetScore > 0 ? `+${bestNetScore}` : bestNetScore}
          </p>
          <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
            Erros oficiais recuperados: {officialRecoveredMistakesList.length}
          </p>
        </div>
      </section>

      {/* Weekly Challenges */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
        <h2 className="text-base font-semibold">Desafios da semana</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.weeklyChallenges.map((wc) => {
            const pct = Math.min(100, Math.round((wc.progress / wc.target) * 100));
            return (
              <div
                key={wc.id}
                className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{wc.title}</span>
                  <span className="font-mono tabular-nums text-[#7B58AD] dark:text-[#C5AEED]">
                    +{wc.xpBonus} XP
                  </span>
                </div>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  {wc.description}
                </p>
                <div className="h-1.5 w-full rounded-full bg-[#E5E7F0] dark:bg-[#2C3044] overflow-hidden">
                  <div
                    className={`h-full ${wc.completed ? 'bg-[#3C9A6E]' : 'bg-[#9674C4]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                  {wc.progress}/{wc.target} {wc.completed ? '· Concluído' : ''}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Insígnias e marcos</h2>
          <span className="text-xs font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD]">
            {unlockedCount}/{state.achievements.length} desbloqueadas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {state.achievements.map((ach) => {
            const unlocked = Boolean(ach.unlockedAt);
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-5 space-y-3 ${
                  unlocked
                    ? 'bg-[#E9DFF8]/45 dark:bg-[#2D2340]/70 border-[#9674C4]/50'
                    : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] opacity-80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      unlocked
                        ? 'bg-[#9674C4] text-white'
                        : 'bg-[#F3F4F9] dark:bg-[#222536] text-[#697386]'
                    }`}
                  >
                    {unlocked ? <Award className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#7B58AD] dark:text-[#C5AEED]">
                    +{ach.xpReward} XP
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{ach.title}</h3>
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-1 leading-relaxed">
                    {ach.description}
                  </p>
                </div>
                <p className="text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD] inline-flex items-center gap-1">
                  {unlocked ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#3C9A6E]" />
                      <span>Desbloqueada</span>
                    </>
                  ) : (
                    <span>Meta: {ach.requirementLabel}</span>
                  )}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Anti-Farming Official XP Event Ledger */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#9674C4]" />
            <h2 className="text-base font-semibold">Registro de recompensas oficiais (anti-farming)</h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD]">
            {officialRewards.length} evento(s)
          </span>
        </div>

        {officialRewards.length === 0 ? (
          <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
            A partir de 18 dez, conclua capítulos oficiais (+20 XP), acerte questões oficiais (+10 XP), revise flashcards reais (+5 XP) ou finalize um Pomodoro (+25 XP) para registrar seus marcos aqui.
          </p>
        ) : (
          <div className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044] max-h-64 overflow-y-auto">
            {officialRewards.slice(0, 20).map((ev) => (
              <div
                key={ev.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-medium">{ev.label}</p>
                  <p className="text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums">
                    {ev.dateKey}
                  </p>
                </div>
                <span className="font-mono font-semibold text-[#2E855E] dark:text-[#7AD3A8] tabular-nums">
                  +{ev.xp} XP
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

