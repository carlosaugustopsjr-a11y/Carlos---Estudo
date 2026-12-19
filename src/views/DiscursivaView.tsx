import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  FileEdit,
  FileText,
  History,
  Lightbulb,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  CEBRASPE_DISCURSIVA_STRUCTURE,
  DISCURSIVA_MOCKUPS,
  OFFICIAL_FORMAT_PROMPTS,
  fillMockupTemplate,
  type DiscursivaMockup,
} from '../data/discursivaMockups';
import { formatTimerSeconds } from '../utils/dateTime';

interface GeminiCebraspeEvaluation {
  notaFinal: number;
  notaMaxima: number;
  aprovadoNoMinimo: boolean;
  notaConteudoNC: number;
  notaApresentacao: number;
  notaApresentacaoMaxima: number;
  errosGramaticaisNE: number;
  linhasEstimadasTL: number;
  descontoGramatical: number;
  resumoNota: string;
  criteriosAvaliados: Array<{
    nome: string;
    nota: number;
    notaMaxima: number;
    justificativa: string;
  }>;
  pontosFortes: string[];
  oQueFaltou: string[];
  errosPortugues: Array<{
    trecho: string;
    problema: string;
    correcao: string;
  }>;
  dicasPorParte: Array<{
    parte: string;
    dica: string;
  }>;
  exemploReescrita: string;
}

type DiscursivaTab = 'mockups' | 'treinar';

function estimateHandwrittenLines(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  return trimmed
    .split(/\n+/)
    .reduce((acc, para) => acc + Math.max(1, Math.ceil(para.trim().length / 78)), 0);
}

/**
 * Renders a mockup paragraph highlighting {{SLOT_KEY}} segments in vibrant yellow marker.
 */
const HighlightedMockupParagraph: React.FC<{
  paragraph: string;
  mockup: DiscursivaMockup;
  slotValues: Record<string, string>;
  onSelectSlot?: (key: string) => void;
}> = ({ paragraph, mockup, slotValues, onSelectSlot }) => {
  const parts = paragraph.split(/(\{\{[A-Z0-9_]+\}\})/g);
  return (
    <p className="font-reading text-[15.5px] leading-[1.82] text-[#252638] dark:text-[#ECEEF6]">
      {parts.map((part, idx) => {
        const match = part.match(/^\{\{([A-Z0-9_]+)\}\}$/);
        if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
        const key = match[1];
        const slot = mockup.slots.find((s) => s.key === key);
        const filled = slotValues[key]?.trim();
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectSlot?.(key)}
            title={slot ? `Clique para preencher: ${slot.label}` : key}
            className={`inline text-left px-1.5 py-0.5 mx-0.5 rounded-md font-sans text-[13.5px] font-semibold transition-all cursor-pointer ${
              filled
                ? 'bg-[#FEF08A] dark:bg-[#5E4A0F] text-[#252638] dark:text-[#FEF9C3] ring-1 ring-[#EAB308]/60'
                : 'bg-[#FEF08A] dark:bg-[#5E4A0F] text-[#713F12] dark:text-[#FEF08A] underline decoration-dotted decoration-[#A16207] underline-offset-2 hover:bg-[#FDE047] dark:hover:bg-[#715912]'
            }`}
          >
            {filled ? filled : `[${slot?.label ?? key}]`}
          </button>
        );
      })}
    </p>
  );
};

