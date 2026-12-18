import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatTimerSeconds } from '../utils/dateTime';

export const DiscursivaView: React.FC = () => {
  const {
    state,
    todayKey,
    saveEssayDraft,
    submitEssayRevision,
    recordAiUsage,
    setActiveSection,
  } = useStudy();

  const [selectedPromptId, setSelectedPromptId] = useState(
    state.writingPrompts[0]?.id ?? ''
  );

  const prompt =
    state.writingPrompts.find((p) => p.id === selectedPromptId) ??
    state.writingPrompts[0];
  const savedDraft = state.essays[prompt.id];

  const [text, setText] = useState(savedDraft?.currentText ?? '');
  const [elapsedSec, setElapsedSec] = useState(savedDraft?.elapsedSec ?? 0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [selfScores, setSelfScores] = useState<Record<string, number>>(
    savedDraft?.selfScores ?? {}
  );
  const [autosaveStatus, setAutosaveStatus] = useState<string>('Salvo localmente');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<{ text: string; disclaimer: string } | null>(
    null
  );
  const [aiError, setAiError] = useState<string | null>(null);

  // Reload draft when switching prompts
  useEffect(() => {
    const draft = state.essays[prompt.id];
    setText(draft?.currentText ?? '');
    setElapsedSec(draft?.elapsedSec ?? 0);
    setSelfScores(draft?.selfScores ?? {});
    setTimerRunning(false);
    setAiFeedback(null);
    setAiError(null);
  }, [prompt.id, state.essays]);

  // Essay timer
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Debounced autosave
  useEffect(() => {
    setAutosaveStatus('Salvando...');
    const timeout = window.setTimeout(() => {
      saveEssayDraft(prompt.id, text, elapsedSec, selfScores);
      setAutosaveStatus(
        `Salvo automaticamente às ${new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        })}`
      );
    }, 800);
    return () => window.clearTimeout(timeout);
  }, [text, selfScores, prompt.id]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;
  const maxTotalScore = prompt.criteria.reduce((acc, c) => acc + c.maxScore, 0);
  const currentTotalScore = prompt.criteria.reduce(
    (acc, c) => acc + (selfScores[c.id] ?? 0),
    0
  );

  const requestsToday =
    state.settings.aiLastUsageDate === todayKey
      ? state.settings.aiRequestsUsedToday
      : 0;

  const handleRequestAiReview = async () => {
    setAiError(null);
    if (wordCount < 30) {
      setAiError('Escreva pelo menos 30 palavras antes de solicitar feedback.');
      return;
    }
    if (!state.settings.aiEnabled) {
      setAiError(
        'A correção assistida por Gemini está desativada no modo offline-first. Habilite-a em Configurações quando quiser usar.'
      );
      return;
    }
    if (requestsToday >= state.settings.aiDailyRequestLimit) {
      setAiError('Limite diário de consultas de IA atingido.');
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/discursiva', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptTitle: prompt.title,
          command: prompt.command,
          essayText: text,
          criteria: prompt.criteria,
          aiEnabledByUser: state.settings.aiEnabled,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json().catch(() => ({}))
        : {};
      if (!res.ok || !data.feedback) {
        setAiError(
          data.error ||
            'A correção opcional por IA não está ativa nesta publicação gratuita (sem cobrança de API). Você pode usar normalmente a autoavaliação por critérios, cronômetro e salvamento da redação no Google Drive.'
        );
        return;
      }
      recordAiUsage();
      setAiFeedback({
        text: data.feedback as string,
        disclaimer:
          (data.disclaimer as string) ||
          'Avaliação assistida por IA com critérios provisórios — não substitui espelho oficial da banca Cebraspe.',
      });
    } catch {
      setAiError(
        'A correção opcional por IA está indisponível nesta publicação gratuita ou no modo offline. Continue usando a autoavaliação por critérios normalmente.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitRevision = () => {
    if (wordCount === 0) return;
    setTimerRunning(false);
    submitEssayRevision(
      prompt.id,
      text,
      elapsedSec,
      selfScores,
      aiFeedback ?? undefined
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Oficina Discursiva</h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Prática diária de redação jornalística e técnica · Autosave contínuo · +50 XP por exercício concluído.
          </p>
        </div>

        {/* Prompt Selector */}
        <div className="flex flex-wrap gap-2">
          {state.writingPrompts.map((wp, idx) => (
            <button
              key={wp.id}
              type="button"
              onClick={() => setSelectedPromptId(wp.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                wp.id === prompt.id
                  ? 'bg-[#9674C4] text-white border-[#9674C4]'
                  : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
              }`}
            >
              Proposta 0{idx + 1} (Demo)
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Writing Studio (8 cols) + Rubric & History (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 space-y-5">
          {/* Prompt Card */}
          <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-3">
            <div className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Proposta de Demonstração · Tempo sugerido: {prompt.suggestedMinutes} min · Faixa sugerida:{' '}
              {prompt.minWords}–{prompt.maxWords} palavras
            </div>
            <h2 className="text-lg font-semibold">{prompt.title}</h2>
            <p className="text-sm text-[#4A5268] dark:text-[#C8CEE0] leading-relaxed">
              {prompt.context}
            </p>
            <div className="rounded-xl bg-[#E9DFF8]/45 dark:bg-[#2D2340]/60 border border-[#DCCCF4] dark:border-[#49376B] p-4 text-sm leading-relaxed">
              <strong className="block text-xs text-[#7B58AD] dark:text-[#C5AEED] mb-1">
                Comando da proposta
              </strong>
              {prompt.command}
            </div>
          </div>

          {/* Writing Editor Card */}
          <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] overflow-hidden">
            {/* Editor Toolbar */}
            <div className="px-5 py-3.5 border-b border-[#E5E7F0] dark:border-[#2C3044] flex flex-wrap items-center justify-between gap-3 bg-[#F8F9FC] dark:bg-[#161824]">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums">
                  <Clock className="w-4 h-4 text-[#9674C4]" />
                  <span>{formatTimerSeconds(elapsedSec)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium inline-flex items-center gap-1"
                >
                  {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{timerRunning ? 'Pausar' : 'Cronometrar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSec(0);
                  }}
                  aria-label="Zerar cronômetro"
                  className="p-1.5 rounded-lg text-[#697386] hover:bg-white dark:hover:bg-[#1A1C28]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums">
                <span>
                  <strong className="text-[#252638] dark:text-[#F1F2F8]">{wordCount}</strong> palavras
                </span>
                <span>·</span>
                <span>{charCount} caracteres</span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline font-sans">{autosaveStatus}</span>
              </div>
            </div>

            {/* Textarea */}
            <textarea
              rows={14}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Comece sua resposta aqui. Estruture parágrafos objetivos atendendo a cada item do comando..."
              className="w-full p-6 bg-transparent font-reading text-base leading-[1.8] focus:outline-none resize-y"
            />

            {/* Bottom Actions */}
            <div className="px-5 py-4 border-t border-[#E5E7F0] dark:border-[#2C3044] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleRequestAiReview}
                className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs font-medium inline-flex items-center gap-1.5"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#9674C4]" />
                )}
                <span>
                  {state.settings.aiEnabled
                    ? 'Solicitar feedback individualizado (Gemini)'
                    : 'Correção assistida por IA (desativada)'}
                </span>
              </button>

              <button
                type="button"
                disabled={wordCount === 0}
                onClick={handleSubmitRevision}
                className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 disabled:opacity-40"
              >
                <Save className="w-4 h-4" />
                <span>Concluir e registrar revisão (+50 XP)</span>
              </button>
            </div>
          </div>

          {/* AI Error / Offline Notice */}
          {aiError && (
            <div className="rounded-xl bg-[#F5E8BB]/65 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A6D1B] dark:text-[#F5E8BB]" />
                <span>{aiError}</span>
              </div>
              {!state.settings.aiEnabled && (
                <button
                  type="button"
                  onClick={() => setActiveSection('configuracoes')}
                  className="inline-flex items-center gap-1 font-semibold text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Ir para Configurações</span>
                </button>
              )}
            </div>
          )}

          {/* AI Feedback Display */}
          {aiFeedback && (
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#9674C4]/50 p-6 space-y-3">
              <h3 className="text-sm font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                Análise individualizada (Gemini)
              </h3>
              <p className="text-sm leading-relaxed whitespace-pre-line">
                {aiFeedback.text}
              </p>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD] pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044]">
                {aiFeedback.disclaimer}
              </p>
            </div>
          )}
        </section>

        {/* Right: Evaluation Criteria & Revision History (4 cols) */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Criteria Rubric */}
          <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Critérios de avaliação</h3>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#7B58AD] dark:text-[#C5AEED]">
                {currentTotalScore}/{maxTotalScore}
              </span>
            </div>

            <div className="rounded-xl bg-[#F5E8BB]/55 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] p-3 text-[11px] leading-relaxed">
              <strong>Distinção transparente:</strong> os critérios abaixo são{' '}
              <em>Critérios Provisórios de Prática</em>. Critérios oficiais só recebem o selo de verificados após auditoria do edital publicado.
            </div>

            <div className="space-y-4">
              {prompt.criteria.map((c) => {
                const val = selfScores[c.id] ?? 0;
                return (
                  <div key={c.id} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <span className="font-medium">{c.label}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {val}/{c.maxScore}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                      {c.isOfficialVerified
                        ? 'Critério oficial verificado'
                        : 'Critério provisório de prática'}{' '}
                      · {c.description}
                    </p>
                    <input
                      type="range"
                      min={0}
                      max={c.maxScore}
                      step={0.5}
                      value={val}
                      onChange={(e) =>
                        setSelfScores((prev) => ({
                          ...prev,
                          [c.id]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#9674C4]"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Revision History */}
          <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <History className="w-4 h-4 text-[#9674C4]" />
              <span>Histórico de revisões ({savedDraft?.revisions.length ?? 0})</span>
            </div>

            {!savedDraft || savedDraft.revisions.length === 0 ? (
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Nenhuma versão finalizada ainda. Ao concluir seu texto, cada versão ficará registrada aqui para comparar evolução.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {savedDraft.revisions.map((rev, i) => {
                  const total = Object.values(rev.selfScores).reduce((a, b) => a + b, 0);
                  return (
                    <div
                      key={rev.id}
                      className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-medium">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#3C9A6E]" />
                          Versão #{savedDraft.revisions.length - i}
                        </span>
                        <span className="font-mono tabular-nums">
                          Nota auto: {total}/{maxTotalScore}
                        </span>
                      </div>
                      <p className="text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums">
                        {rev.wordCount} palavras · {formatTimerSeconds(rev.durationSec)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setText(rev.text)}
                        className="text-[#7B58AD] dark:text-[#C5AEED] hover:underline font-medium"
                      >
                        Carregar texto no editor
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
