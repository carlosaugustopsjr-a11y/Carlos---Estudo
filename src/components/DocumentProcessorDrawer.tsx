import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileSearch,
  Layers,
  Loader2,
  Play,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type {
  ExtractedDocumentPayload,
  LibraryDocument,
  ProcessingPipelineStage,
} from '../types/study';

export const PIPELINE_STAGES: Array<{
  id: ProcessingPipelineStage;
  step: number;
  label: string;
}> = [
  { id: 'documento_identificado', step: 1, label: 'Documento identificado' },
  { id: 'aguardando_processamento', step: 2, label: 'Aguardando processamento' },
  { id: 'extracao_conteudo', step: 3, label: 'Extração de conteúdo' },
  { id: 'mapeamento_capitulos', step: 4, label: 'Mapeamento de capítulos' },
  { id: 'mapeamento_edital', step: 5, label: 'Mapeamento do edital' },
  { id: 'geracao_aula', step: 6, label: 'Geração de aula' },
  { id: 'geracao_exercicios', step: 7, label: 'Geração de exercícios' },
  { id: 'geracao_flashcards', step: 8, label: 'Geração de flashcards' },
  { id: 'aguardando_auditoria', step: 9, label: 'Aguardando auditoria' },
  { id: 'disponivel_estudo', step: 10, label: 'Disponível para estudo' },
];

const MAX_SAFE_CHARS = 120_000;

interface DocumentProcessorDrawerProps {
  document: LibraryDocument;
  onClose: () => void;
}