export const DiscursivaView: React.FC = () => {
  const { state, saveEssayDraft, submitEssayRevision, recordAiUsage } = useStudy();

  const [activeTab, setActiveTab] = useState<DiscursivaTab>('mockups');
  const [mockupFilter, setMockupFilter] = useState<
    'todos' | 'peca_tecnica' | 'questao_discursiva'
  >('todos');
  const [selectedMockupId, setSelectedMockupId] = useState<string>(DISCURSIVA_MOCKUPS[0].id);
  const [slotValuesByMockup, setSlotValuesByMockup] = useState<
    Record<string, Record<string, string>>
  >({});
  const [focusedSlotKey, setFocusedSlotKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Training / Gemini Grading state
  const [selectedPromptId, setSelectedPromptId] = useState<string>(
    OFFICIAL_FORMAT_PROMPTS[0].id
  );
  const [customTitle, setCustomTitle] = useState('');
  const [customCommand, setCustomCommand] = useState('');
  const [customGenre, setCustomGenre] = useState<'peca_tecnica' | 'questao_discursiva'>(
    'peca_tecnica'
  );
  const [showEspelho, setShowEspelho] = useState(false);

  const isCustomPrompt = selectedPromptId === 'custom';
  const selectedPrompt = useMemo(() => {
    if (isCustomPrompt) {
      return {
        id: 'custom',
        title: customTitle.trim() || 'Tema Livre — Treino Personalizado Cebraspe',
        category: customGenre,
        subjectTag: 'Personalizado',
        maxLines: customGenre === 'questao_discursiva' ? (20 as const) : (50 as const),
        maxScore: customGenre === 'questao_discursiva' ? (15 as const) : (30 as const),
        recommendedMockupId:
          customGenre === 'questao_discursiva'
            ? 'mockup-questao-regimento'
            : 'mockup-plano-crise',
        situation: 'Tema livre definido pelo candidato para treino e correção pelo Gemini.',
        command:
          customCommand.trim() ||
          'Elabore resposta técnica no padrão Cebraspe para Analista Legislativo (Jornalismo) da Câmara dos Deputados.',
        espelhoTopics: [
          'Atendimento objetivo ao comando proposto',
          'Precisão conceitual, normativa ou regimental',
          'Clareza estrutural, impessoalidade e coesão',
          'Aplicação prática ao contexto institucional da Câmara dos Deputados',
        ],
      };
    }
    return (
      OFFICIAL_FORMAT_PROMPTS.find((p) => p.id === selectedPromptId) ??
      OFFICIAL_FORMAT_PROMPTS[0]
    );
  }, [isCustomPrompt, selectedPromptId, customTitle, customCommand, customGenre]);

  const savedDraft = state.essays[selectedPrompt.id];
  const [text, setText] = useState(savedDraft?.currentText ?? '');
  const [elapsedSec, setElapsedSec] = useState(savedDraft?.elapsedSec ?? 0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState('Salvo localmente');

  // Gemini evaluation state
  const [aiLoading, setAiLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<GeminiCebraspeEvaluation | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const selectedMockup =
    DISCURSIVA_MOCKUPS.find((m) => m.id === selectedMockupId) ?? DISCURSIVA_MOCKUPS[0];

  const currentSlotValues = slotValuesByMockup[selectedMockup.id] ?? {};

  const filteredMockups = useMemo(
    () =>
      mockupFilter === 'todos'
        ? DISCURSIVA_MOCKUPS
        : DISCURSIVA_MOCKUPS.filter((m) => m.category === mockupFilter),
    [mockupFilter]
  );

  // Sync editor draft when switching prompt (only if not explicitly pushed from mockup)
  useEffect(() => {
    const draft = state.essays[selectedPrompt.id];
    setText(draft?.currentText ?? '');
    setElapsedSec(draft?.elapsedSec ?? 0);
    setTimerRunning(false);
    setEvaluation(null);
    setAiError(null);
  }, [selectedPrompt.id]);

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
      saveEssayDraft(selectedPrompt.id, text, elapsedSec, {});
      setAutosaveStatus(
        `Salvo automaticamente às ${new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        })}`
      );
    }, 800);
    return () => window.clearTimeout(timeout);
  }, [text, selectedPrompt.id]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estimatedLines = estimateHandwrittenLines(text);
  const hasUnfilledPlaceholders = /\[PREENCHER:|\{\{[A-Z0-9_]+\}\}/.test(text);

  const updateSlotValue = (mockupId: string, key: string, value: string) => {
    setSlotValuesByMockup((prev) => ({
      ...prev,
      [mockupId]: {
        ...(prev[mockupId] ?? {}),
        [key]: value,
      },
    }));
  };

  const handleFillExampleMockup = (mockup: DiscursivaMockup) => {
    const filled: Record<string, string> = {};
    for (const slot of mockup.slots) {
      filled[slot.key] = slot.exampleValue;
    }
    setSlotValuesByMockup((prev) => ({
      ...prev,
      [mockup.id]: filled,
    }));
  };

  const handleClearMockupSlots = (mockup: DiscursivaMockup) => {
    setSlotValuesByMockup((prev) => ({
      ...prev,
      [mockup.id]: {},
    }));
  };

  const handleSendMockupToEditor = (mockup: DiscursivaMockup, useExamples = false) => {
    const assembled = fillMockupTemplate(
      mockup,
      slotValuesByMockup[mockup.id] ?? {},
      useExamples
    );
    // Match a prompt of the same category if current prompt differs
    const matchingPrompt =
      OFFICIAL_FORMAT_PROMPTS.find((p) => p.recommendedMockupId === mockup.id) ??
      OFFICIAL_FORMAT_PROMPTS.find((p) => p.category === mockup.category) ??
      OFFICIAL_FORMAT_PROMPTS[0];

    setSelectedPromptId(matchingPrompt.id);
    window.setTimeout(() => {
      setText(assembled);
      setEvaluation(null);
      setAiError(null);
      setActiveTab('treinar');
    }, 30);
  };

  const handleLoadRecommendedMockupIntoEditor = () => {
    const rec =
      DISCURSIVA_MOCKUPS.find((m) => m.id === selectedPrompt.recommendedMockupId) ??
      DISCURSIVA_MOCKUPS[0];
    const assembled = fillMockupTemplate(rec, slotValuesByMockup[rec.id] ?? {}, false);
    setText(assembled);
    setEvaluation(null);
    setAiError(null);
  };

  const handleCopyText = (id: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  const handleRequestGeminiCorrection = async () => {
    setAiError(null);
    if (text.trim().length < 60) {
      setAiError('Escreva pelo menos 60 caracteres antes de enviar para correção do Gemini.');
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/discursiva', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptTitle: selectedPrompt.title,
          situation: selectedPrompt.situation,
          command: selectedPrompt.command,
          essayText: text,
          espelhoTopics: selectedPrompt.espelhoTopics,
          category: selectedPrompt.category,
          maxLines: selectedPrompt.maxLines,
          maxScore: selectedPrompt.maxScore,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json().catch(() => ({}))
        : {};

      if (!res.ok || !data.evaluation) {
        setAiError(
          data.error ||
            'Não foi possível obter a correção do Gemini neste momento. Tente novamente em instantes.'
        );
        return;
      }

      const evalData = data.evaluation as GeminiCebraspeEvaluation;
      setEvaluation(evalData);
      recordAiUsage();

      // Persist score snapshot in essay revision history
      const scoreMap: Record<string, number> = {
        notaFinal: Number(evalData.notaFinal) || 0,
      };
      evalData.criteriosAvaliados.forEach((c, idx) => {
        scoreMap[`crit-${idx}`] = Number(c.nota) || 0;
      });
      submitEssayRevision(selectedPrompt.id, text, elapsedSec, scoreMap, {
        text: evalData.resumoNota,
        disclaimer: 'Correção Gemini · Padrão Cebraspe',
      });
    } catch {
      setAiError('Erro de conexão com o servidor de correção do Gemini. Tente novamente.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Real Cebraspe Câmara dos Deputados Exam Structure */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
              {CEBRASPE_DISCURSIVA_STRUCTURE.cargo}
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">
              Laboratório da Prova Discursiva · Padrão Cebraspe
            </h1>
            <p className="text-sm text-[#697386] dark:text-[#A1A8BD] max-w-3xl">
              Estrutura real da prova com <strong>mockups prontos (lacunas destacadas em amarelo)</strong> para você não começar do zero e <strong>correção automática feita pelo Gemini</strong> no rigor exato da banca Cebraspe.
            </p>
          </div>

          <div className="rounded-xl bg-[#E9DFF8]/60 dark:bg-[#2D2340] border border-[#D4C2F0] dark:border-[#49376B] px-4 py-2.5 text-right shrink-0">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7B58AD] dark:text-[#C5AEED]">
              Total da Discursiva
            </div>
            <div className="text-xl font-bold font-mono text-[#252638] dark:text-white">
              3 textos · 60,00 pts
            </div>
            <div className="text-[11px] text-[#5A4285] dark:text-[#D5C0FA]">
              Mínimo eliminatório: 30,00 pts
            </div>
          </div>
        </div>

        {/* 2-Column Exam Format Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {CEBRASPE_DISCURSIVA_STRUCTURE.parts.map((part, idx) => (
            <div
              key={part.label}
              className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#7B58AD] dark:text-[#C5AEED]">
                  Parte {idx + 1} · {part.label}
                </span>
                <span className="text-xs font-mono font-semibold text-[#252638] dark:text-[#F1F2F8]">
                  até {part.maxLines} linhas · {part.scoreEach},00 pts{idx === 0 ? ' cada' : ''}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#4A5268] dark:text-[#C8CEE0]">
                {part.description}
              </p>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                Apresentação/estrutura: até {part.presentationMax.toFixed(2)} pt · Conteúdo: até{' '}
                {part.contentMax.toFixed(2)} pts
              </p>
            </div>
          ))}
        </div>

        {/* Cebraspe Formula Strip */}
        <div className="rounded-xl bg-[#FEF9C3]/70 dark:bg-[#332B19] border border-[#FDE047]/70 dark:border-[#5D4D28] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <span className="font-bold text-[#713F12] dark:text-[#FEF08A]">
              Fórmula oficial Cebraspe: <code className="font-mono">{CEBRASPE_DISCURSIVA_STRUCTURE.formula}</code>
            </span>
            <p className="text-[#5B4716] dark:text-[#F0D890] leading-relaxed">
              {CEBRASPE_DISCURSIVA_STRUCTURE.formulaExplanation}
            </p>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('mockups')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              activeTab === 'mockups'
                ? 'bg-[#9674C4] text-white shadow-sm'
                : 'bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] text-[#4A5268] dark:text-[#C8CEE0] hover:border-[#9674C4]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Mockups prontos com lacunas em amarelo ({DISCURSIVA_MOCKUPS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('treinar')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              activeTab === 'treinar'
                ? 'bg-[#9674C4] text-white shadow-sm'
                : 'bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] text-[#4A5268] dark:text-[#C8CEE0] hover:border-[#9674C4]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Escrever & Correção Oficial Gemini (Cebraspe)</span>
          </button>
        </div>
      </section>

      {/* ================================================================= */}
      {/* TAB 1: READY-TO-USE FILL-IN-THE-BLANK MOCKUPS (YELLOW HIGHLIGHTS) */}
      {/* ================================================================= */}
      {activeTab === 'mockups' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Rail: Mockup Library Selector */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'todos', label: 'Todos (8)' },
                    { id: 'peca_tecnica', label: 'Peça 50 linhas (4)' },
                    { id: 'questao_discursiva', label: 'Questão 20 linhas (4)' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setMockupFilter(f.id);
                      const first =
                        f.id === 'todos'
                          ? DISCURSIVA_MOCKUPS[0]
                          : DISCURSIVA_MOCKUPS.find((m) => m.category === f.id);
                      if (first) setSelectedMockupId(first.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      mockupFilter === f.id
                        ? 'bg-[#9674C4] text-white'
                        : 'bg-[#F8F9FC] dark:bg-[#12131C] text-[#4A5268] dark:text-[#C8CEE0] hover:bg-[#E9DFF8]/50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {filteredMockups.map((m) => {
                  const active = m.id === selectedMockup.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMockupId(m.id);
                        setFocusedSlotKey(null);
                      }}
                      className={`w-full text-left rounded-xl p-3.5 border transition-all ${
                        active
                          ? 'bg-[#E9DFF8]/55 dark:bg-[#2D2340] border-[#9674C4] shadow-xs'
                          : 'bg-[#F8F9FC] dark:bg-[#12131C] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                        <span className="text-[#7B58AD] dark:text-[#C5AEED]">
                          {m.category === 'peca_tecnica' ? 'Peça Técnica · 50 linhas' : 'Discursiva · 20 linhas'}
                        </span>
                        <span className="font-mono text-[#697386] dark:text-[#A1A8BD]">
                          {m.maxScore} pts
                        </span>
                      </div>
                      <p className="text-sm font-semibold mt-1 text-[#252638] dark:text-[#F1F2F8]">
                        {m.shortTitle}
                      </p>
                      <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                        {m.subjectTag} · {m.slots.length} lacunas em amarelo
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Main Area: Complete Yellow-Highlighted Skeleton + Interactive Slot Filler */}
          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5E7F0] dark:border-[#2C3044]">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                    {selectedMockup.genreLabel} · {selectedMockup.subjectTag}
                  </span>
                  <h2 className="text-lg font-semibold">{selectedMockup.title}</h2>
                  <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0] leading-relaxed">
                    <strong>Quando usar na prova: </strong>
                    {selectedMockup.whenToUse}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleFillExampleMockup(selectedMockup)}
                    className="px-3 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#713F12] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Ver exemplo preenchido</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleClearMockupSlots(selectedMockup)}
                    className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium hover:border-[#9674C4]"
                  >
                    Limpar lacunas
                  </button>
                </div>
              </div>

              {/* Complete Model Text with Yellow-Highlighted Blanks */}
              <div className="rounded-2xl bg-[#FFFEF7] dark:bg-[#151621] border-2 border-[#FDE047]/70 dark:border-[#5D4D28] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F3E8A6] dark:border-[#3B331C]">
                  <span className="text-xs font-semibold text-[#713F12] dark:text-[#FEF08A]">
                    Esqueleto completo pronto · Partes em amarelo = onde você encaixa o tema da prova
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        selectedMockup.id,
                        fillMockupTemplate(selectedMockup, currentSlotValues, false)
                      )
                    }
                    className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedId === selectedMockup.id ? 'Copiado!' : 'Copiar texto'}</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {selectedMockup.paragraphs.map((p, idx) => (
                    <HighlightedMockupParagraph
                      key={idx}
                      paragraph={p}
                      mockup={selectedMockup}
                      slotValues={currentSlotValues}
                      onSelectSlot={(key) => setFocusedSlotKey(key)}
                    />
                  ))}
                </div>
              </div>

              {/* Action CTA to transfer directly to Editor & Gemini */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  Preencha as lacunas amarelas abaixo ou leve direto para o editor para adaptar ao tema e corrigir com o Gemini.
                </p>
                <button
                  type="button"
                  onClick={() => handleSendMockupToEditor(selectedMockup, false)}
                  className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <FileEdit className="w-4 h-4" />
                  <span>Abrir este mockup no editor e corrigir com Gemini</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive Yellow Slot Filler */}
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
              <div>
                <h3 className="text-sm font-semibold">
                  Preencha os espaços em amarelo com o tema da sua questão
                </h3>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                  Conforme você digita abaixo, o texto completo acima atualiza em tempo real nas marcações amarelas.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {selectedMockup.slots.map((slot, idx) => {
                  const isFocused = focusedSlotKey === slot.key;
                  return (
                    <div
                      key={slot.key}
                      className={`rounded-xl p-3.5 border transition-all space-y-1.5 ${
                        isFocused
                          ? 'bg-[#FEF9C3]/50 dark:bg-[#332B19] border-[#EAB308]'
                          : 'bg-[#F8F9FC] dark:bg-[#12131C] border-[#E5E7F0] dark:border-[#2C3044]'
                      }`}
                    >
                      <label className="block text-xs font-semibold text-[#252638] dark:text-[#F1F2F8]">
                        <span className="inline-block px-1.5 py-0.5 rounded bg-[#FEF08A] dark:bg-[#5E4A0F] text-[#713F12] dark:text-[#FEF9C3] font-mono text-[10px] mr-1.5">
                          0{idx + 1}
                        </span>
                        {slot.label}
                      </label>
                      <textarea
                        rows={2}
                        value={currentSlotValues[slot.key] ?? ''}
                        onFocus={() => setFocusedSlotKey(slot.key)}
                        onChange={(e) =>
                          updateSlotValue(selectedMockup.id, slot.key, e.target.value)
                        }
                        placeholder={`Ex.: ${slot.placeholder}`}
                        className="w-full rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] px-3 py-2 text-xs leading-relaxed focus:outline-none focus:border-[#9674C4]"
                      />
                      <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                        Dica: {slot.hint}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Banca Structure Tips */}
              <div className="rounded-xl bg-[#DCEBFA]/45 dark:bg-[#1D2B3D]/70 border border-[#C2DCF6] dark:border-[#2B405A] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#1E446B] dark:text-[#B4D4F6] flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 shrink-0" />
                  <span>Como o Cebraspe pontua este gênero na Câmara dos Deputados</span>
                </p>
                <ul className="space-y-1.5 text-xs text-[#252638] dark:text-[#E2E6F2]">
                  {selectedMockup.structureTips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#7B58AD] font-bold">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: WRITE + REAL GEMINI CEBRASPE OFFICIAL CORRECTION           */}
      {/* ================================================================= */}
      {activeTab === 'treinar' && (
        <div className="space-y-6">
          {/* Prompt Selector */}
          <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                Escolha uma proposta no formato oficial da prova ou treine um tema livre
              </h2>
              <button
                type="button"
                onClick={handleLoadRecommendedMockupIntoEditor}
                className="px-3.5 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#713F12] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Inserir mockup pronto no editor</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {OFFICIAL_FORMAT_PROMPTS.map((p) => {
                const active = selectedPromptId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPromptId(p.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border text-left transition-colors ${
                      active
                        ? 'bg-[#9674C4] text-white border-[#9674C4]'
                        : 'bg-[#F8F9FC] dark:bg-[#12131C] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedPromptId('custom')}
                className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                  isCustomPrompt
                    ? 'bg-[#9674C4] text-white border-[#9674C4]'
                    : 'bg-[#F8F9FC] dark:bg-[#12131C] border-dashed border-[#9674C4]/60 text-[#7B58AD] dark:text-[#C5AEED]'
                }`}
              >
                + Tema livre personalizado
              </button>
            </div>

            {isCustomPrompt ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Título do tema (ex.: Gestão de Crise em CPI)"
                  className="md:col-span-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] px-3.5 py-2 text-xs"
                />
                <select
                  value={customGenre}
                  onChange={(e) =>
                    setCustomGenre(e.target.value as 'peca_tecnica' | 'questao_discursiva')
                  }
                  className="rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] px-3 py-2 text-xs"
                >
                  <option value="peca_tecnica">Peça Técnica · 50 linhas · 30 pts</option>
                  <option value="questao_discursiva">Questão Discursiva · 20 linhas · 15 pts</option>
                </select>
                <textarea
                  rows={2}
                  value={customCommand}
                  onChange={(e) => setCustomCommand(e.target.value)}
                  placeholder="Cole aqui o comando ou os quesitos que a banca pediu..."
                  className="md:col-span-3 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] px-3.5 py-2 text-xs"
                />
              </div>
            ) : (
              <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                    {selectedPrompt.subjectTag} · Até {selectedPrompt.maxLines} linhas · Máx.{' '}
                    {selectedPrompt.maxScore},00 pts
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowEspelho((v) => !v)}
                    className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline inline-flex items-center gap-1"
                  >
                    <span>{showEspelho ? 'Ocultar espelho esperado' : 'Ver espelho esperado'}</span>
                    {showEspelho ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-[#4A5268] dark:text-[#C8CEE0]">
                  <strong>Situação-problema: </strong>
                  {selectedPrompt.situation}
                </p>
                <p className="text-xs leading-relaxed text-[#252638] dark:text-[#ECEEF6] font-medium">
                  <strong>Comando: </strong>
                  {selectedPrompt.command}
                </p>
                {showEspelho && (
                  <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] space-y-1">
                    <p className="text-[11px] font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                      O que o Gemini (Banca Cebraspe) vai procurar no seu texto:
                    </p>
                    <ul className="space-y-1 text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                      {selectedPrompt.espelhoTopics.map((item, idx) => (
                        <li key={idx}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Editor + Gemini Grading Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Writing Area */}
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 sm:p-6 space-y-4">
              {/* Timer + Line Counter */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E7F0] dark:border-[#2C3044]">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#9674C4]" />
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {formatTimerSeconds(elapsedSec)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="px-2.5 py-1 rounded-lg bg-[#E9DFF8] dark:bg-[#2D2340] text-xs font-medium inline-flex items-center gap-1"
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
                    className="p-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] text-[#697386]"
                    aria-label="Zerar cronômetro"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono">
                  <span
                    className={`px-2 py-0.5 rounded-md font-semibold ${
                      estimatedLines > selectedPrompt.maxLines
                        ? 'bg-[#F8DFE7] dark:bg-[#36202A] text-[#9A284B] dark:text-[#F3B0C4]'
                        : 'bg-[#F8F9FC] dark:bg-[#12131C] text-[#4A5268] dark:text-[#C8CEE0]'
                    }`}
                  >
                    ~{estimatedLines} / {selectedPrompt.maxLines} linhas
                  </span>
                  <span className="text-[#697386] dark:text-[#A1A8BD]">{wordCount} palavras</span>
                </div>
              </div>

              {hasUnfilledPlaceholders && (
                <div className="rounded-xl bg-[#FEF9C3] dark:bg-[#332B19] border border-[#FDE047] dark:border-[#5D4D28] px-3.5 py-2.5 text-xs text-[#713F12] dark:text-[#FEF08A] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Seu texto ainda contém espaços <strong>[PREENCHER: ...]</strong> do mockup. Substitua-os pelo conteúdo do tema antes de pedir a nota oficial ao Gemini!
                  </span>
                </div>
              )}

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={18}
                placeholder="Escreva sua resposta aqui ou clique em 'Inserir mockup pronto no editor' acima para começar a partir do esqueleto completo..."
                className="w-full rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] p-4 font-reading text-base leading-relaxed focus:outline-none focus:border-[#9674C4]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#697386] dark:text-[#A1A8BD] inline-flex items-center gap-1.5">
                  <Save className="w-3.5 h-3.5" />
                  <span>{autosaveStatus}</span>
                </span>

                <button
                  type="button"
                  onClick={handleRequestGeminiCorrection}
                  disabled={aiLoading}
                  className="px-5 py-3 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm disabled:opacity-50 transition-colors"
                >
                  {aiLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {aiLoading
                      ? 'Gemini corrigindo no padrão Cebraspe...'
                      : 'Corrigir com Gemini (Banca Cebraspe)'}
                  </span>
                </button>
              </div>

              {aiError && (
                <div className="rounded-xl bg-[#F8DFE7] dark:bg-[#36202A] border border-[#EABCCB] dark:border-[#5D3345] p-3.5 text-xs text-[#7D2440] dark:text-[#F3B0C4] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}
            </div>

            {/* Right Column: Official Gemini Cebraspe Evaluation Report */}
            <div className="lg:col-span-5 space-y-4">
              {!evaluation ? (
                <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#E9DFF8] dark:bg-[#2D2340] flex items-center justify-center text-[#7B58AD] dark:text-[#C5AEED]">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold">Correção Oficial via Gemini</h3>
                      <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                        Avaliação automática sem precisar dar nota para si mesmo
                      </p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#4A5268] dark:text-[#C8CEE0]">
                    Ao clicar em <strong>Corrigir com Gemini (Banca Cebraspe)</strong>, o avaliador analisa seu texto usando a fórmula real da banca e devolve:
                  </p>

                  <ul className="space-y-2 text-xs text-[#252638] dark:text-[#E5E7F0]">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2A7B55] shrink-0 mt-0.5" />
                      <span>
                        <strong>Nota exata ({selectedPrompt.maxScore},00 pts)</strong> com cálculo de NC, erros gramaticais (NE) e linhas (TL)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2A7B55] shrink-0 mt-0.5" />
                      <span>
                        <strong>Por que você tirou essa nota</strong> + pontuação detalhada de cada quesito do espelho
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2A7B55] shrink-0 mt-0.5" />
                      <span>
                        <strong>O que faltou</strong> e lista de <strong>erros de português corrigidos</strong>
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2A7B55] shrink-0 mt-0.5" />
                      <span>
                        <strong>Dicas práticas parte por parte</strong> (Introdução, Desenvolvimento e Conclusão) + <strong>parágrafo reescrito em nível nota máxima</strong>
                      </span>
                    </li>
                  </ul>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Score Hero Card */}
                  <div
                    className={`rounded-2xl border p-5 space-y-3 ${
                      evaluation.aprovadoNoMinimo
                        ? 'bg-[#D9F2E5]/55 dark:bg-[#183029]/80 border-[#A7DFC3] dark:border-[#2A5344]'
                        : 'bg-[#F8DFE7]/65 dark:bg-[#36202A]/85 border-[#EABCCB] dark:border-[#5D3345]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[#4A5268] dark:text-[#C8CEE0]">
                          Nota Gemini · Banca Cebraspe
                        </span>
                        <div className="text-3xl font-bold font-mono text-[#252638] dark:text-white mt-0.5">
                          {Number(evaluation.notaFinal).toFixed(2)}
                          <span className="text-base font-normal text-[#697386] dark:text-[#A1A8BD]">
                            {' '}
                            / {Number(evaluation.notaMaxima).toFixed(2)} pts
                          </span>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                          evaluation.aprovadoNoMinimo
                            ? 'bg-[#2A7B55] text-white'
                            : 'bg-[#B54768] text-white'
                        }`}
                      >
                        {evaluation.aprovadoNoMinimo ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {evaluation.aprovadoNoMinimo ? 'Acima do mínimo' : 'Abaixo do mínimo'}
                        </span>
                      </span>
                    </div>

                    {/* Formula Numbers Grid */}
                    <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                      <div className="rounded-lg bg-white/80 dark:bg-[#12131C]/80 p-2">
                        <div className="text-[10px] text-[#697386] dark:text-[#A1A8BD]">Conteúdo (NC)</div>
                        <div className="font-mono text-xs font-bold">
                          {Number(evaluation.notaConteudoNC).toFixed(2)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/80 dark:bg-[#12131C]/80 p-2">
                        <div className="text-[10px] text-[#697386] dark:text-[#A1A8BD]">Estrutura</div>
                        <div className="font-mono text-xs font-bold">
                          {Number(evaluation.notaApresentacao).toFixed(2)}/{Number(evaluation.notaApresentacaoMaxima).toFixed(2)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/80 dark:bg-[#12131C]/80 p-2">
                        <div className="text-[10px] text-[#697386] dark:text-[#A1A8BD]">Erros (NE)</div>
                        <div className="font-mono text-xs font-bold">
                          {evaluation.errosGramaticaisNE} ({evaluation.linhasEstimadasTL}L)
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/80 dark:bg-[#12131C]/80 p-2">
                        <div className="text-[10px] text-[#697386] dark:text-[#A1A8BD]">Desconto</div>
                        <div className="font-mono text-xs font-bold text-[#B54768] dark:text-[#F3B0C4]">
                          -{Number(evaluation.descontoGramatical).toFixed(2)}
                        </div>
                      </div>
                    </div>

                    {/* Por que tirei essa nota */}
                    <div className="rounded-xl bg-white/85 dark:bg-[#1A1C28]/90 p-3.5 space-y-1">
                      <p className="text-xs font-bold text-[#7B58AD] dark:text-[#C5AEED]">
                        Por que você tirou essa nota
                      </p>
                      <p className="text-xs leading-relaxed text-[#252638] dark:text-[#ECEEF6]">
                        {evaluation.resumoNota}
                      </p>
                    </div>
                  </div>

                  {/* Criteria Breakdown */}
                  <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#7B58AD] dark:text-[#C5AEED]">
                      Nota por quesito do espelho
                    </h3>
                    <div className="space-y-3">
                      {evaluation.criteriosAvaliados.map((crit, idx) => {
                        const pct = crit.notaMaxima
                          ? Math.min(100, Math.round((crit.nota / crit.notaMaxima) * 100))
                          : 0;
                        return (
                          <div key={idx} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold">{crit.nome}</span>
                              <span className="font-mono font-bold text-[#7B58AD] dark:text-[#C5AEED]">
                                {Number(crit.nota).toFixed(2)} / {Number(crit.notaMaxima).toFixed(2)}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#ECEEF6] dark:bg-[#24283A] overflow-hidden">
                              <div
                                className="h-full bg-[#9674C4] rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <p className="text-[11px] leading-relaxed text-[#4A5268] dark:text-[#C8CEE0]">
                              {crit.justificativa}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* O que faltou & Pontos Fortes */}
                  <div className="grid grid-cols-1 gap-3">
                    {evaluation.oQueFaltou.length > 0 && (
                      <div className="rounded-2xl bg-[#F8DFE7]/45 dark:bg-[#36202A]/60 border border-[#EABCCB] dark:border-[#5D3345] p-4 space-y-2">
                        <h4 className="text-xs font-bold text-[#8E2647] dark:text-[#F5B4C7]">
                          O que faltou para aumentar sua nota
                        </h4>
                        <ul className="space-y-1.5 text-xs text-[#252638] dark:text-[#F1F2F8]">
                          {evaluation.oQueFaltou.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-[#B54768] font-bold">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {evaluation.pontosFortes.length > 0 && (
                      <div className="rounded-2xl bg-[#D9F2E5]/45 dark:bg-[#183029]/60 border border-[#B2E1CA] dark:border-[#2A5344] p-4 space-y-2">
                        <h4 className="text-xs font-bold text-[#1D5C3E] dark:text-[#98E2BD]">
                          Pontos fortes do seu texto
                        </h4>
                        <ul className="space-y-1.5 text-xs text-[#252638] dark:text-[#F1F2F8]">
                          {evaluation.pontosFortes.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-[#2A7B55] font-bold">✓</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Erros de Português / Microestrutura */}
                  {evaluation.errosPortugues.length > 0 && (
                    <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[#B54768] dark:text-[#F3B0C4]">
                        Erros de Português / Microestrutura ({evaluation.errosPortugues.length})
                      </h3>
                      <div className="space-y-2.5">
                        {evaluation.errosPortugues.map((err, i) => (
                          <div
                            key={i}
                            className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3 text-xs space-y-1"
                          >
                            <p className="text-[#8E2647] dark:text-[#F3B0C4] line-through">
                              “{err.trecho}”
                            </p>
                            <p className="text-[#697386] dark:text-[#A1A8BD]">{err.problema}</p>
                            <p className="text-[#1D5C3E] dark:text-[#98E2BD] font-semibold">
                              Correção: {err.correcao}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Dicas práticas por parte */}
                  {evaluation.dicasPorParte.length > 0 && (
                    <div className="rounded-2xl bg-[#DCEBFA]/45 dark:bg-[#1D2B3D]/70 border border-[#C2DCF6] dark:border-[#2B405A] p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[#1E446B] dark:text-[#B4D4F6] flex items-center gap-1.5">
                        <Lightbulb className="w-4 h-4" />
                        <span>Como melhorar — dicas por parte do texto</span>
                      </h3>
                      <div className="space-y-2.5">
                        {evaluation.dicasPorParte.map((d, i) => (
                          <div key={i} className="text-xs space-y-0.5">
                            <p className="font-bold text-[#252638] dark:text-white">{d.parte}</p>
                            <p className="text-[#3C4B64] dark:text-[#CFE0F5] leading-relaxed">
                              {d.dica}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reescrita Sugerida */}
                  {evaluation.exemploReescrita && (
                    <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#9674C4]/45 p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-[#7B58AD] dark:text-[#C5AEED] flex items-center gap-1.5">
                          <FileText className="w-4 h-4" />
                          <span>Sugestão de reescrita (padrão nota máxima)</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleCopyText('rewrite', evaluation.exemploReescrita)}
                          className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline inline-flex items-center gap-1"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedId === 'rewrite' ? 'Copiado!' : 'Copiar'}</span>
                        </button>
                      </div>
                      <p className="font-reading text-sm leading-relaxed text-[#252638] dark:text-[#ECEEF6] bg-[#F8F9FC] dark:bg-[#12131C] rounded-xl p-3.5">
                        {evaluation.exemploReescrita}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Saved Revision History */}
              {savedDraft && savedDraft.revisions.length > 0 && (
                <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <History className="w-4 h-4 text-[#9674C4]" />
                    <span>Histórico de correções ({savedDraft.revisions.length})</span>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {savedDraft.revisions.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold">
                            Nota Gemini:{' '}
                            {Number(
                              rev.selfScores?.notaFinal ??
                                Object.values(rev.selfScores ?? {}).reduce((a, b) => a + b, 0)
                            ).toFixed(2)}{' '}
                            pts
                          </div>
                          <div className="text-[#697386] dark:text-[#A1A8BD]">
                            {rev.wordCount} palavras ·{' '}
                            {new Date(rev.savedAt).toLocaleString('pt-BR')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setText(rev.text)}
                          className="text-[#7B58AD] dark:text-[#C5AEED] font-medium hover:underline"
                        >
                          Restaurar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
