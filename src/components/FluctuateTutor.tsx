import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Layers,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';

type FluctuateAction =
  | 'pergunta'
  | 'simples'
  | 'exemplo'
  | 'cebraspe'
  | 'pegadinha'
  | 'novamente'
  | 'questao';

const ACTIONS: Array<{ id: Exclude<FluctuateAction, 'pergunta'>; label: string }> = [
  { id: 'simples', label: 'Explique simples' },
  { id: 'exemplo', label: 'Dê um exemplo' },
  { id: 'cebraspe', label: 'Como o Cebraspe cobra?' },
  { id: 'pegadinha', label: 'Qual a pegadinha?' },
  { id: 'novamente', label: 'Outro ângulo' },
  { id: 'questao', label: 'Crie 1 questão' },
];

export const FluctuateTutor: React.FC = () => {
  const {
    state,
    addFlashcard,
    recordAiUsage,
    pushToast,
    fluctuatePromptRequest,
    clearFluctuatePromptRequest,
  } = useStudy();

  const [open, setOpen] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [loadingAction, setLoadingAction] = useState<FluctuateAction | null>(null);
  const [aiResponse, setAiResponse] = useState<{
    actionLabel: string;
    answer: string;
    disclaimer: string;
    cached?: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const clientCache = useRef<Map<string, { answer: string; disclaimer: string }>>(new Map());
  const abortRef = useRef<AbortController | null>(null);

  // React to explicit PDF viewer / external selection requests ("Perguntar ao Fluctuate")
  useEffect(() => {
    if (!fluctuatePromptRequest) return;
    setSelectedText(fluctuatePromptRequest.text);
    setManualInput(fluctuatePromptRequest.text);
    setAiResponse(null);
    setErrorMsg(null);
    setOpen(true);
    clearFluctuatePromptRequest();
  }, [fluctuatePromptRequest, clearFluctuatePromptRequest]);

  // Listen to text selection across the app so Carlos can ask about any excerpt
  useEffect(() => {
    const handleSelection = () => {
      const sel = window.getSelection()?.toString().trim() ?? '';
      if (sel.length >= 2 && sel.length <= 1200) {
        setSelectedText(sel);
      }
    };
    document.addEventListener('mouseup', handleSelection);
    return () => document.removeEventListener('mouseup', handleSelection);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const activeExcerpt = (manualInput.trim() || selectedText.trim()).slice(0, 1200);
  const activeLesson = state.lessons.find((l) => l.id === state.activeLessonId);

  const matchingGlossary = activeExcerpt
    ? activeLesson?.glossary.find(
        (g) =>
          activeExcerpt.toLowerCase().includes(g.term.toLowerCase()) ||
          g.term.toLowerCase().includes(activeExcerpt.toLowerCase())
      )
    : undefined;

  const handleAction = async (action: FluctuateAction, actionLabel: string) => {
    setErrorMsg(null);

    if (!activeExcerpt || activeExcerpt.length < 2) {
      setErrorMsg('Digite sua dúvida acima ou selecione um trecho na aula.');
      return;
    }

    const cacheKey = `${action}::${activeExcerpt.toLowerCase()}`;
    const hit = clientCache.current.get(cacheKey);
    if (hit) {
      setAiResponse({ actionLabel, ...hit, cached: true });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 28_000);

    setLoadingAction(action);
    try {
      const res = await fetch('/api/ai/fluctuate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          excerpt: activeExcerpt,
          action,
          lessonTitle: activeLesson?.title ?? 'Câmara dos Deputados',
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json().catch(() => ({}))
        : {};
      if (!res.ok || !data.answer) {
        setErrorMsg(
          (data as { error?: string }).error ||
            'Não consegui falar com o Prof. Caio agora. Clique para tentar novamente.'
        );
        return;
      }
      const result = {
        answer: data.answer as string,
        disclaimer:
          (data.disclaimer as string) ||
          'Prof. Caio Mendes (IA didática) · Confirme sempre redações literais no PDF oficial.',
      };
      clientCache.current.set(cacheKey, result);
      recordAiUsage();
      setAiResponse({ actionLabel, ...result, cached: Boolean(data.cached) });
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setErrorMsg(
        isAbort
          ? 'A resposta demorou demais. Clique em perguntar de novo — normalmente responde em 2 segundos.'
          : 'Sem conexão com a IA no momento. Verifique sua internet e tente novamente.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setLoadingAction(null);
    }
  };

  const handleCreateFlashcardFromExcerpt = () => {
    if (!activeExcerpt) return;
    addFlashcard({
      subjectId: activeLesson?.subjectId ?? 'regimento-interno',
      lessonId: activeLesson?.id,
      type: 'aberta',
      front: `Explique o conceito: "${activeExcerpt.slice(0, 180)}"`,
      back:
        aiResponse?.answer ||
        matchingGlossary?.definition ||
        'Revise este conceito no capítulo de origem e complete sua síntese pessoal.',
      tags: ['Prof. Caio', 'Fluctuate'],
    });
    pushToast({
      title: 'Flashcard criado com a explicação',
      tone: 'lavender',
    });
  };

  if (state.pomodoro.distractionFree && !open) {
    return null;
  }

  return (
    <>
      {/* Floating Fluctuate Trigger Button — cleanly positioned above iPhone safe-area bottom nav */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Abrir tutor Prof. Caio Mendes (Fluctuate)"
        className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-6 right-3 sm:right-4 lg:right-6 z-40 h-11 sm:h-12 px-3.5 sm:px-4 rounded-2xl bg-[#9674C4] hover:bg-[#815EB2] text-white shadow-lg flex items-center gap-2 text-xs sm:text-sm font-semibold transition-transform duration-150 active:scale-95"
      >
        <MessageSquareText className="w-4 h-4 shrink-0" />
        <span className="whitespace-nowrap">Fluctuate</span>
      </button>

      {/* Fluctuate Contextual Drawer / Mobile Sheet */}
      {open && (
        <div
          role="dialog"
          aria-label="Fluctuate · Prof. Caio Mendes"
          className="fixed inset-x-3 bottom-[calc(7.6rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:right-4 lg:right-6 lg:bottom-20 z-50 sm:w-[420px] max-h-[76dvh] flex flex-col rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#D8DDE9] dark:border-[#2C3044] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-2 bg-[#F8F9FC] dark:bg-[#151722]">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold flex items-center gap-1.5 text-[#252638] dark:text-[#F1F2F8]">
                <Sparkles className="w-4 h-4 text-[#9674C4] shrink-0" />
                <span className="truncate">Fluctuate · Prof. Caio Mendes</span>
              </h3>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-0.5 truncate">
                Tire dúvidas direto ao ponto, sem sair da aula
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar Fluctuate"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:bg-[#ECEEF5] dark:hover:bg-[#222536] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 overscroll-contain">
            {/* Direct Question / Selected Excerpt Input with Instant Send */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAction('pergunta', 'Resposta do Prof. Caio Mendes');
              }}
              className="space-y-2"
            >
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD]">
                Pergunte qualquer coisa ou cole um trecho da aula
              </label>
              <textarea
                rows={3}
                value={manualInput || selectedText}
                onChange={(e) => {
                  setManualInput(e.target.value);
                  setSelectedText('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleAction('pergunta', 'Resposta do Prof. Caio Mendes');
                  }
                }}
                placeholder="Ex.: Qual a diferença entre comissão permanente e temporária?"
                className="w-full rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] px-3 py-2.5 text-[16px] sm:text-sm resize-none focus:outline-none focus:border-[#9674C4]"
              />
              <button
                type="submit"
                disabled={loadingAction !== null || !activeExcerpt}
                className="w-full h-11 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {loadingAction === 'pergunta' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Prof. Caio está respondendo…</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Perguntar ao Prof. Caio</span>
                  </>
                )}
              </button>
            </form>

            {/* Instant Local Glossary Match */}
            {matchingGlossary && (
              <div className="rounded-xl bg-[#DCEBFA]/60 dark:bg-[#1D2B3D] border border-[#C2DCF6] dark:border-[#2B405A] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Glossário rápido · {matchingGlossary.term}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#252638] dark:text-[#E2E6F2]">
                  {matchingGlossary.definition}
                </p>
              </div>
            )}

            {/* 6 Quick Contextual Buttons */}
            <div className="grid grid-cols-2 gap-2">
              {ACTIONS.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={() => void handleAction(act.id, act.label)}
                  className="text-left px-3 py-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] hover:bg-[#E9DFF8]/40 dark:hover:bg-[#2D2340]/60 text-xs font-medium transition-colors disabled:opacity-50 min-h-[40px]"
                >
                  {loadingAction === act.id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Respondendo…</span>
                    </span>
                  ) : (
                    act.label
                  )}
                </button>
              ))}
            </div>

            {/* Error Notice */}
            {errorMsg && (
              <div className="rounded-xl bg-[#F5E8BB]/75 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] p-3.5">
                <div className="flex items-start gap-2 text-xs text-[#5C4410] dark:text-[#F5E8BB]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              </div>
            )}

            {/* AI Response */}
            {aiResponse && (
              <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#D5C3F0] dark:border-[#3D315C] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
                  <span className="font-semibold text-[#4C3575] dark:text-[#D5C3F5]">
                    {aiResponse.actionLabel}
                  </span>
                  {aiResponse.cached && <span className="text-[11px]">Instantâneo</span>}
                </div>
                <div className="text-sm leading-relaxed whitespace-pre-line text-[#252638] dark:text-[#F1F2F8]">
                  {aiResponse.answer}
                </div>
                <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044]">
                  {aiResponse.disclaimer}
                </p>
              </div>
            )}

            {/* Create Flashcard Utility */}
            {activeExcerpt && (
              <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCreateFlashcardFromExcerpt}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline py-1"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Transformar em Flashcard</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
