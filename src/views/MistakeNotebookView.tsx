import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Play, RotateCcw } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { MistakeCategory } from '../types/study';

const MISTAKE_CATEGORIES: MistakeCategory[] = [
  'Desconhecimento',
  'Memorização',
  'Desatenção',
  'Interpretação',
  'Confusão conceitual',
  'Chute',
  'Excesso de confiança',
];

export const MistakeNotebookView: React.FC = () => {
  const {
    state,
    activeMistakesList,
    recoveredMistakesList,
    updateMistakeMetadata,
    setActiveSection,
  } = useStudy();

  const [tab, setTab] = useState<'ativos' | 'recuperados' | 'todos'>('ativos');
  const [categoryFilter, setCategoryFilter] = useState<string>('todas');

  const baseList =
    tab === 'ativos'
      ? activeMistakesList
      : tab === 'recuperados'
      ? recoveredMistakesList
      : [...activeMistakesList, ...recoveredMistakesList];

  const filtered =
    categoryFilter === 'todas'
      ? baseList
      : baseList.filter((m) => m.category === categoryFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Caderno de erros</h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Todo erro entra automaticamente na fila obrigatória e só recebe alta após 4 acertos consecutivos em tentativas separadas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection('simulados')}
          className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Treinar erros ativos nos Simulados</span>
        </button>
      </div>

      {/* Summary & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#ECEEF5] dark:bg-[#222536]">
          {(
            [
              { id: 'ativos', label: `Ativos na fila (${activeMistakesList.length})` },
              { id: 'recuperados', label: `Recuperados 4/4 (${recoveredMistakesList.length})` },
              { id: 'todos', label: `Todos (${activeMistakesList.length + recoveredMistakesList.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                  : 'text-[#697386] dark:text-[#A1A8BD]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filtrar por classificação do erro"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs font-medium"
        >
          <option value="todas">Todas as causas</option>
          {MISTAKE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Recovery Rule Note */}
      <div className="rounded-2xl bg-[#E9DFF8]/45 dark:bg-[#2D2340]/60 border border-[#DCCCF4] dark:border-[#49376B] px-5 py-3.5 text-xs text-[#252638] dark:text-[#E5E7F0]">
        Regra de recuperação: cada acerto consecutivo avança 1 barra (0/4 → 4/4). Se errar novamente, o contador volta a 0/4. Itens recuperados saem da fila diária obrigatória, mas permanecem disponíveis para simulados completos.
      </div>

      {/* Mistake List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-10 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[#3C9A6E] mx-auto" />
          <h2 className="text-base font-semibold">Nenhum registro nesta visualização</h2>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD]">
            {tab === 'ativos'
              ? 'Sua fila obrigatória de recuperação está limpa no momento.'
              : 'Conclua 4 acertos consecutivos em tentativas distintas para mover um erro para cá.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => {
            const question = state.questions.find((q) => q.id === entry.questionId);
            const subject = state.subjects.find((s) => s.id === entry.subjectId);
            if (!question) return null;

            return (
              <article
                key={entry.questionId}
                className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
                      <span className="font-medium text-[#252638] dark:text-[#F1F2F8]">
                        {subject?.name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{question.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {entry.recovered
                          ? 'Recuperado (disponível em simulados completos)'
                          : 'Ativo na fila diária'}
                      </span>
                      {(entry.isDemo || question.origin === 'demonstracao') && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7B58AD] dark:text-[#C5AEED] font-medium">
                            Demonstração (fora das estatísticas oficiais)
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm sm:text-[15px] leading-relaxed pt-1">
                      {question.statement}
                    </p>
                  </div>

                  {/* Visual 4-Step Recovery Progress Indicator */}
                  <div className="shrink-0 w-full sm:w-52 rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#697386] dark:text-[#A1A8BD]">Recuperação</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {entry.consecutiveCorrect}/4 acertos
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-2 rounded-full ${
                            step <= entry.consecutiveCorrect
                              ? entry.recovered
                                ? 'bg-[#3C9A6E]'
                                : 'bg-[#9674C4]'
                              : 'bg-[#E5E7F0] dark:bg-[#2C3044]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                      {entry.recovered
                        ? 'Alta confirmada (4/4)'
                        : `Faltam ${4 - entry.consecutiveCorrect} acerto(s) seguido(s)`}
                    </p>
                  </div>
                </div>

                {/* Explanation */}
                <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3.5 text-xs space-y-1">
                  <p className="font-semibold">Gabarito: {question.correctAnswer}</p>
                  <p className="text-[#4A5268] dark:text-[#C8CEE0] leading-relaxed">
                    {question.explanation}
                  </p>
                </div>

                {/* Classification Selector & Reflection Notes */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-1">
                  <div className="md:col-span-4">
                    <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1.5">
                      Causa-raiz do erro
                    </label>
                    <select
                      value={entry.category}
                      onChange={(e) =>
                        updateMistakeMetadata(entry.questionId, {
                          category: e.target.value as MistakeCategory,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs font-medium"
                    >
                      {MISTAKE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-8">
                    <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1.5">
                      Anotação estratégica (o que observar na próxima vez)
                    </label>
                    <input
                      type="text"
                      value={entry.notes}
                      onChange={(e) =>
                        updateMistakeMetadata(entry.questionId, { notes: e.target.value })
                      }
                      placeholder="Ex.: Atenção às palavras absolutas ou troca de competência entre órgãos..."
                      className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
                    />
                  </div>
                </div>

                {/* Attempt History Summary */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#697386] dark:text-[#A1A8BD] pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044]">
                  <span className="inline-flex items-center gap-1.5">
                    {entry.recovered ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#3C9A6E]" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-[#9674C4]" />
                    )}
                    Registrado em {entry.createdAt} · Última tentativa: {entry.lastAttemptAt}
                  </span>
                  <span className="font-mono tabular-nums inline-flex items-center gap-1">
                    <RotateCcw className="w-3 h-3" />
                    {entry.attempts.length} tentativa(s)
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