export const DocumentProcessorDrawer: React.FC<DocumentProcessorDrawerProps> = ({
  document: doc,
  onClose,
}) => {
  const {
    state,
    todayKey,
    driveConnected,
    connectDriveAccount,
    extractDocumentContent,
    generateLessonFromDocument,
    loadExtractedDocumentSmart,
    updateSettings,
    openLesson,
  } = useStudy();

  const [extracted, setExtracted] = useState<ExtractedDocumentPayload | null>(null);
  const [loadingExtracted, setLoadingExtracted] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [selectionMode, setSelectionMode] = useState<'completo' | 'capitulos' | 'paginas'>(
    'paginas'
  );
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);
  const [pageStart, setPageStart] = useState<number>(1);
  const [pageEnd, setPageEnd] = useState<number>(10);
  const [createdLessonId, setCreatedLessonId] = useState<string | null>(null);

  const subject = state.subjects.find((s) => s.id === doc.subjectId);
  const activeJob = (state.processingQueue ?? []).find((j) => j.documentId === doc.id);
  const currentStage: ProcessingPipelineStage =
    activeJob?.stage ?? doc.pipelineStage ?? 'documento_identificado';
  const currentStageIdx = PIPELINE_STAGES.findIndex((s) => s.id === currentStage);

  const usedToday =
    state.settings.aiLastUsageDate === todayKey ? state.settings.aiRequestsUsedToday : 0;
  const remainingAiRequests = Math.max(0, state.settings.aiDailyRequestLimit - usedToday);

  useEffect(() => {
    let active = true;
    setLoadingExtracted(true);
    loadExtractedDocumentSmart(doc.id)
      .then((payload) => {
        if (!active) return;
        setExtracted(payload);
        if (payload) {
          setPageStart(activeJob?.pageStart ?? 1);
          setPageEnd(
            activeJob?.pageEnd ?? Math.min(payload.totalPages, 15)
          );
          if (payload.chapters.length > 0) {
            setSelectedChapterIds(
              activeJob?.selectedChapterIds?.length
                ? activeJob.selectedChapterIds
                : [payload.chapters[0].id]
            );
            setSelectionMode(activeJob?.selectionMode ?? 'capitulos');
          }
        }
      })
      .finally(() => {
        if (active) setLoadingExtracted(false);
      });
    return () => {
      active = false;
    };
  }, [doc.id, activeJob?.pageStart, activeJob?.pageEnd, activeJob?.selectionMode, activeJob?.selectedChapterIds, loadExtractedDocumentSmart]);

  const selectionSummary = useMemo(() => {
    if (!extracted) {
      return {
        pageCount: 0,
        charCount: 0,
        estimatedTokens: 0,
        scannedInSelection: [] as number[],
        exceedsSafeLimit: false,
        rangeLabel: '—',
      };
    }

    let pages = extracted.pages;
    let start = 1;
    let end = extracted.totalPages;

    if (selectionMode === 'capitulos') {
      const chosen = extracted.chapters.filter((c) => selectedChapterIds.includes(c.id));
      const set = new Set<number>();
      for (const ch of chosen) {
        for (let p = ch.startPage; p <= ch.endPage; p++) set.add(p);
      }
      pages = extracted.pages.filter((p) => set.has(p.pageNumber));
      if (pages.length > 0) {
        start = pages[0].pageNumber;
        end = pages[pages.length - 1].pageNumber;
      }
    } else if (selectionMode === 'paginas') {
      start = Math.max(1, Math.min(extracted.totalPages, pageStart));
      end = Math.max(start, Math.min(extracted.totalPages, pageEnd));
      pages = extracted.pages.filter((p) => p.pageNumber >= start && p.pageNumber <= end);
    }

    const charCount = pages.reduce((acc, p) => acc + p.charCount, 0);
    const scannedInSelection = pages.filter((p) => p.isLikelyScanned).map((p) => p.pageNumber);
    return {
      pageCount: pages.length,
      charCount,
      estimatedTokens: Math.ceil(charCount / 4),
      scannedInSelection,
      exceedsSafeLimit: charCount > MAX_SAFE_CHARS,
      rangeLabel: pages.length === 0 ? 'Nenhuma página' : start === end ? `p. ${start}` : `pp. ${start}–${end}`,
    };
  }, [extracted, selectionMode, selectedChapterIds, pageStart, pageEnd]);

  const handleExtract = async () => {
    setExtracting(true);
    try {
      const payload = await extractDocumentContent(doc.id);
      if (payload) {
        setExtracted(payload);
        setPageStart(1);
        setPageEnd(Math.min(payload.totalPages, 15));
        if (payload.chapters.length > 0) {
          setSelectedChapterIds([payload.chapters[0].id]);
          setSelectionMode('capitulos');
        }
      }
    } finally {
      setExtracting(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const result = await generateLessonFromDocument({
        documentId: doc.id,
        selectionMode,
        selectedChapterIds,
        pageStart,
        pageEnd,
      });
      if (result?.lessonId) {
        setCreatedLessonId(result.lessonId);
      }
    } finally {
      setGenerating(false);
    }
  };

  const toggleChapter = (id: string) => {
    setSelectedChapterIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const needsDriveReconnect = doc.sourceType === 'google_drive' && !driveConnected;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Processamento do documento ${doc.title}`}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-end"
    >
      <div className="bg-white dark:bg-[#1A1C28] w-full max-w-2xl h-full overflow-y-auto border-l border-[#E5E7F0] dark:border-[#2C3044] flex flex-col">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#1A1C28]/95 backdrop-blur-xs border-b border-[#E5E7F0] dark:border-[#2C3044] px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
              {subject?.code}. {subject?.name} · Processamento incremental
            </div>
            <h2 className="text-lg font-semibold truncate mt-0.5">{doc.title}</h2>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD] truncate">
              Arquivo original: {doc.fileName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de processamento"
            className="p-2 rounded-xl hover:bg-[#F3F4F9] dark:hover:bg-[#222536] text-[#697386]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* 10-Stage Persistent Pipeline Stepper */}
          <section className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Fila persistente · 10 estágios de processamento</span>
              <span className="font-mono text-[#7B58AD] dark:text-[#C5AEED] tabular-nums">
                Estágio {Math.max(1, currentStageIdx + 1)}/10
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {PIPELINE_STAGES.map((stage, idx) => {
                const done = idx < currentStageIdx || currentStage === 'disponivel_estudo';
                const active = idx === currentStageIdx && currentStage !== 'disponivel_estudo';
                return (
                  <div
                    key={stage.id}
                    className={`rounded-xl px-2.5 py-2 text-[11px] border transition-colors ${
                      done
                        ? 'bg-[#D9F2E5]/70 dark:bg-[#183029] border-[#B2E1CA] dark:border-[#2A5344] text-[#1D5C3E] dark:text-[#9FE2C0]'
                        : active
                        ? 'bg-[#E9DFF8] dark:bg-[#2D2340] border-[#9674C4] text-[#252638] dark:text-[#F1F2F8] font-medium'
                        : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    <div className="font-mono text-[10px] opacity-75">{String(stage.step).padStart(2, '0')}</div>
                    <div className="leading-tight mt-0.5">{stage.label}</div>
                  </div>
                );
              })}
            </div>

            {activeJob?.errorMessage && (
              <div className="rounded-xl bg-[#F8DFE7] dark:bg-[#36202A] border border-[#EABCCB] dark:border-[#5D3345] p-3 text-xs text-[#7D2440] dark:text-[#F3B0C4] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{activeJob.errorMessage}</span>
              </div>
            )}
          </section>

          {/* Step A: Extraction & Structural Chapter Mapping (0 Gemini Requests) */}
          <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <FileSearch className="w-4 h-4 text-[#9674C4]" />
                  <span>Etapa A · Extração de páginas e mapeamento de capítulos</span>
                </h3>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-1">
                  Lê o PDF página por página no servidor, verifica total real de páginas, detecta páginas digitalizadas (OCR) e cria assinatura SHA-256 sem consumir chamadas do Gemini.
                </p>
              </div>
              {extracted && (
                <span className="text-xs font-mono font-medium text-[#2A7B55] dark:text-[#8BE0B5]">
                  {extracted.totalPages} págs. extraídas
                </span>
              )}
            </div>

            {needsDriveReconnect && !extracted && (
              <div className="rounded-xl bg-[#F5E8BB]/60 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                <span>Reconecte o Google Drive para baixar e extrair o texto deste documento.</span>
                <button
                  type="button"
                  onClick={() => connectDriveAccount()}
                  className="px-3 py-1.5 rounded-lg bg-[#9674C4] text-white font-medium"
                >
                  Conectar Google Drive
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={extracting || needsDriveReconnect}
                onClick={handleExtract}
                className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center gap-2 disabled:opacity-40"
              >
                {extracting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Layers className="w-4 h-4" />
                )}
                <span>
                  {extracting
                    ? 'Extraindo páginas e capítulos...'
                    : extracted
                    ? 'Reextrair páginas do PDF'
                    : 'Extrair conteúdo do PDF (0 créditos IA)'}
                </span>
              </button>

              {extracted && (
                <span className="text-[11px] font-mono text-[#697386] dark:text-[#A1A8BD]">
                  SHA-256: {extracted.sha256Fingerprint.slice(0, 12)}…
                </span>
              )}
            </div>

            {loadingExtracted && (
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Verificando extração salva no IndexedDB...
              </p>
            )}

            {extracted && extracted.extractionWarnings.length > 0 && (
              <div className="rounded-xl bg-[#F5E8BB]/60 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] p-3.5 space-y-1 text-xs">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Avisos de integridade da extração</span>
                </div>
                {extracted.extractionWarnings.map((w, i) => (
                  <p key={i} className="leading-relaxed">
                    {w}
                  </p>
                ))}
              </div>
            )}
          </section>

          {/* Step B: Select Chapters or Page Range + Live Token Estimate */}
          {extracted && (
            <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold">
                  Etapa B · Escolher escopo incremental (sem truncamento silencioso)
                </h3>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                  Processe capítulos específicos ou intervalos de páginas para manter fidelidade integral às referências legais, tabelas e exceções.
                </p>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-[#ECEEF5] dark:bg-[#222536] text-xs">
                {(
                  [
                    { id: 'capitulos', label: `Capítulos (${extracted.chapters.length})` },
                    { id: 'paginas', label: 'Intervalo de páginas' },
                    { id: 'completo', label: 'Documento completo' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSelectionMode(mode.id)}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                      selectionMode === mode.id
                        ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                        : 'text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {selectionMode === 'capitulos' && (
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {extracted.chapters.map((ch) => {
                    const checked = selectedChapterIds.includes(ch.id);
                    return (
                      <label
                        key={ch.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer text-xs transition-colors ${
                          checked
                            ? 'bg-[#E9DFF8]/50 dark:bg-[#2D2340] border-[#9674C4]'
                            : 'bg-[#F8F9FC] dark:bg-[#12131C] border-[#E5E7F0] dark:border-[#2C3044]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChapter(ch.id)}
                          className="mt-0.5 accent-[#9674C4]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-medium truncate">{ch.title}</div>
                          <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-0.5 font-mono tabular-nums">
                            pp. {ch.startPage}–{ch.endPage} · {ch.charCount.toLocaleString('pt-BR')} caracteres
                          </div>
                          {ch.legalProvisions.length > 0 && (
                            <div className="text-[11px] text-[#7B58AD] dark:text-[#C5AEED] mt-1 truncate">
                              Dispositivos detectados: {ch.legalProvisions.slice(0, 5).join(', ')}
                            </div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              {selectionMode === 'paginas' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                      Página inicial (1 a {extracted.totalPages})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={extracted.totalPages}
                      value={pageStart}
                      onChange={(e) => setPageStart(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                      Página final (até {extracted.totalPages})
                    </label>
                    <input
                      type="number"
                      min={pageStart}
                      max={extracted.totalPages}
                      value={pageEnd}
                      onChange={(e) =>
                        setPageEnd(
                          Math.min(extracted.totalPages, Math.max(pageStart, Number(e.target.value) || pageStart))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              )}

              {/* Live Cost & Token Consumption Estimate */}
              <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Intervalo</div>
                  <div className="font-mono font-semibold mt-0.5 tabular-nums">
                    {selectionSummary.rangeLabel}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Páginas</div>
                  <div className="font-mono font-semibold mt-0.5 tabular-nums">
                    {selectionSummary.pageCount}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Tokens estimados</div>
                  <div className="font-mono font-semibold mt-0.5 tabular-nums">
                    ~{selectionSummary.estimatedTokens.toLocaleString('pt-BR')}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Saldo diário IA</div>
                  <div className="font-mono font-semibold mt-0.5 tabular-nums">
                    {remainingAiRequests}/{state.settings.aiDailyRequestLimit}
                  </div>
                </div>
              </div>

              {selectionSummary.exceedsSafeLimit && (
                <div className="rounded-xl bg-[#F8DFE7] dark:bg-[#36202A] border border-[#EABCCB] dark:border-[#5D3345] p-3 text-xs text-[#7D2440] dark:text-[#F3B0C4]">
                  O trecho selecionado ultrapassa {MAX_SAFE_CHARS.toLocaleString('pt-BR')} caracteres. Para nunca truncar o conteúdo-fonte, selecione menos capítulos ou um bloco menor de páginas.
                </div>
              )}

              {/* Opt-in Gemini Authorization Gate */}
              {!state.settings.aiEnabled ? (
                <div className="rounded-xl bg-[#E9DFF8]/60 dark:bg-[#2D2340] border border-[#9674C4]/40 p-4 space-y-2.5 text-xs">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
                    <span>Geração com Gemini desativada por padrão</span>
                  </div>
                  <p className="text-[#4A5268] dark:text-[#C8CEE0] leading-relaxed">
                    Para proteger seu controle de consumo, o envio deste trecho selecionado ao Gemini exige autorização explícita. O resultado fica em cache por assinatura SHA-256 e é sempre rotulado como <strong>Aguardando auditoria</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => updateSettings({ aiEnabled: true })}
                    className="px-3.5 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white font-medium"
                  >
                    Autorizar processamento com Gemini (sob demanda)
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={
                      generating ||
                      selectionSummary.pageCount === 0 ||
                      selectionSummary.exceedsSafeLimit ||
                      remainingAiRequests <= 0
                    }
                    onClick={handleGenerate}
                    className="w-full py-3 px-4 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    {generating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>
                      {generating
                        ? 'Gerando aula em 7 estágios, questões Cebraspe e flashcards...'
                        : `Gerar aula real (${selectionSummary.rangeLabel}) · 1 requisição IA`}
                    </span>
                  </button>
                  <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                    Integridade garantida: todas as aulas, questões de prática e flashcards gerados mantêm referência rastreável ao arquivo e páginas de origem e entram como "Aguardando auditoria".
                  </p>
                </div>
              )}

              {createdLessonId && (
                <div className="rounded-xl bg-[#D9F2E5] dark:bg-[#183029] border border-[#B2E1CA] dark:border-[#2A5344] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#1D5C3E] dark:text-[#9FE2C0]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Aula real pronta nos 7 estágios de estudo!</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openLesson(createdLessonId, 'panorama');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#2A7B55] hover:bg-[#226646] text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Estudar aula agora</span>
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Already Generated Lessons Traceability */}
          {(doc.generatedLessonIds?.length ?? 0) > 0 && (
            <section className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2.5">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#9674C4]" />
                <span>Aulas já geradas a partir deste documento ({doc.generatedLessonIds!.length})</span>
              </div>
              <div className="space-y-2">
                {doc.generatedLessonIds!.map((lid) => {
                  const lesson = state.lessons.find((l) => l.id === lid);
                  if (!lesson) return null;
                  return (
                    <div
                      key={lid}
                      className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate">{lesson.title}</p>
                        <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                          {lesson.sourcePageRange ?? doc.pageReference} · {lesson.questionIds.length} questões · {lesson.flashcardIds.length} flashcards
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          openLesson(lesson.id, 'panorama');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#E9DFF8] dark:bg-[#2D2340] text-[#252638] dark:text-[#F1F2F8] font-medium shrink-0"
                      >
                        Abrir
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
