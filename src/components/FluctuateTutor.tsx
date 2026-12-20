import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Layers,
  Loader2,
  MessageSquareText,
  Settings,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';

type FluctuateAction =
  | 'simples'
  | 'exemplo'
  | 'cebraspe'
  | 'pegadinha'
  | 'novamente'
  | 'questao';

const ACTIONS: Array<{ id: FluctuateAction; label: string }> = [
  { id: 'simples', label: 'Explique de forma simples' },
  { id: 'exemplo', label: 'Dê um exemplo' },
  { id: 'cebraspe', label: 'Como a Cebraspe cobra?' },
  { id: 'pegadinha', label: 'Qual é a pegadinha?' },
  { id: 'novamente', label: 'Explique novamente' },
  { id: 'questao', label: 'Crie uma questão sobre isso' },
];

export const FluctuateTutor: React.FC = () => {
  const {
    state,
    todayKey,
    setActiveSection,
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

  // Listen to text selection across the app so Carlos Augusto can highlight any excerpt
  useEffect(() => {
    const handleSelection = () => {
      const sel = window.getSelection()?.toString().trim() ?? '';
      if (sel.length >= 3 && sel.length <= 1200) {
        setSelectedText(sel);
      }
    };
    document.addEventListener('mouseup', handleSelection);
    return () => document.removeEventListener('mouseup', handleSelection);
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

  const requestsToday =
    state.settings.aiLastUsageDate === todayKey
      ? state.settings.aiRequestsUsedToday
      : 0;
  const remainingQuota = Math.max(
    0,
    state.settings.aiDailyRequestLimit - requestsToday
  );

  const handleAction = async (action: FluctuateAction, actionLabel: string) => {
    setErrorMsg(null);

    if (!activeExcerpt) {
      setErrorMsg('Selecione um trecho na página ou digite uma palavra/conceito acima.');
      return;
    }

    if (!state.settings.aiEnabled) {
      setErrorMsg(
        'A integração com o Gemini está desativada por padrão (modo offline-first). Ative-a com limites de uso em Configurações quando desejar.'
      );
      return;
    }

    if (remainingQuota <= 0) {
      setErrorMsg(
        `Limite diário configurado atingido (${state.settings.aiDailyRequestLimit} consultas). Ajuste o limite em Configurações se necessário.`
      );
      return;
    }

    const cacheKey = `${action}::${activeExcerpt.toLowerCase()}`;
    const hit = clientCache.current.get(cacheKey);
    if (hit) {
      setAiResponse({ actionLabel, ...hit, cached: true });
      return;
    }

    setLoadingAction(action);
    try {
      const res = await fetch('/api/ai/fluctuate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          excerpt: activeExcerpt,
          action,
          lessonTitle: activeLesson?.title ?? 'Câmara dos Deputados',
          aiEnabledByUser: state.settings.aiEnabled,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json().catch(() => ({}))
        : {};
      if (!res.ok || !data.answer) {
        setErrorMsg(
          data.error ||
            'O Tutor Fluctuate (IA opcional) está desativado nesta publicação gratuita sem servidor de IA. Continue usando normalmente o glossário local, suas anotações, aulas salvas e flashcards.'
        );
        return;
      }
      const result = {
        answer: data.answer as string,
        disclaimer:
          (data.disclaimer as string) ||
          'Resposta gerada por IA para apoio didático. Nunca trate informações jurídicas ou acadêmicas geradas como verificadas sem conferir nas fontes oficiais da Biblioteca.',
      };
      clientCache.current.set(cacheKey, result);
      recordAiUsage();
      setAiResponse({ actionLabel, ...result, cached: Boolean(data.cached) });
    } catch {
      setErrorMsg(
        'O Tutor Fluctuate (IA opcional) está indisponível nesta publicação gratuita ou no modo offline. Continue usando o glossário local e a criação rápida de flashcards.'
      );
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCreateFlashcardFromExcerpt = () => {
    if (!activeExcerpt) return;
    addFlashcard({
      subjectId: activeLesson?.subjectId ?? 'regimento-interno',
      lessonId: activeLesson?.id,
      type: 'aberta',
      front: `Explique o conceito destacado: "${activeExcerpt.slice(0, 180)}"`,
      back:
        matchingGlossary?.definition ||
        aiResponse?.answer ||
        'Revise este conceito no capítulo de origem e complete sua síntese pessoal.',
      tags: ['Fluctuate', 'Destaque'],
    });
    pushToast({
      title: 'Flashcard criado a partir do trecho',
      tone: 'lavender',
    });
  };

  if (state.pomodoro.distractionFree && !open) {
    return null;
  }

  return (
    <>
      {/* Floating Fluctuate Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Abrir tutor contextual Fluctuate"
        className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 h-12 px-4 rounded-2xl bg-[#9674C4] hover:bg-[#815EB2] text-white shadow-md flex items-center gap-2 text-sm font-medium transition-transform duration-150 active:scale-95"
      >
        <MessageSquareText className="w-4 h-4 shrink-0" />
        <span className="whitespace-nowrap">Fluctuate</span>
        {selectedText && !open && (
          <span className="text-[11px] opacity-90 hidden sm:inline">· Trecho pronto</span>
        )}
      </button>

      {/* Fluctuate Contextual Drawer/Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Tutor Contextual Fluctuate"
          className="fixed bottom-36 lg:bottom-20 right-4 lg:right-6 z-40 w-[calc(100vw-2rem)] sm:w-[420px] max-h-[75vh] flex flex-col rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Fluctuate · Apoio Contextual</h3>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                {state.settings.aiEnabled
                  ? `IA sob demanda · ${remainingQuota}/${state.settings.aiDailyRequestLimit} consultas restantes hoje`
                  : 'IA pausada nas Configurações · Glossário local ativo'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar Fluctuate"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 overflow-y-auto space-y-4">
            {/* Selected or Typed Excerpt */}
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1.5">
                Trecho selecionado ou termo de dúvida
              </label>
              <textarea
                rows={3}
                value={manualInput || selectedText}
                onChange={(e) => {
                  setManualInput(e.target.value);
                  setSelectedText('');
                }}
                placeholder="Selecione qualquer palavra ou parágrafo na aula, ou escreva aqui..."
                className="w-full rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] px-3 py-2 text-sm resize-none focus:outline-none focus:border-[#9674C4]"
              />
            </div>

            {/* Instant Local Glossary Match (Always works offline) */}
            {matchingGlossary && (
              <div className="rounded-xl bg-[#DCEBFA]/60 dark:bg-[#1D2B3D] border border-[#C2DCF6] dark:border-[#2B405A] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Glossário local · {matchingGlossary.term}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#252638] dark:text-[#E2E6F2]">
                  {matchingGlossary.definition}
                </p>
              </div>
            )}

            {/* 6 Contextual Help Buttons */}
            <div className="grid grid-cols-2 gap-2">
              {ACTIONS.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={() => handleAction(act.id, act.label)}
                  className="text-left px-3 py-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] hover:bg-[#E9DFF8]/40 dark:hover:bg-[#2D2340]/60 text-xs font-medium transition-colors disabled:opacity-50"
                >
                  {loadingAction === act.id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Consultando...
                    </span>
                  ) : (
                    act.label
                  )}
                </button>
              ))}
            </div>

            {/* Error or Offline Notice */}
            {errorMsg && (
              <div className="rounded-xl bg-[#F5E8BB]/70 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] p-3.5 space-y-2">
                <div className="flex items-start gap-2 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A6D1B] dark:text-[#F5E8BB]" />
                  <span>{errorMsg}</span>
                </div>
                {!state.settings.aiEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setActiveSection('configuracoes');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Abrir Configurações de IA</span>
                  </button>
                )}
              </div>
            )}

            {/* AI Response with Mandatory Source Verification Notice */}
            {aiResponse && (
              <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
                  <span className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                    {aiResponse.actionLabel}
                  </span>
                  {aiResponse.cached && <span>Em cache</span>}
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line">
                  {aiResponse.answer}
                </p>
                <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044]">
                  {aiResponse.disclaimer}
                </p>
              </div>
            )}

            {/* Offline Utility: Convert Selection to Flashcard */}
            {activeExcerpt && (
              <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCreateFlashcardFromExcerpt}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Transformar trecho em Flashcard</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
