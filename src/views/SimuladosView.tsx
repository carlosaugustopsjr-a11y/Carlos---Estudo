import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { CebraspeAnswer, ExamAnswerRecord, ExamSession, Question } from '../types/study';
import { isFullMockWeekday } from '../utils/dateTime';
import { playFeedbackSound } from '../utils/sound';

type ExamPhase = 'setup' | 'running' | 'summary';

export const SimuladosView: React.FC = () => {
  const {
    state,
    todayKey,
    activeMistakesList,
    submitExamSession,
    setActiveSection,
  } = useStudy();

  const isWeekendMockDay = isFullMockWeekday(todayKey);

  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [mode, setMode] = useState<'diario' | 'completo' | 'recuperacao'>('diario');
  const [subjectFilter, setSubjectFilter] = useState<string>('todas');
  const [timerEnabled, setTimerEnabled] = useState<boolean>(true);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number>(
    state.settings.questionTimerSec
  );

  // Active exam runtime state
  const [queue, setQueue] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState<Record<string, ExamAnswerRecord>>({});
  const [immediateRevealed, setImmediateRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(secondsPerQuestion);
  const [lastSession, setLastSession] = useState<ExamSession | null>(null);
  const questionStartMs = useRef<number>(Date.now());

  const activeMistakeIds = useMemo(
    () => new Set(activeMistakesList.map((m) => m.questionId)),
    [activeMistakesList]
  );

  // Per-question countdown timer
  useEffect(() => {
    if (phase !== 'running' || !timerEnabled || immediateRevealed) return;
    if (timeLeft <= 0) return;

    const id = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerEnabled, immediateRevealed, timeLeft]);

  const startSession = (chosenMode: 'diario' | 'completo' | 'recuperacao') => {
    let pool = [...state.questions];
    if (subjectFilter !== 'todas' && chosenMode !== 'recuperacao') {
      pool = pool.filter((q) => q.subjectId === subjectFilter);
    }

    if (chosenMode === 'recuperacao') {
      pool = state.questions.filter((q) => activeMistakeIds.has(q.id));
    } else if (chosenMode === 'diario') {
      // Automatically prioritize active mistakes in daily simulation
      const priorityMistakes = pool.filter((q) => activeMistakeIds.has(q.id));
      const others = pool.filter((q) => !activeMistakeIds.has(q.id));
      pool = [...priorityMistakes, ...others];
    } else {
      // Full mock includes both active & recovered mistakes + general questions
      pool = [...pool];
    }

    if (pool.length === 0) return;

    setMode(chosenMode);
    setQueue(pool);
    setCurrentIndex(0);
    setAnswersMap({});
    setImmediateRevealed(false);
    setTimeLeft(secondsPerQuestion);
    questionStartMs.current = Date.now();
    setPhase('running');
  };

  const currentQuestion = queue[currentIndex];

  const handleSelectAnswer = (answer: CebraspeAnswer) => {
    if (!currentQuestion) return;
    if (mode !== 'completo' && immediateRevealed) return;

    const elapsedSec = Math.max(
      1,
      Math.round((Date.now() - questionStartMs.current) / 1000)
    );
    const isCorrect =
      answer === 'EM_BRANCO' ? null : answer === currentQuestion.correctAnswer;
    const scoreDelta =
      answer === 'EM_BRANCO' ? 0 : isCorrect ? 1 : -1;

    const record: ExamAnswerRecord = {
      questionId: currentQuestion.id,
      subjectId: currentQuestion.subjectId,
      answer,
      isCorrect,
      scoreDelta,
      responseTimeSec: elapsedSec,
    };

    setAnswersMap((prev) => ({ ...prev, [currentQuestion.id]: record }));

    if (mode !== 'completo') {
      setImmediateRevealed(true);
      if (isCorrect === true) {
        playFeedbackSound('correct', state.settings.soundEffects);
      } else if (isCorrect === false) {
        playFeedbackSound('wrong', state.settings.soundEffects);
      }
    }
  };

  const handleNextOrFinish = () => {
    if (currentIndex + 1 < queue.length) {
      setCurrentIndex((i) => i + 1);
      setImmediateRevealed(false);
      setTimeLeft(secondsPerQuestion);
      questionStartMs.current = Date.now();
    } else {
      finalizeExam();
    }
  };

  const finalizeExam = () => {
    const orderedRecords: ExamAnswerRecord[] = queue.map((q) => {
      if (answersMap[q.id]) return answersMap[q.id];
      return {
        questionId: q.id,
        subjectId: q.subjectId,
        answer: 'EM_BRANCO',
        isCorrect: null,
        scoreDelta: 0,
        responseTimeSec: 0,
      };
    });

    const session = submitExamSession({
      mode,
      answers: orderedRecords,
      subjectFilter: subjectFilter === 'todas' ? undefined : subjectFilter,
      isPartialDemo: queue.some((q) => q.origin === 'demonstracao'),
    });
    setLastSession(session);
    setPhase('summary');
  };

  // Summary breakdown by subject
  const subjectBreakdown = useMemo(() => {
    if (!lastSession) return [];
    const grouped: Record<
      string,
      { subjectName: string; correct: number; wrong: number; blank: number; net: number }
    > = {};
    for (const ans of lastSession.answers) {
      const subj = state.subjects.find((s) => s.id === ans.subjectId);
      const key = ans.subjectId;
      if (!grouped[key]) {
        grouped[key] = {
          subjectName: subj?.name ?? key,
          correct: 0,
          wrong: 0,
          blank: 0,
          net: 0,
        };
      }
      if (ans.answer === 'EM_BRANCO') grouped[key].blank += 1;
      else if (ans.isCorrect) grouped[key].correct += 1;
      else grouped[key].wrong += 1;
      grouped[key].net += ans.scoreDelta;
    }
    return Object.values(grouped);
  }, [lastSession, state.subjects]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Simulados Cebraspe</h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Formato Certo / Errado / Em Branco · Pontuação líquida (+1 / −1 / 0) · Timer configurável por item.
          </p>
        </div>
        {phase !== 'setup' && (
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="px-3.5 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs font-medium hover:border-[#9674C4]"
          >
            Voltar à configuração
          </button>
        )}
      </div>

      {/* Transparent Partial Demonstration Notice */}
      <div className="rounded-2xl bg-[#DCEBFA]/55 dark:bg-[#1D2B3D]/70 border border-[#C2DCF6] dark:border-[#2B405A] px-5 py-3.5 flex items-start gap-3 text-xs">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#3B6A9C] dark:text-[#98C2EC]" />
        <p className="leading-relaxed text-[#252638] dark:text-[#E2E8F5]">
          <strong>Sessão de Prática Parcial (Demonstração):</strong> o banco atual contém {state.questions.length} itens demonstrativos rotulados para validar a pontuação Cebraspe, o cronômetro e o Caderno de Erros. Questões oficiais só serão marcadas como auditadas após importação na Biblioteca.
        </p>
      </div>

      {/* SETUP PHASE */}
      {phase === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Mode Cards (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Daily Practice */}
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
                <span>Feedback imediato + Comentário · +50 XP ao concluir</span>
                <span className="font-mono tabular-nums">
                  {activeMistakesList.length} erro(s) ativo(s) incluído(s)
                </span>
              </div>
              <h2 className="text-lg font-semibold">Prática Diária Inteligente</h2>
              <p className="text-sm text-[#697386] dark:text-[#A1A8BD]">
                Exibe gabarito e justificativa logo após cada item. Inclui automaticamente seus erros ativos do Caderno de Erros para acelerar a recuperação 4/4.
              </p>
              <button
                type="button"
                onClick={() => startSession('diario')}
                className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Iniciar Prática Diária</span>
              </button>
            </div>

            {/* Weekend Full Mock */}
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
                <span>Resultado revelado apenas na entrega final · Sex / Sáb / Dom</span>
                <span>{isWeekendMockDay ? 'Dia recomendado de simulado' : 'Disponível para treino livre'}</span>
              </div>
              <h2 className="text-lg font-semibold">Simulado Completo (Modo Prova)</h2>
              <p className="text-sm text-[#697386] dark:text-[#A1A8BD]">
                Simula condições reais do Cebraspe: sem feedback intermediário, com revisão livre de itens antes da entrega e inclusão de erros já recuperados para teste de retenção.
              </p>
              <button
                type="button"
                onClick={() => startSession('completo')}
                className="px-5 py-2.5 rounded-xl bg-[#252638] dark:bg-[#E9DFF8] text-white dark:text-[#252638] hover:opacity-90 text-sm font-medium inline-flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Iniciar Simulado Modo Prova</span>
              </button>
            </div>

            {/* Mistake Recovery Sprint */}
            <div className="rounded-2xl bg-[#F8DFE7]/45 dark:bg-[#36202A]/60 border border-[#EABCCB] dark:border-[#5D3345] p-6 space-y-3">
              <div className="text-xs text-[#697386] dark:text-[#E5B8C9]">
                Fila obrigatória de recuperação · 4 acertos consecutivos para alta
              </div>
              <h2 className="text-base font-semibold">
                Bateria Exclusiva do Caderno de Erros ({activeMistakesList.length} ativos)
              </h2>
              <p className="text-sm text-[#4A5268] dark:text-[#D5C3CB]">
                Treine apenas os itens errados anteriormente para avançar o contador de recuperação (0/4 → 4/4).
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={activeMistakesList.length === 0}
                  onClick={() => startSession('recuperacao')}
                  className="px-4 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium disabled:opacity-40"
                >
                  Treinar erros ativos
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('erros')}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#EABCCB] dark:border-[#5D3345] text-xs font-medium"
                >
                  Abrir Caderno de erros
                </button>
              </div>
            </div>
          </div>

          {/* Right: Filters, Timer & Recent Sessions (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
              <h3 className="text-sm font-semibold">Parâmetros da bateria</h3>

              <div>
                <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1.5">
                  Filtrar por disciplina
                </label>
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-sm"
                >
                  <option value="todas">Todas as disciplinas ({state.questions.length} itens)</option>
                  {state.subjects.map((s) => {
                    const count = state.questions.filter((q) => q.subjectId === s.id).length;
                    if (count === 0) return null;
                    return (
                      <option key={s.id} value={s.id}>
                        {s.code}. {s.name} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <label className="text-xs font-medium flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={timerEnabled}
                    onChange={(e) => setTimerEnabled(e.target.checked)}
                    className="accent-[#9674C4] w-4 h-4"
                  />
                  <span>Cronômetro por questão</span>
                </label>
                <div className="flex items-center gap-1.5 text-xs">
                  <input
                    type="number"
                    min={20}
                    max={300}
                    value={secondsPerQuestion}
                    disabled={!timerEnabled}
                    onChange={(e) =>
                      setSecondsPerQuestion(Math.max(20, Number(e.target.value) || 90))
                    }
                    className="w-16 px-2 py-1 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] font-mono tabular-nums text-right"
                  />
                  <span className="text-[#697386] dark:text-[#A1A8BD]">seg</span>
                </div>
              </div>
            </section>

            {/* Recent Sessions History */}
            <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-3">
              <h3 className="text-sm font-semibold">Histórico recente</h3>
              {state.examSessions.length === 0 ? (
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  Nenhum simulado registrado ainda. Conclua sua primeira bateria para acompanhar a evolução do saldo líquido.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
                  {state.examSessions.slice(0, 5).map((sess) => (
                    <div
                      key={sess.id}
                      className="py-2.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-medium capitalize">
                          {sess.mode === 'completo'
                            ? 'Simulado completo'
                            : sess.mode === 'recuperacao'
                            ? 'Recuperação de erros'
                            : 'Prática diária'}
                        </p>
                        <p className="text-[#697386] dark:text-[#A1A8BD] tabular-nums">
                          {sess.dateKey} · {sess.correctCount}C / {sess.wrongCount}E / {sess.blankCount}B
                        </p>
                      </div>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          sess.netScore > 0
                            ? 'text-[#2E855E] dark:text-[#7AD3A8]'
                            : sess.netScore < 0
                            ? 'text-[#B54768] dark:text-[#F09EB6]'
                            : 'text-[#697386]'
                        }`}
                      >
                        {sess.netScore > 0 ? `+${sess.netScore}` : sess.netScore} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* RUNNING EXAM PHASE */}
      {phase === 'running' && currentQuestion && (
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Progress & Timer Bar */}
          <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#697386] dark:text-[#A1A8BD] space-y-0.5">
              <div className="font-semibold text-[#252638] dark:text-[#F1F2F8] tabular-nums">
                Item {currentIndex + 1} de {queue.length} ·{' '}
                {state.subjects.find((s) => s.id === currentQuestion.subjectId)?.name}
              </div>
              <div>
                {activeMistakeIds.has(currentQuestion.id)
                  ? 'Item do Caderno de Erros (recuperação em andamento) · '
                  : ''}
                {currentQuestion.topic}
              </div>
            </div>

            {timerEnabled && (
              <div
                className={`flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums px-3 py-1.5 rounded-xl border ${
                  timeLeft <= 15
                    ? 'bg-[#F8DFE7] dark:bg-[#36202A] border-[#EABCCB] dark:border-[#5D3345] text-[#9E3254] dark:text-[#F5B0C6]'
                    : 'bg-[#F3F4F9] dark:bg-[#222536] border-[#E5E7F0] dark:border-[#2C3044]'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{timeLeft}s</span>
              </div>
            )}
          </div>

          {/* Question Card */}
          <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
            <p className="font-reading text-lg leading-[1.7] text-[#252638] dark:text-[#F1F2F8]">
              {currentQuestion.statement}
            </p>

            {/* 3 Cebraspe Response Options */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'CERTO', label: 'CERTO', sub: '+1 se acertar · −1 se errar' },
                  { id: 'ERRADO', label: 'ERRADO', sub: '+1 se acertar · −1 se errar' },
                  { id: 'EM_BRANCO', label: 'EM BRANCO', sub: '0 ponto (sem penalidade)' },
                ] as const
              ).map((opt) => {
                const selected = answersMap[currentQuestion.id]?.answer === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectAnswer(opt.id)}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-[#9674C4] text-white border-[#9674C4]'
                        : 'bg-[#F8F9FC] dark:bg-[#12131C] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{opt.label}</span>
                    <span
                      className={`block text-[11px] mt-0.5 ${
                        selected ? 'text-white/85' : 'text-[#697386] dark:text-[#A1A8BD]'
                      }`}
                    >
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Immediate Feedback (Daily & Recovery Modes ONLY) */}
            {mode !== 'completo' && immediateRevealed && answersMap[currentQuestion.id] && (
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  answersMap[currentQuestion.id].isCorrect === true
                    ? 'bg-[#D9F2E5]/65 dark:bg-[#183029] border-[#B2E1CA] dark:border-[#2A5344]'
                    : answersMap[currentQuestion.id].isCorrect === false
                    ? 'bg-[#F8DFE7]/65 dark:bg-[#36202A] border-[#EABCCB] dark:border-[#5D3345]'
                    : 'bg-[#F3F4F9] dark:bg-[#222536] border-[#E5E7F0] dark:border-[#2C3044]'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {answersMap[currentQuestion.id].isCorrect === true ? (
                    <CheckCircle2 className="w-4 h-4 text-[#2E855E] dark:text-[#7AD3A8]" />
                  ) : answersMap[currentQuestion.id].isCorrect === false ? (
                    <XCircle className="w-4 h-4 text-[#B54768] dark:text-[#F09EB6]" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-[#697386]" />
                  )}
                  <span>
                    Gabarito oficial (demo): {currentQuestion.correctAnswer} ·{' '}
                    {answersMap[currentQuestion.id].isCorrect === true
                      ? 'Resposta correta (+1)'
                      : answersMap[currentQuestion.id].isCorrect === false
                      ? 'Resposta incorreta (−1 · enviado ao Caderno de Erros)'
                      : 'Deixado em branco (0)'}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{currentQuestion.explanation}</p>
                {currentQuestion.legalBasis && (
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                    {currentQuestion.legalBasis}
                  </p>
                )}
              </div>
            )}

            {/* Navigation Footer */}
            <div className="pt-3 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-3">
              {mode === 'completo' ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => {
                      setCurrentIndex((i) => Math.max(0, i - 1));
                      setTimeLeft(secondsPerQuestion);
                      questionStartMs.current = Date.now();
                    }}
                    className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={finalizeExam}
                    className="px-4 py-2 rounded-xl border border-[#9674C4] text-[#7B58AD] dark:text-[#C5AEED] text-xs font-medium"
                  >
                    Entregar simulado agora
                  </button>
                </div>
              ) : (
                <span className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  {immediateRevealed
                    ? 'Revise o comentário antes de avançar'
                    : 'Escolha uma opção para corrigir'}
                </span>
              )}

              <button
                type="button"
                disabled={mode !== 'completo' && !immediateRevealed}
                onClick={handleNextOrFinish}
                className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium disabled:opacity-40"
              >
                {currentIndex + 1 < queue.length ? 'Próximo item' : 'Finalizar e ver resultado'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUMMARY PHASE */}
      {phase === 'summary' && lastSession && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  Resultado da sessão · {lastSession.isPartialDemo ? 'Prática Parcial (Demonstração)' : 'Banco Auditado'}
                </p>
                <h2 className="text-2xl font-semibold mt-1">
                  Pontuação líquida:{' '}
                  <span className="font-mono tabular-nums text-[#7B58AD] dark:text-[#C5AEED]">
                    {lastSession.netScore > 0 ? `+${lastSession.netScore}` : lastSession.netScore}
                  </span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Nova bateria</span>
              </button>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                {
                  label: 'Taxa de acerto',
                  value: `${
                    lastSession.correctCount + lastSession.wrongCount > 0
                      ? Math.round(
                          (lastSession.correctCount /
                            (lastSession.correctCount + lastSession.wrongCount)) *
                            100
                        )
                      : 0
                  }%`,
                },
                { label: 'Certas (+1)', value: String(lastSession.correctCount) },
                { label: 'Erradas (−1)', value: String(lastSession.wrongCount) },
                { label: 'Em branco (0)', value: String(lastSession.blankCount) },
                { label: 'Tempo médio', value: `${lastSession.avgTimeSec}s` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4"
                >
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">{stat.label}</p>
                  <p className="text-xl font-semibold font-mono tabular-nums mt-1">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Performance by Subject */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Desempenho por disciplina</h3>
              <div className="overflow-x-auto rounded-xl border border-[#E5E7F0] dark:border-[#2C3044]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F3F4F9] dark:bg-[#222536] text-[#697386] dark:text-[#A1A8BD]">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Disciplina</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Certas</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Erradas</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Branco</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Líquida</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044] font-mono tabular-nums">
                    {subjectBreakdown.map((row) => (
                      <tr key={row.subjectName}>
                        <td className="px-4 py-3 font-sans font-medium">{row.subjectName}</td>
                        <td className="px-4 py-3 text-right">{row.correct}</td>
                        <td className="px-4 py-3 text-right">{row.wrong}</td>
                        <td className="px-4 py-3 text-right">{row.blank}</td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {row.net > 0 ? `+${row.net}` : row.net}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detailed Question Review */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Gabarito comentado desta sessão</h3>
              {lastSession.answers.map((ans, idx) => {
                const q = state.questions.find((item) => item.id === ans.questionId);
                if (!q) return null;
                return (
                  <div
                    key={ans.questionId}
                    className="rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2 text-xs sm:text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
                      <span>
                        Item {idx + 1} · Sua resposta: <strong>{ans.answer.replace('_', ' ')}</strong> · Gabarito:{' '}
                        <strong>{q.correctAnswer}</strong>
                      </span>
                      <span className="font-mono tabular-nums">
                        {ans.scoreDelta > 0 ? '+1' : ans.scoreDelta} · {ans.responseTimeSec}s
                      </span>
                    </div>
                    <p>{q.statement}</p>
                    <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
