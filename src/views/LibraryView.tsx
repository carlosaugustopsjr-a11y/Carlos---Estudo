import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  History,
  Info,
  Layers,
  Loader2,
  LogOut,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  WifiOff,
} from 'lucide-react';
import {
  DocumentProcessorDrawer,
  PIPELINE_STAGES,
} from '../components/DocumentProcessorDrawer';
import { useStudy } from '../context/StudyContext';
import type {
  DocumentCategory,
  LibraryDocument,
  ProcessingPipelineStage,
} from '../types/study';
import {
  AUTHORIZED_DRIVE_FOLDER_ID,
  AUTHORIZED_DRIVE_FOLDER_URL,
} from '../utils/googleDriveAuth';
import { getPdfArrayBuffer } from '../utils/storage';

const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  material_curso: 'Material de curso',
  legislacao_oficial: 'Legislação oficial',
  edital: 'Edital / Programa',
  prova_anterior: 'Prova anterior',
  gabarito: 'Gabarito',
  outro_documento: 'Outro documento',
};

const STAGE_LABEL_MAP: Record<ProcessingPipelineStage, string> = Object.fromEntries(
  PIPELINE_STAGES.map((s) => [s.id, s.label])
) as Record<ProcessingPipelineStage, string>;

function formatFileSize(bytes?: number): string {
  if (!bytes) return '—';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDateTimePt(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const LibraryView: React.FC = () => {
  const {
    state,
    todayKey,
    driveUser,
    driveRememberedEmail,
    driveConnected,
    driveAuthLoading,
    driveSyncing,
    driveAuthError,
    connectDriveAccount,
    disconnectDriveAccount,
    syncGoogleDriveFolder,
    uploadLocalPdf,
    removeLibraryDocument,
    removeProcessingJob,
    updateSettings,
    openLesson,
    openPdfDocument,
    setActiveSection,
    pushToast,
    offlineMode,
    cloudSyncStatus,
    lastCloudSyncAt,
    driveCloudCacheStats,
    localPcCacheStats,
    syncNowToDriveCloud,
    clearUnusedPcCaches,
    offlineSubjectPacks,
    downloadingSubjectId,
    downloadProgressLabel,
    downloadSubjectOffline,
    removeSubjectOffline,
    batchExtractState,
    extractAndPrepareAllDriveDocuments,
    cancelBatchExtractAll,
  } = useStudy();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const autoSyncedRef = useRef(false);

  // Local Upload Form state
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(state.subjects[0]?.id ?? 'regimento-interno');
  const [documentCategory, setDocumentCategory] = useState<DocumentCategory>('material_curso');
  const [pageReference, setPageReference] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);

  // Explorer Filters, Search, Sort & Folder Accordion state
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('todas');
  const [categoryFilter, setCategoryFilter] = useState<string>('todas');
  const [stageFilter, setStageFilter] = useState<string>('todos');
  const [sourceFilter, setSourceFilter] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'prioridade' | 'nome' | 'recentes' | 'tamanho' | 'estagio'>(
    'prioridade'
  );
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [showSyncHistory, setShowSyncHistory] = useState(false);
  const [showCloudGuide, setShowCloudGuide] = useState(false);

  // Processing Drawer state
  const [processingDocId, setProcessingDocId] = useState<string | null>(null);

  // Optional auto-sync on Biblioteca open if user explicitly enabled it & session is connected
  useEffect(() => {
    if (
      state.settings.driveAutoSyncOnOpen &&
      driveConnected &&
      !driveSyncing &&
      !autoSyncedRef.current
    ) {
      autoSyncedRef.current = true;
      syncGoogleDriveFolder();
    }
  }, [state.settings.driveAutoSyncOnOpen, driveConnected, driveSyncing, syncGoogleDriveFolder]);

  const sortedSubjects = useMemo(
    () => [...state.subjects].sort((a, b) => a.priority - b.priority),
    [state.subjects]
  );

  // Real study documents (excluding the Phase 1 Drive placeholder reference)
  const realDocs = useMemo(
    () => state.libraryDocuments.filter((d) => d.sourceType !== 'google_drive_referencia'),
    [state.libraryDocuments]
  );

  // First Real Study Mission: prioritize first available Regimento Interno PDF
  const firstRegimentoDoc = useMemo(() => {
    const riDocs = realDocs.filter(
      (d) =>
        d.subjectId === 'regimento-interno' &&
        d.syncState !== 'removido_origem' &&
        (d.mimeType === 'application/pdf' || d.fileName.toLowerCase().endsWith('.pdf'))
    );
    return riDocs[0] ?? null;
  }, [realDocs]);

  // Subject cards telemetry
  const subjectCardsData = useMemo(() => {
    return sortedSubjects.map((subject) => {
      const docs = realDocs.filter((d) => d.subjectId === subject.id);
      const verifiedPages = docs.reduce((acc, d) => acc + (d.pageCount ?? 0), 0);
      const hasVerifiedPages = docs.some((d) => typeof d.pageCount === 'number' && d.pageCount > 0);
      const processedCount = docs.filter(
        (d) =>
          d.pipelineStage === 'disponivel_estudo' ||
          d.pipelineStage === 'aguardando_auditoria' ||
          d.processingStatus === 'pronto_para_estudo'
      ).length;
      const awaitingCount = docs.length - processedCount;
      const generatedLessons = state.lessons.filter(
        (l) => l.subjectId === subject.id && l.origin !== 'demonstracao'
      ).length;

      const subjectAudits = state.auditItems.filter((a) => a.subjectId === subject.id);
      const auditedCount = subjectAudits.filter((a) => a.coverageStatus === 'Auditado').length;
      const auditedCoveragePct =
        subjectAudits.length > 0 ? Math.round((auditedCount / subjectAudits.length) * 100) : 0;

      const hasModifiedOrRemoved = docs.some(
        (d) => d.syncState === 'modificado' || d.syncState === 'removido_origem'
      );
      const hasDriveDocs = docs.some((d) => d.sourceType === 'google_drive');
      const syncStatusLabel = hasModifiedOrRemoved
        ? 'Reauditoria pendente'
        : hasDriveDocs
        ? 'Sincronizado Drive'
        : docs.length > 0
        ? 'Somente local'
        : driveConnected
        ? 'Pasta vazia'
        : 'Aguardando Drive';

      return {
        subject,
        docsCount: docs.length,
        verifiedPages,
        hasVerifiedPages,
        awaitingCount,
        processedCount,
        generatedLessons,
        auditedCoveragePct,
        syncStatusLabel,
        hasModifiedOrRemoved,
      };
    });
  }, [sortedSubjects, realDocs, state.lessons, state.auditItems, driveConnected]);

  // Filtered & sorted documents for the explorer
  const filteredDocs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const subjectPriorityMap = new Map(sortedSubjects.map((s) => [s.id, s.priority]));
    const stageOrderMap = new Map(PIPELINE_STAGES.map((s, idx) => [s.id, idx]));

    const filtered = realDocs.filter((doc) => {
      if (selectedSubjectFilter !== 'todas' && doc.subjectId !== selectedSubjectFilter) {
        return false;
      }
      if (categoryFilter !== 'todas' && (doc.documentCategory ?? 'outro_documento') !== categoryFilter) {
        return false;
      }
      if (stageFilter !== 'todos' && (doc.pipelineStage ?? 'documento_identificado') !== stageFilter) {
        return false;
      }
      if (sourceFilter === 'drive' && doc.sourceType !== 'google_drive') return false;
      if (sourceFilter === 'local' && doc.sourceType !== 'upload_local') return false;

      if (query) {
        const hay = `${doc.title} ${doc.fileName} ${doc.folderPath ?? ''} ${doc.notes}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'nome') return a.fileName.localeCompare(b.fileName, 'pt-BR');
      if (sortBy === 'recentes') {
        return (b.driveModifiedTime ?? b.uploadedAt).localeCompare(
          a.driveModifiedTime ?? a.uploadedAt
        );
      }
      if (sortBy === 'tamanho') return (b.fileSizeBytes ?? 0) - (a.fileSizeBytes ?? 0);
      if (sortBy === 'estagio') {
        return (
          (stageOrderMap.get(b.pipelineStage ?? 'documento_identificado') ?? 0) -
          (stageOrderMap.get(a.pipelineStage ?? 'documento_identificado') ?? 0)
        );
      }
      const pA = subjectPriorityMap.get(a.subjectId) ?? 99;
      const pB = subjectPriorityMap.get(b.subjectId) ?? 99;
      if (pA !== pB) return pA - pB;
      return a.fileName.localeCompare(b.fileName, 'pt-BR');
    });
  }, [
    realDocs,
    selectedSubjectFilter,
    categoryFilter,
    stageFilter,
    sourceFilter,
    searchQuery,
    sortBy,
    sortedSubjects,
  ]);

  // Group filtered docs by folder path
  const groupedByFolder = useMemo(() => {
    const map = new Map<string, LibraryDocument[]>();
    for (const doc of filteredDocs) {
      const folder = doc.folderPath || 'Sem subpasta';
      const arr = map.get(folder) ?? [];
      arr.push(doc);
      map.set(folder, arr);
    }
    return Array.from(map.entries());
  }, [filteredDocs]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (file && !title) {
      setTitle(file.name.replace(/\.pdf$/i, ''));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    try {
      const createdId = await uploadLocalPdf({
        file: selectedFile,
        subjectId,
        title: title || selectedFile.name,
        pageReference,
        notes,
        documentCategory,
      });
      setSelectedFile(null);
      setTitle('');
      setPageReference('');
      setNotes('');
      setShowUploadPanel(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setProcessingDocId(createdId);
    } catch {
      pushToast({
        title: 'Erro ao salvar PDF localmente',
        description: 'Verifique se o navegador permite armazenamento IndexedDB.',
        tone: 'pink',
      });
    } finally {
      setUploading(false);
    }
  };

  const handlePreviewDocument = async (doc: LibraryDocument) => {
    if (doc.sourceType === 'upload_local') {
      const localBuffer = await getPdfArrayBuffer(doc.id);
      if (!localBuffer) {
        pushToast({
          title: 'PDF local indisponível',
          description: 'O binário local não foi encontrado no IndexedDB.',
          tone: 'gold',
        });
        return;
      }
    }

    openPdfDocument({
      documentId: doc.id,
      driveFileId: doc.driveFileId,
      fileName: doc.fileName,
      pageNumber: 1,
      subjectId: doc.subjectId,
      sourceKind: 'pdf_curso',
      externalUrl: doc.driveWebViewLink,
    });
  };

  const processingDoc = processingDocId
    ? state.libraryDocuments.find((d) => d.id === processingDocId) ?? null
    : null;

  const usedAiToday =
    state.settings.aiLastUsageDate === todayKey ? state.settings.aiRequestsUsedToday : 0;
  const tokensToday =
    state.settings.aiLastUsageDate === todayKey
      ? state.settings.aiTokensEstimatedToday ?? 0
      : 0;
  const syncHistory = state.driveSyncHistory ?? [];
  const processingQueue = state.processingQueue ?? [];

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Biblioteca Inteligente de Materiais
          </h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Sincronização segura somente leitura com o Google Drive, reconhecimento automático das 12 disciplinas e fila de processamento incremental.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUploadPanel((v) => !v)}
          className="px-4 py-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] hover:border-[#9674C4] text-xs font-medium inline-flex items-center gap-2"
        >
          <Upload className="w-4 h-4 text-[#9674C4]" />
          <span>{showUploadPanel ? 'Ocultar envio local' : 'Enviar PDF local (offline)'}</span>
        </button>
      </div>

      {/* 1. SECURE GOOGLE DRIVE CONNECTION PANEL */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
              {driveConnected ? (
                <Cloud className="w-4 h-4 text-[#2A7B55] dark:text-[#7AD9A8]" />
              ) : (
                <CloudOff className="w-4 h-4" />
              )}
              <span>
                Google Drive · Somente leitura · Pasta autorizada{' '}
                <span className="font-mono">{AUTHORIZED_DRIVE_FOLDER_ID}</span>
              </span>
            </div>

            <h2 className="text-base font-semibold">
              {driveConnected
                ? `Conectado como ${driveUser?.email ?? state.settings.driveConnectedEmail ?? 'Conta Google'}`
                : driveRememberedEmail
                ? `Sessão pausada (${driveRememberedEmail}) · Reconecte para sincronizar`
                : 'Conecte sua conta Google para ler sua biblioteca de estudos'}
            </h2>

            <p className="text-xs sm:text-sm text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
              Solicita exclusivamente permissão <strong>somente leitura</strong>. Nenhum arquivo do seu Drive é renomeado, movido, editado ou excluído, e nenhum token de acesso é gravado em armazenamento local do navegador.
            </p>
          </div>

          {/* Primary Google Drive Connect / Sync Controls */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!driveConnected ? (
              <button
                type="button"
                disabled={driveAuthLoading}
                onClick={connectDriveAccount}
                className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white dark:bg-[#12131C] border border-[#D4D8E6] dark:border-[#3A405A] hover:border-[#9674C4] shadow-xs text-sm font-medium text-[#252638] dark:text-[#F1F2F8] transition-colors disabled:opacity-50"
              >
                {driveAuthLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#9674C4]" />
                ) : (
                  <svg
                    viewBox="0 0 48 48"
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                )}
                <span>
                  {driveAuthLoading
                    ? 'Conectando...'
                    : driveRememberedEmail
                    ? 'Reconectar Google Drive'
                    : 'Conectar Google Drive'}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={driveSyncing}
                  onClick={() => syncGoogleDriveFolder()}
                  className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${driveSyncing ? 'animate-spin' : ''}`} />
                  <span>{driveSyncing ? 'Sincronizando pasta...' : 'Sincronizar agora'}</span>
                </button>
                <button
                  type="button"
                  onClick={disconnectDriveAccount}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#B54768] text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Desconectar</span>
                </button>
              </>
            )}
          </div>
        </div>

        {driveAuthError && (
          <div className="rounded-xl bg-[#F8DFE7] dark:bg-[#36202A] border border-[#EABCCB] dark:border-[#5D3345] px-4 py-3 text-xs text-[#7D2440] dark:text-[#F3B0C4] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{driveAuthError}</span>
          </div>
        )}

        {/* Cloud Cache in Google Drive & Local PC Footprint Strip */}
        <div className="rounded-xl bg-[#E9DFF8]/45 dark:bg-[#231D33] border border-[#D8C6F2] dark:border-[#3E3159] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#5E3E8C] dark:text-[#D5C2F5]">
              <Cloud className="w-4 h-4 shrink-0" />
              <span>Caches no Google Drive</span>
            </span>
            <span className="text-[#4B4D63] dark:text-[#C8CCE0]">
              {driveConnected
                ? driveCloudCacheStats
                  ? `${driveCloudCacheStats.folderName} · ${driveCloudCacheStats.fileCount} arquivo(s) de cache · ${formatFileSize(driveCloudCacheStats.totalBytes)}`
                  : 'Pasta Câmara Quest 2027 — Cache e Dados pronta na sua conta'
                : 'Conecte o Drive para salvar caches e dados na sua nuvem (sem ocupar espaço do PC)'}
            </span>
            {lastCloudSyncAt && driveConnected && (
              <span className="text-[11px] font-mono text-[#697386] dark:text-[#A1A8BD]">
                · Salvo {formatDateTimePt(lastCloudSyncAt)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] text-[11px] font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD]"
              title="Armazenamento local neste computador (apenas disciplinas baixadas offline ou uploads manuais)"
            >
              <HardDrive className="w-3.5 h-3.5 text-[#7B58AD] dark:text-[#C5AEED]" />
              <span>
                PC: {formatFileSize(localPcCacheStats.totalBytes)} ({Object.keys(offlineSubjectPacks).length}{' '}
                {Object.keys(offlineSubjectPacks).length === 1 ? 'disciplina offline' : 'disciplinas offline'})
              </span>
            </span>

            {driveConnected && !offlineMode && (
              <button
                type="button"
                disabled={cloudSyncStatus === 'syncing'}
                onClick={() => syncNowToDriveCloud()}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1A1C28] border border-[#D8C6F2] dark:border-[#493A6B] hover:border-[#9674C4] text-[11px] font-medium text-[#5E3E8C] dark:text-[#D5C2F5] inline-flex items-center gap-1 disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                <span>{cloudSyncStatus === 'syncing' ? 'Salvando...' : 'Salvar no Drive'}</span>
              </button>
            )}

            {localPcCacheStats.totalBytes > 0 && (
              <button
                type="button"
                onClick={() => clearUnusedPcCaches()}
                title="Remove caches temporários do computador mantendo intactas as disciplinas baixadas para estudo offline"
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#B54768] text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD] hover:text-[#9E3254] dark:hover:text-[#F09EB6] inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Limpar cache temporário do PC</span>
              </button>
            )}
          </div>
        </div>

        {/* Authorized folder URL, Auto-sync option & utility drawers */}
        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <a
              href={AUTHORIZED_DRIVE_FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
            >
              <span>Abrir pasta no Google Drive</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <span className="text-[#C8CEE0] dark:text-[#3A405A]">|</span>
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#697386] dark:text-[#A1A8BD]">
              <input
                type="checkbox"
                checked={state.settings.driveAutoSyncOnOpen !== false}
                onChange={(e) =>
                  updateSettings({ driveAutoSyncOnOpen: e.target.checked })
                }
                className="accent-[#9674C4]"
              />
              <span>Sincronização automática com o Drive sempre ativa</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowSyncHistory((v) => !v)}
              className="inline-flex items-center gap-1 text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-[#F1F2F8]"
            >
              <History className="w-3.5 h-3.5" />
              <span>Histórico ({syncHistory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCloudGuide((v) => !v)}
              className="inline-flex items-center gap-1 text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-[#F1F2F8]"
            >
              <Info className="w-3.5 h-3.5" />
              <span>Configuração Google Cloud</span>
            </button>
          </div>
        </div>

        {/* Sync History Drawer */}
        {showSyncHistory && (
          <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2.5">
            <h3 className="text-xs font-semibold">Histórico de sincronizações</h3>
            {syncHistory.length === 0 ? (
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Nenhuma sincronização realizada ainda. Conecte sua conta Google Drive para executar a primeira varredura incremental.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {syncHistory.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono text-[11px] text-[#697386] dark:text-[#A1A8BD] mr-2">
                        {formatDateTimePt(log.timestamp)}
                      </span>
                      <span className="font-medium">{log.message}</span>
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        log.status === 'sucesso'
                          ? 'text-[#2A7B55] dark:text-[#7AD9A8]'
                          : 'text-[#B54768]'
                      }`}
                    >
                      {log.status === 'sucesso' ? 'Concluída' : 'Erro'} · {log.accountEmail}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Google Cloud Setup Instructions */}
        {showCloudGuide && (
          <div className="rounded-xl bg-[#DCEBFA]/55 dark:bg-[#172436] border border-[#BFD8F3] dark:border-[#293F5E] p-4 space-y-2 text-xs leading-relaxed">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#34659C] dark:text-[#8FBCEF]" />
              <span>Configuração Google Cloud & Privacidade (sem ativar cobrança)</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-[#3B4459] dark:text-[#C8CEE0]">
              <li>
                Projeto vinculado: <span className="font-mono">gen-lang-client-0920083251</span> (Google Drive API habilitada em modo gratuito, sem ativação de faturamento pago).
              </li>
              <li>
                Escopo mínimo configurado: <span className="font-mono">drive.readonly</span> — permite somente listar subpastas e ler PDFs/documentos autorizados.
              </li>
              <li>
                Para conectar, utilize a conta Google que possui acesso de leitura à pasta <span className="font-mono">{AUTHORIZED_DRIVE_FOLDER_ID}</span>. Se o navegador exibir aviso de aplicativo em teste, adicione seu e-mail em <em>Google Cloud Console → APIs e Serviços → Tela de permissão OAuth → Usuários de teste</em>.
              </li>
              <li>
                Credenciais do servidor (<span className="font-mono">GEMINI_API_KEY</span>) nunca são expostas no navegador; o token temporário do Google Drive permanece exclusivamente na memória da aba ativa e é enviado ao servidor via cabeçalho <span className="font-mono">Authorization: Bearer</span>.
              </li>
            </ul>
          </div>
        )}
      </section>

      {/* 1.5. ONE-CLICK COMPLETE CONTENT PREPARATION (ZERO OMISSIONS, ZERO API COST) */}
      {(() => {
        const allPdfDocs = realDocs.filter(
          (d) =>
            d.syncState !== 'removido_origem' &&
            (d.mimeType === 'application/pdf' || d.fileName.toLowerCase().endsWith('.pdf'))
        );
        const readyPdfDocs = allPdfDocs.filter(
          (d) => d.generatedLessonIds && d.generatedLessonIds.length > 0
        );
        const pendingPdfCount = allPdfDocs.length - readyPdfDocs.length;
        const pctReady =
          allPdfDocs.length > 0 ? Math.round((readyPdfDocs.length / allPdfDocs.length) * 100) : 0;

        return (
          <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#D4C3F0] dark:border-[#3D3158] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                  <Layers className="w-4 h-4" />
                  <span>Cobertura integral dos seus PDFs do Google Drive</span>
                </div>
                <h3 className="text-sm font-semibold">
                  {allPdfDocs.length === 0
                    ? 'Sincronize sua pasta do Google Drive para extrair todos os seus PDFs'
                    : pendingPdfCount === 0
                    ? `Tudo pronto: ${readyPdfDocs.length} de ${allPdfDocs.length} PDF(s) extraídos e transformados em aulas!`
                    : `${readyPdfDocs.length} de ${allPdfDocs.length} PDF(s) prontos · ${pendingPdfCount} aguardando extração integral`}
                </h3>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
                  {allPdfDocs.length === 0
                    ? 'Os PDFs ficam privados no seu Google Drive. Assim que o Drive sincronizar acima, clique em preparar tudo para extrair 100% das páginas sem cortes e sem custo de API.'
                    : 'A extração integral lê 100% das páginas de cada PDF no navegador, gera aulas completas com capítulos, referências clicáveis, flashcards e salva tudo no cache do seu Google Drive (custo R$ 0).'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {batchExtractState.running ? (
                  <button
                    type="button"
                    onClick={cancelBatchExtractAll}
                    className="px-4 py-2.5 rounded-xl bg-[#F8DFE7] dark:bg-[#36202A] border border-[#EABCCB] dark:border-[#5D3345] text-[#7D2440] dark:text-[#F3B0C4] text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Pausar preparação</span>
                  </button>
                ) : allPdfDocs.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => void connectDriveAccount()}
                    disabled={driveAuthLoading}
                    className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sincronizar pasta do Drive</span>
                  </button>
                ) : pendingPdfCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => void extractAndPrepareAllDriveDocuments()}
                    className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Extrair e preparar todos ({pendingPdfCount} PDFs)</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D9F2E5] dark:bg-[#183029] text-[#1D5C3E] dark:text-[#98E2BD] text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>100% extraído ({pctReady}%)</span>
                  </span>
                )}
              </div>
            </div>

            {batchExtractState.running && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                  <span className="truncate pr-3">
                    Extraindo {batchExtractState.currentIndex} de {batchExtractState.total}:{' '}
                    <strong>{batchExtractState.currentFileName}</strong>
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {Math.round(
                      (batchExtractState.currentIndex / Math.max(1, batchExtractState.total)) * 100
                    )}
                    %
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
                  <div
                    className="h-full bg-[#9674C4] transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        (batchExtractState.currentIndex / Math.max(1, batchExtractState.total)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </section>
        );
      })()}

      {/* 2. FIRST REAL STUDY MISSION (REGIMENTO INTERNO PRIORITY) + API CONSUMPTION BAR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 rounded-2xl bg-[#E9DFF8]/55 dark:bg-[#241E33] border border-[#D4C3F0] dark:border-[#3D3158] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
              Primeira Missão Real · Prioridade 01 (Regimento Interno)
            </div>
            {firstRegimentoDoc ? (
              <>
                <h3 className="text-sm font-semibold">{firstRegimentoDoc.title}</h3>
                <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                  {firstRegimentoDoc.pageCount
                    ? `${firstRegimentoDoc.pageCount} páginas verificadas · Pronto para escolher capítulos e gerar sua 1ª aula real em 7 estágios.`
                    : `Documento identificado (${firstRegimentoDoc.fileName}). Extraia as páginas primeiro e depois gere a 1ª aula real no método Cebraspe.`}
                </p>
              </>
            ) : (
              <>
                <h3 className="text-sm font-semibold">
                  Aguardando o primeiro PDF de Regimento Interno
                </h3>
                <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                  Conecte sua conta Google Drive acima (ou envie um PDF local de Regimento Interno) para desbloquear a geração da sua primeira aula real baseada no documento oficial.
                </p>
              </>
            )}
          </div>

          {firstRegimentoDoc ? (
            <button
              type="button"
              onClick={() => setProcessingDocId(firstRegimentoDoc.id)}
              className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center gap-2 shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Preparar 1ª Aula Real</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowUploadPanel(true)}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#D4C3F0] dark:border-[#3D3158] text-xs font-medium shrink-0"
            >
              Enviar PDF de Regimento
            </button>
          )}
        </section>

        {/* API Consumption Controls Summary */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#9674C4]" />
              <span>Controle de consumo Gemini</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveSection('configuracoes')}
              className="text-[11px] font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
            >
              Ajustar limites
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] p-2.5">
              <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Status</div>
              <div className="font-semibold mt-0.5">
                {state.settings.aiEnabled ? 'Autorizado' : 'Desativado'}
              </div>
            </div>
            <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] p-2.5">
              <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Hoje</div>
              <div className="font-mono font-semibold mt-0.5 tabular-nums">
                {usedAiToday}/{state.settings.aiDailyRequestLimit}
              </div>
            </div>
            <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] p-2.5">
              <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Tokens est.</div>
              <div className="font-mono font-semibold mt-0.5 tabular-nums">
                ~{tokensToday.toLocaleString('pt-BR')}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
            Sem processamento em lote · Cache por SHA-256 ativo · Interrupção automática no limite diário.
          </p>
        </section>
      </div>

      {/* Optional Collapsible Local PDF Upload Panel */}
      {showUploadPanel && (
        <form
          onSubmit={handleUploadSubmit}
          className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold">Enviar PDF local (armazenamento offline IndexedDB)</h2>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
              Ideal para trabalhar offline ou adicionar legislações e provas complementares ao catálogo do Google Drive.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                Arquivo PDF
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                required
                className="block w-full text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[#E9DFF8] file:text-[#252638] dark:file:bg-[#2D2340] dark:file:text-[#F1F2F8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                Título do material
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: RICD Atualizado — Aula 01"
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                Disciplina
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
              >
                {sortedSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code}. {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                Tipo de documento
              </label>
              <select
                value={documentCategory}
                onChange={(e) => setDocumentCategory(e.target.value as DocumentCategory)}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                Referência inicial (opcional)
              </label>
              <input
                type="text"
                value={pageReference}
                onChange={(e) => setPageReference(e.target.value)}
                placeholder="Verificada automaticamente ao extrair"
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                Observações
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex.: PDF oficial atualizado"
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="py-2.5 px-4 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Salvando...' : 'Adicionar e abrir processamento'}</span>
            </button>
          </div>
        </form>
      )}

      {/* 3. PREMIUM SUBJECT LIBRARY CARDS (12 SUBJECTS) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Biblioteca por disciplina (12 frentes)</h2>
          {selectedSubjectFilter !== 'todas' && (
            <button
              type="button"
              onClick={() => setSelectedSubjectFilter('todas')}
              className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
            >
              Mostrar todas as disciplinas
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {subjectCardsData.map((card) => {
            const isSelected = selectedSubjectFilter === card.subject.id;
            const offlinePack = offlineSubjectPacks[card.subject.id];
            const isDownloadingThis = downloadingSubjectId === card.subject.id;
            const isDownloadingAny = Boolean(downloadingSubjectId);
            return (
              <div
                key={card.subject.id}
                role="button"
                tabIndex={0}
                onClick={() =>
                  setSelectedSubjectFilter(isSelected ? 'todas' : card.subject.id)
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedSubjectFilter(isSelected ? 'todas' : card.subject.id);
                  }
                }}
                className={`text-left rounded-2xl p-4 border transition-colors space-y-3 cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#E9DFF8]/60 dark:bg-[#2D2340] border-[#9674C4]'
                    : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]/60'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-[#7B58AD] dark:text-[#C5AEED] tabular-nums">
                        Prioridade {card.subject.code}
                      </div>
                      <h3 className="text-sm font-semibold truncate mt-0.5">
                        {card.subject.name}
                      </h3>
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        card.hasModifiedOrRemoved
                          ? 'text-[#B54768]'
                          : card.docsCount > 0
                          ? 'text-[#2A7B55] dark:text-[#7AD9A8]'
                          : 'text-[#697386] dark:text-[#A1A8BD]'
                      }`}
                    >
                      {card.syncStatusLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-[#E5E7F0] dark:border-[#2C3044]">
                    <div>
                      <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Docs</div>
                      <div className="font-mono font-semibold tabular-nums">{card.docsCount}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Páginas</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {card.hasVerifiedPages ? card.verifiedPages : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">Aulas reais</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {card.generatedLessons}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                    <span>
                      {card.processedCount} proc. · {card.awaitingCount} aguard.
                    </span>
                    <span className="font-mono tabular-nums">
                      Auditado: {card.auditedCoveragePct}%
                    </span>
                  </div>
                </div>

                {/* Per-subject offline download action bar */}
                <div
                  className="pt-2.5 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {isDownloadingThis ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7B58AD] dark:text-[#C5AEED] truncate">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span className="truncate">{downloadProgressLabel || 'Baixando para estudo offline...'}</span>
                    </span>
                  ) : offlinePack ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2A7B55] dark:text-[#7AD9A8] truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Offline pronto ({formatFileSize(offlinePack.totalBytes)})
                        </span>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!offlineMode && (
                          <button
                            type="button"
                            disabled={isDownloadingAny}
                            onClick={() => downloadSubjectOffline(card.subject.id)}
                            title="Atualizar pacote offline desta disciplina"
                            className="p-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-[#697386] dark:text-[#A1A8BD] hover:text-[#7B58AD] dark:hover:text-[#C5AEED] disabled:opacity-40"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeSubjectOffline(card.subject.id)}
                          title="Remover cópia offline deste computador (não apaga do Google Drive)"
                          className="p-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#B54768] text-[#697386] dark:text-[#A1A8BD] hover:text-[#9E3254] dark:hover:text-[#F09EB6]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="text-[11px] text-[#697386] dark:text-[#A1A8BD] truncate">
                        {offlineMode ? 'Indisponível offline' : 'Somente na nuvem (Drive)'}
                      </span>
                      <button
                        type="button"
                        disabled={offlineMode || isDownloadingAny}
                        onClick={() => downloadSubjectOffline(card.subject.id)}
                        title={
                          offlineMode
                            ? 'Saia do modo offline para baixar esta disciplina'
                            : 'Baixar aulas, textos extraídos e PDFs desta disciplina para estudar offline'
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] hover:text-[#7B58AD] dark:hover:text-[#C5AEED] text-[11px] font-medium inline-flex items-center gap-1.5 shrink-0 disabled:opacity-45"
                      >
                        {offlineMode ? (
                          <WifiOff className="w-3.5 h-3.5" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>Baixar offline</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. PERSISTENT PROCESSING QUEUE SUMMARY (WHEN NON-EMPTY) */}
      {processingQueue.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#9674C4]" />
              <span>Fila de processamento persistente ({processingQueue.length})</span>
            </h2>
            <span className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
              Retomável após interrupções
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {processingQueue.slice(0, 6).map((job) => (
              <div
                key={job.id}
                className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold truncate">{job.documentTitle}</p>
                  <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                    {STAGE_LABEL_MAP[job.stage]} · pp. {job.pageStart}–{job.pageEnd}
                    {job.actualTokensUsed > 0
                      ? ` · ~${job.actualTokensUsed.toLocaleString('pt-BR')} tokens`
                      : ''}
                  </p>
                  {job.errorMessage && (
                    <p className="text-[11px] text-[#B54768] mt-1 truncate">{job.errorMessage}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {job.generatedLessonId ? (
                    <button
                      type="button"
                      onClick={() => openLesson(job.generatedLessonId!, 'panorama')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#D9F2E5] dark:bg-[#183029] text-[#1D5C3E] dark:text-[#9FE2C0] font-medium"
                    >
                      Abrir aula
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setProcessingDocId(job.documentId)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#E9DFF8] dark:bg-[#2D2340] font-medium"
                    >
                      Retomar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeProcessingJob(job.id)}
                    aria-label="Remover item da fila"
                    className="p-1.5 rounded-lg text-[#697386] hover:text-[#B54768]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. EXPANDABLE FOLDERS, SEARCH, FILTERS, SORT & DOCUMENT EXPLORER */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#9674C4]" />
            <h2 className="text-base font-semibold">
              Explorador de pastas e documentos ({filteredDocs.length})
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <select
              aria-label="Ordenar documentos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            >
              <option value="prioridade">Ordenar: Prioridade da disciplina</option>
              <option value="nome">Ordenar: Nome original (A–Z)</option>
              <option value="recentes">Ordenar: Mais recentes</option>
              <option value="tamanho">Ordenar: Tamanho</option>
              <option value="estagio">Ordenar: Estágio de processamento</option>
            </select>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[#697386] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nome do PDF, pasta ou observação..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            />
          </div>

          <select
            aria-label="Filtrar por categoria"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          >
            <option value="todas">Todas as categorias</option>
            {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por estágio do pipeline"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          >
            <option value="todos">Todos os estágios (10)</option>
            {PIPELINE_STAGES.map((st) => (
              <option key={st.id} value={st.id}>
                {String(st.step).padStart(2, '0')}. {st.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por origem"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          >
            <option value="todas">Drive + Local</option>
            <option value="drive">Somente Google Drive</option>
            <option value="local">Somente PDFs locais</option>
          </select>
        </div>

        {/* Folder Hierarchy Results or Honest Empty State */}
        {groupedByFolder.length === 0 ? (
          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-dashed border-[#D4D8E6] dark:border-[#343952] p-8 text-center space-y-2">
            <Folder className="w-8 h-8 text-[#9674C4] mx-auto opacity-75" />
            <p className="text-sm font-semibold">
              {realDocs.length === 0
                ? 'Nenhum documento importado ainda'
                : 'Nenhum documento corresponde aos filtros atuais'}
            </p>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD] max-w-md mx-auto">
              {realDocs.length === 0
                ? 'Clique em "Conectar Google Drive" acima para varrer automaticamente sua pasta 1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI em modo somente leitura, ou envie um PDF local.'
                : 'Limpe a busca ou troque os filtros de disciplina, categoria ou estágio.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedByFolder.map(([folderPath, docs]) => {
              const isCollapsed = Boolean(collapsedFolders[folderPath]);
              return (
                <div
                  key={folderPath}
                  className="rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedFolders((prev) => ({
                        ...prev,
                        [folderPath]: !prev[folderPath],
                      }))
                    }
                    className="w-full px-4 py-3 bg-[#F8F9FC] dark:bg-[#12131C] flex items-center justify-between gap-3 text-left hover:bg-[#F1F3FA] dark:hover:bg-[#1A1D2B]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-[#697386] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#697386] shrink-0" />
                      )}
                      <Folder className="w-4 h-4 text-[#9674C4] shrink-0" />
                      <span className="text-xs font-semibold truncate">{folderPath}</span>
                    </div>
                    <span className="text-[11px] font-mono text-[#697386] dark:text-[#A1A8BD] shrink-0 tabular-nums">
                      {docs.length} arquivo(s)
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
                      {docs.map((doc) => {
                        const subj = state.subjects.find((s) => s.id === doc.subjectId);
                        const stage = doc.pipelineStage ?? 'documento_identificado';
                        const hasScanned = (doc.scannedPages?.length ?? 0) > 0;
                        const firstGeneratedLessonId = doc.generatedLessonIds?.[0];

                        return (
                          <div
                            key={doc.id}
                            className="p-4 bg-white dark:bg-[#1A1C28] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <FileText className="w-5 h-5 text-[#9674C4] shrink-0 mt-0.5" />
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-semibold truncate">{doc.fileName}</p>
                                  {doc.syncState === 'modificado' && (
                                    <span className="text-[11px] font-semibold text-[#B54768]">
                                      · Modificado no Drive (reauditar)
                                    </span>
                                  )}
                                  {doc.syncState === 'removido_origem' && (
                                    <span className="text-[11px] font-semibold text-[#B54768]">
                                      · Removido da pasta original
                                    </span>
                                  )}
                                  {doc.syncState === 'novo' && (
                                    <span className="text-[11px] font-medium text-[#2A7B55] dark:text-[#7AD9A8]">
                                      · Novo
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                                  {subj?.code}. {subj?.shortName} ·{' '}
                                  {CATEGORY_LABELS[doc.documentCategory ?? 'outro_documento']} ·{' '}
                                  {doc.pageCount ? `${doc.pageCount} págs.` : 'Páginas não verificadas'} ·{' '}
                                  {formatFileSize(doc.fileSizeBytes)}
                                </p>

                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  <span className="font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                                    Estágio: {STAGE_LABEL_MAP[stage]}
                                  </span>
                                  {hasScanned && (
                                    <span className="text-[#9A6E12] dark:text-[#F0C86B]">
                                      · {doc.scannedPages!.length} pág(s) digitalizada(s) (OCR)
                                    </span>
                                  )}
                                  {(doc.generatedLessonIds?.length ?? 0) > 0 && (
                                    <span className="text-[#2A7B55] dark:text-[#7AD9A8]">
                                      · {doc.generatedLessonIds!.length} aula(s) gerada(s)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Document Actions */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handlePreviewDocument(doc)}
                                className="px-3 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs font-medium inline-flex items-center gap-1.5"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Abrir leitor PDF</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setProcessingDocId(doc.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center gap-1.5"
                              >
                                <Layers className="w-3.5 h-3.5" />
                                <span>Processar / Aula</span>
                              </button>

                              {firstGeneratedLessonId && (
                                <button
                                  type="button"
                                  onClick={() => openLesson(firstGeneratedLessonId, 'panorama')}
                                  className="px-3 py-1.5 rounded-lg bg-[#D9F2E5] dark:bg-[#183029] text-[#1D5C3E] dark:text-[#9FE2C0] text-xs font-medium inline-flex items-center gap-1"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>Estudar</span>
                                </button>
                              )}

                              {doc.sourceType === 'upload_local' && (
                                <button
                                  type="button"
                                  onClick={() => removeLibraryDocument(doc.id)}
                                  aria-label={`Remover ${doc.fileName}`}
                                  className="p-1.5 rounded-lg text-[#697386] hover:text-[#B54768]"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Document Processing 10-Stage Drawer */}
      {processingDoc && (
        <DocumentProcessorDrawer
          document={processingDoc}
          onClose={() => setProcessingDocId(null)}
        />
      )}
    </div>
  );
};
