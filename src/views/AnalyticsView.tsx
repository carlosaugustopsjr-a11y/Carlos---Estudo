import React from 'react';
import { Info } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatMinutesHuman, STUDY_START_DATE } from '../utils/dateTime';

export const AnalyticsView: React.FC = () => {
  const {
    state,
    subjectMasteryMap,
    officialActiveMistakesList,
    officialRecoveredMistakesList,
    officialExamSessions,
    demoExamSessionsCount,
    demoActivityExcludedCount,
    totalStudyMinutes,
    overallNetScore,
  } = useStudy();

  const sortedSubjects = [...state.subjects].sort((a, b) => a.priority - b.priority);

  // Official flashcards only (exclude demonstration cards)
  const officialFlashcards = state.flashcards.filter(
    (f) => f.origin !== 'demonstracao'
  );
  const srsBuckets = [
    {
      label: 'Novo / 1 dia',
      count: officialFlashcards.filter((f) => f.intervalStep === 0).length,
      color: '#9674C4',
    },
    {
      label: 'Curto prazo (3d)',
      count: officialFlashcards.filter((f) => f.intervalStep === 1).length,
      color: '#6BA7E0',
    },
    {
      label: 'Consolidando (7d)',
      count: officialFlashcards.filter((f) => f.intervalStep === 2).length,
      color: '#52B488',
    },
    {
      label: 'Retenção alta (14d)',
      count: officialFlashcards.filter((f) => f.intervalStep >= 3).length,
      color: '#2E855E',
    },
  ];
  const totalOfficialCards = Math.max(1, officialFlashcards.length);

  // Official study consistency: days from STUDY_START_DATE (Dec 18, 2026) onward
  const dailyEntries = Object.values(state.dailyLogs)
    .filter((d) => d.dateKey >= STUDY_START_DATE)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .slice(-10);
  const maxDailyMinutes = Math.max(
    60,
    ...dailyEntries.map((d) => d.studyMinutes)
  );

  // Net-score evolution across OFFICIAL exam sessions only (chronological)
  const chronologicalSessions = [...officialExamSessions].reverse();
  const minScore = Math.min(-2, ...chronologicalSessions.map((s) => s.netScore));
  const maxScore = Math.max(5, ...chronologicalSessions.map((s) => s.netScore));
  const scoreSpan = Math.max(1, maxScore - minScore);

  const totalAnswers = officialExamSessions.reduce(
    (acc, s) => acc + s.correctCount + s.wrongCount,
    0
  );
  const totalCorrect = officialExamSessions.reduce(
    (acc, s) => acc + s.correctCount,
    0
  );
  const overallAccuracy =
    totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Meu desempenho</h1>
        <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
          Estatísticas oficiais de retenção, domínio por disciplina, consistência a partir de 18 dez 2026 e evolução líquida Cebraspe.
        </p>
      </div>

      {/* Transparency Banner: Demo Exclusion */}
      <div className="rounded-2xl bg-[#DCEBFA]/55 dark:bg-[#1D2B3D]/70 border border-[#C2DCF6] dark:border-[#2B405A] px-5 py-3.5 flex items-start gap-3 text-xs">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#3B6A9C] dark:text-[#98C2EC]" />
        <p className="leading-relaxed">
          <strong>Integridade estatística:</strong> atividades de demonstração são excluídas de todos os indicadores oficiais abaixo. O dia 17 dez (preparação e configuração) não gera penalidade na consistência.
          {demoActivityExcludedCount > 0 || demoExamSessionsCount > 0
            ? ` (${demoExamSessionsCount} simulado(s) e ${demoActivityExcludedCount} registro(s) de demonstração filtrados.)`
            : ''}
        </p>
      </div>

      {/* Top Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tempo oficial estudado', value: formatMinutesHuman(totalStudyMinutes) },
          { label: 'Taxa de acerto oficial', value: `${overallAccuracy}%` },
          {
            label: 'Saldo líquido oficial',
            value: overallNetScore > 0 ? `+${overallNetScore}` : String(overallNetScore),
          },
          {
            label: 'Erros oficiais recuperados (4/4)',
            value: `${officialRecoveredMistakesList.length}/${
              officialActiveMistakesList.length + officialRecoveredMistakesList.length
            }`,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5"
          >
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">{item.label}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums mt-1.5">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts 2x2 Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Net-Score Evolution SVG Chart */}
        <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold">Evolução da pontuação líquida Cebraspe</h2>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Saldo líquido (+1 / −1 / 0) nas sessões oficiais (demonstrações excluídas)
            </p>
          </div>

          {chronologicalSessions.length === 0 ? (
            <div className="h-48 rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center px-6 text-center text-xs text-[#697386] dark:text-[#A1A8BD]">
              Conclua seu primeiro simulado com questões oficiais (geradas a partir dos seus PDFs ou da Biblioteca) para acompanhar a curva real de evolução líquida.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg viewBox="0 0 460 190" className="w-full h-48">
                {/* Zero baseline */}
                {(() => {
                  const zeroY = 160 - ((0 - minScore) / scoreSpan) * 130;
                  return (
                    <>
                      <line
                        x1="36"
                        y1={zeroY}
                        x2="444"
                        y2={zeroY}
                        stroke="currentColor"
                        strokeDasharray="4 4"
                        className="text-[#C9CEDC] dark:text-[#3A3F57]"
                      />
                      <text
                        x="10"
                        y={zeroY + 4}
                        fontSize="10"
                        className="fill-[#697386] dark:fill-[#A1A8BD] font-mono"
                      >
                        0
                      </text>
                    </>
                  );
                })()}

                {/* Polyline */}
                {chronologicalSessions.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#9674C4"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={chronologicalSessions
                      .map((s, idx) => {
                        const x =
                          48 +
                          (idx / Math.max(1, chronologicalSessions.length - 1)) * 384;
                        const y = 160 - ((s.netScore - minScore) / scoreSpan) * 130;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                )}

                {/* Points */}
                {chronologicalSessions.map((s, idx) => {
                  const x =
                    chronologicalSessions.length === 1
                      ? 230
                      : 48 +
                        (idx / Math.max(1, chronologicalSessions.length - 1)) * 384;
                  const y = 160 - ((s.netScore - minScore) / scoreSpan) * 130;
                  return (
                    <g key={s.id}>
                      <circle cx={x} cy={y} r="5" fill="#9674C4" />
                      <text
                        x={x}
                        y={y - 10}
                        textAnchor="middle"
                        fontSize="11"
                        className="fill-[#252638] dark:fill-[#F1F2F8] font-mono font-semibold"
                      >
                        {s.netScore > 0 ? `+${s.netScore}` : s.netScore}
                      </text>
                      <text
                        x={x}
                        y="180"
                        textAnchor="middle"
                        fontSize="10"
                        className="fill-[#697386] dark:fill-[#A1A8BD] font-mono"
                      >
                        S{idx + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* 2. Knowledge Retention Distribution */}
        <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold">Retenção de conhecimento (Repetição Espaçada)</h2>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Distribuição dos {officialFlashcards.length} flashcard(s) oficial(is) por estágio de consolidação
            </p>
          </div>

          {officialFlashcards.length === 0 ? (
            <div className="h-48 rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center px-6 text-center text-xs text-[#697386] dark:text-[#A1A8BD]">
              Os flashcards de demonstração não entram na retenção oficial. Crie flashcards próprios ou processe seus PDFs na Biblioteca para acompanhar sua curva real de retenção.
            </div>
          ) : (
            <div className="space-y-3.5 pt-2">
              {srsBuckets.map((b) => {
                const pct = Math.round((b.count / totalOfficialCards) * 100);
                return (
                  <div key={b.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{b.label}</span>
                      <span className="font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                        {b.count} cartões ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: b.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Study Consistency Bar Chart */}
        <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold">Consistência de estudo oficial</h2>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Minutos oficiais registrados a partir de 18 dez 2026 (17 dez excluído sem penalidade)
            </p>
          </div>

          {dailyEntries.length === 0 ? (
            <div className="h-48 rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center px-6 text-center text-xs text-[#697386] dark:text-[#A1A8BD]">
              O registro de consistência oficial começa em 18 de dezembro de 2026. Hoje (17 dez) é seu dia de preparação sem penalidade.
            </div>
          ) : (
            <div className="h-48 flex items-end gap-3 pt-4">
              {dailyEntries.map((d) => {
                const heightPct = Math.max(
                  6,
                  Math.round((d.studyMinutes / maxDailyMinutes) * 100)
                );
                return (
                  <div
                    key={d.dateKey}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <span className="font-mono text-[10px] tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                      {d.studyMinutes}m
                    </span>
                    <div className="w-full max-w-[36px] flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-lg bg-[#9674C4] transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                      {d.dateKey.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Subject Mastery Breakdown */}
        <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold">Domínio oficial por disciplina (12 matérias)</h2>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Combinação de aulas oficiais concluídas e desempenho nos simulados oficiais
            </p>
          </div>

          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {sortedSubjects.map((s) => {
              const val = subjectMasteryMap[s.id] ?? 0;
              return (
                <div key={s.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate pr-2">
                      <span className="font-mono text-[#7B58AD] dark:text-[#C5AEED] mr-1">
                        {s.code}.
                      </span>
                      {s.name}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">{val}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
                    <div
                      className="h-full bg-[#9674C4]"
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

