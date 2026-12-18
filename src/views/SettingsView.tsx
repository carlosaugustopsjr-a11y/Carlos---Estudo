import React, { useRef, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Cloud,
  Download,
  HardDrive,
  History,
  KeyRound,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { CommitmentExceptionType, FontScale } from '../types/study';
import {
  createInitialCommitmentState,
  EXCEPTION_TYPE_LABELS,
} from '../utils/commitment';
import { formatDatePtBr, formatHoursHuman } from '../utils/dateTime';
import { exportBackupJson, validateImportedBackup } from '../utils/storage';

export const SettingsView: React.FC = () => {
  const {
    state,
    todayKey,
    scheduleFeasibility,
    driveConnected,
    driveUser,
    connectDriveAccount,
    disconnectDriveAccount,
    updateSettings,
    updateCommitmentConfig,
    registerCommitmentException,
    reverseCommitmentPenalty,
    importFullState,
    resetDemoState,
    pushToast,
    offlineMode,
    toggleOfflineMode,
    cloudSyncStatus,
    driveCloudCacheStats,
    localPcCacheStats,
    syncNowToDriveCloud,
    clearUnusedPcCaches,
    offlineSubjectPacks,
  } = useStudy();

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Commitment PIN update form (never displays current PIN value)
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [pinFeedback, setPinFeedback] = useState<string | null>(null);

  // Protected exception registration form
  const [excDateKey, setExcDateKey] = useState(todayKey);
  const [excType, setExcType] = useState<CommitmentExceptionType>('doenca_emergencia');
  const [excReason, setExcReason] = useState('');
  const [excRescheduleDate, setExcRescheduleDate] = useState('');

  // Penalty reversal inline form
  const [reversingId, setReversingId] = useState<string | null>(null);
  const [reversalReason, setReversalReason] = useState('');

  const { settings } = state;
  const commitment = state.commitment ?? createInitialCommitmentState();
  const { config: commitmentConfig } = commitment;

  const usedToday =
    settings.aiLastUsageDate === todayKey ? settings.aiRequestsUsedToday : 0;
  const tokensToday =
    settings.aiLastUsageDate === todayKey ? settings.aiTokensEstimatedToday ?? 0 : 0;

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPin.trim();
    if (!/^\d{4,8}$/.test(cleaned)) {
      setPinFeedback('Informe um código numérico de 4 a 8 dígitos.');
      return;
    }
    if (cleaned !== confirmNewPin.trim()) {
      setPinFeedback('Os dois campos do novo código não coincidem.');
      return;
    }
    updateCommitmentConfig({ pinCode: cleaned });
    setNewPin('');
    setConfirmNewPin('');
    setPinFeedback('Código de compromisso atualizado com segurança.');
  };

  const handleRegisterException = (e: React.FormEvent) => {
    e.preventDefault();
    if (!excDateKey || !excReason.trim()) {
      pushToast({
        title: 'Informe a data e a justificativa da exceção',
        tone: 'gold',
      });
      return;
    }
    registerCommitmentException({
      dateKey: excDateKey,
      type: excType,
      reason: excReason.trim(),
      rescheduledToDateKey: excRescheduleDate || undefined,
    });
    setExcReason('');
    setExcRescheduleDate('');
  };

  const handleConfirmReversal = (penaltyId: string) => {
    const reason = reversalReason.trim();
    if (!reason) {
      pushToast({
        title: 'Informe o motivo da reversão',
        tone: 'gold',
      });
      return;
    }
    reverseCommitmentPenalty(penaltyId, reason);
    setReversingId(null);
    setReversalReason('');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = validateImportedBackup(text);
      if (!parsed) {
        pushToast({
          title: 'Arquivo de backup inválido',
          description: 'Selecione um arquivo JSON exportado pelo Câmara Quest 2027.',
          tone: 'pink',
        });
        return;
      }
      importFullState(parsed);
    } catch {
      pushToast({
        title: 'Erro ao ler o arquivo de backup',
        tone: 'pink',
      });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
          Personalize conforto visual, acessibilidade, Modo compromisso, metas de domínio, integrações opcionais e backups locais.
        </p>
      </div>

      {/* 1. Visual Comfort & Accessibility */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-5">
        <h2 className="text-base font-semibold">Aparência, leitura e acessibilidade</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Light / Dark Mode */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD]">
              Tema da interface
            </label>
            <div className="inline-flex p-1 rounded-xl bg-[#ECEEF5] dark:bg-[#222536]">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                  settings.theme === 'light'
                    ? 'bg-white text-[#252638] shadow-xs'
                    : 'text-[#697386] dark:text-[#A1A8BD]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Claro</span>
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                  settings.theme === 'dark'
                    ? 'bg-[#1A1C28] text-[#F1F2F8] shadow-xs'
                    : 'text-[#697386] dark:text-[#A1A8BD]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Escuro</span>
              </button>
            </div>
          </div>

          {/* Adjustable Font Size */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD]">
              Tamanho da fonte
            </label>
            <div className="inline-flex p-1 rounded-xl bg-[#ECEEF5] dark:bg-[#222536]">
              {(
                [
                  { id: 'sm', label: 'Pequena' },
                  { id: 'md', label: 'Padrão' },
                  { id: 'lg', label: 'Grande' },
                  { id: 'xl', label: 'Extra' },
                ] as Array<{ id: FontScale; label: string }>
              ).map((fs) => (
                <button
                  key={fs.id}
                  type="button"
                  onClick={() => updateSettings({ fontScale: fs.id })}
                  className={`px-3 py-2 rounded-lg text-xs font-medium ${
                    settings.fontScale === fs.id
                      ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                      : 'text-[#697386] dark:text-[#A1A8BD]'
                  }`}
                >
                  {fs.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Toggles */}
        <div className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044] pt-2">
          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium">Movimento reduzido</p>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Minimiza transições, animação respiratória e efeitos visuais para maior conforto cognitivo.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
              className="w-4 h-4 accent-[#9674C4]"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div className="flex items-start gap-2">
              <Volume2 className="w-4 h-4 text-[#9674C4] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium">Efeitos sonoros sutis</p>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  Toques leves em acertos, conclusão de Pomodoro e marcos alcançados.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.soundEffects}
              onChange={(e) => updateSettings({ soundEffects: e.target.checked })}
              className="w-4 h-4 accent-[#9674C4]"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium">Animações breves de celebração (confete)</p>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Exibe celebração discreta ao concluir aulas, todas as missões diárias ou simulados positivos.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.celebrationsEnabled}
              onChange={(e) =>
                updateSettings({ celebrationsEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-[#9674C4]"
            />
          </label>
        </div>
      </section>

      {/* 2. Study Engine Parameters */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-5">
        <h2 className="text-base font-semibold">Parâmetros de estudo e desbloqueio</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Limiar de domínio para desbloquear próxima aula</span>
              <span className="font-mono font-semibold tabular-nums">
                {settings.masteryThreshold}%
              </span>
            </div>
            <input
              type="range"
              min={60}
              max={100}
              step={5}
              value={settings.masteryThreshold}
              onChange={(e) =>
                updateSettings({ masteryThreshold: Number(e.target.value) })
              }
              className="w-full accent-[#9674C4]"
            />
            <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
              Padrão inicial: 80% de acerto nos exercícios da aula.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Tempo padrão por questão Cebraspe</span>
              <span className="font-mono font-semibold tabular-nums">
                {settings.questionTimerSec}s
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={180}
              step={15}
              value={settings.questionTimerSec}
              onChange={(e) =>
                updateSettings({ questionTimerSec: Number(e.target.value) })
              }
              className="w-full accent-[#9674C4]"
            />
            <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
              Padrão inicial: 90 segundos por assertiva.
            </p>
          </div>

          <div className="rounded-xl bg-[#DCEBFA]/45 dark:bg-[#1D2B3D]/60 border border-[#C2DCF6] dark:border-[#2B405A] p-3.5 space-y-1">
            <p className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8]">
              17 dez 2026 · Dia de preparação e configuração
            </p>
            <p className="text-[11px] text-[#4F5A70] dark:text-[#B9C5DA] leading-relaxed">
              Sem missões obrigatórias nem penalidade. A jornada oficial intensiva e a sequência de estudos começam em <strong>18 dez 2026</strong>, com descanso obrigatório em <strong>16 jan</strong> e prova em <strong>17 jan 2027</strong>.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Orçamento diário intensivo (18 dez – 15 jan)</span>
              <span className="font-mono font-semibold tabular-nums">
                {(settings.intensiveDayMinutes / 60).toFixed(1)}h ({settings.intensiveDayMinutes} min)
              </span>
            </div>
            <input
              type="range"
              min={120}
              max={480}
              step={30}
              value={settings.intensiveDayMinutes}
              onChange={(e) =>
                updateSettings({ intensiveDayMinutes: Number(e.target.value) })
              }
              className="w-full accent-[#9674C4]"
            />
            <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
              Capacidade intensiva (18 dez–10 jan):{' '}
              <span className="font-mono font-medium text-[#252638] dark:text-[#F1F2F8]">
                {formatHoursHuman(scheduleFeasibility.availableIntensiveHours)}
              </span>{' '}
              disponíveis vs.{' '}
              <span className="font-mono font-medium text-[#252638] dark:text-[#F1F2F8]">
                {formatHoursHuman(scheduleFeasibility.totalRequiredHours)}
              </span>{' '}
              estimadas.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Commitment Mode ("Modo compromisso") */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#9674C4]" />
              <h2 className="text-base font-semibold">
                Modo compromisso e Livro de Compromisso
              </h2>
            </div>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
              Válido a partir de <strong>18 dez 2026</strong>. Protege automaticamente o dia de preparação (17 dez), a Aula 00, o descanso obrigatório (16 jan), o dia da prova (17 jan) e qualquer exceção registrada. Uma ausência injustificada deduz 20% do XP atual uma única vez por dia, sem apagar aulas, notas, marcadores ou domínio.
            </p>
          </div>
        </div>

        {/* Main Toggles */}
        <div className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium">Ativar Modo compromisso</p>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Exige atividade real concluída (Pomodoro, questões, flashcards ou aulas) em dias obrigatórios a partir de 18 dez 2026.
              </p>
            </div>
            <input
              type="checkbox"
              checked={commitmentConfig.enabled}
              onChange={(e) =>
                updateCommitmentConfig({ enabled: e.target.checked })
              }
              className="w-4 h-4 accent-[#9674C4]"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium">
                Barreira de confirmação por PIN após dia perdido
              </p>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Solicita o código de compromisso antes de abrir aulas regulares após ausência injustificada. Nunca bloqueia Aula 00, calendário, anotações, configurações ou exceções.
              </p>
            </div>
            <input
              type="checkbox"
              checked={commitmentConfig.pinEnabled}
              onChange={(e) =>
                updateCommitmentConfig({ pinEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-[#9674C4]"
            />
          </label>
        </div>

        {/* Meaningful Study Thresholds */}
        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-3">
          <p className="text-xs font-semibold">
            Critérios mínimos para validar um dia de estudo real (basta cumprir um critério)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[#697386] dark:text-[#A1A8BD] block">
                Minutos de estudo
              </span>
              <input
                type="number"
                min={10}
                max={240}
                value={commitmentConfig.minStudyMinutes}
                onChange={(e) =>
                  updateCommitmentConfig({
                    minStudyMinutes: Math.max(
                      10,
                      Math.min(240, Number(e.target.value) || 30)
                    ),
                  })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] font-mono tabular-nums"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#697386] dark:text-[#A1A8BD] block">
                Questões concluídas
              </span>
              <input
                type="number"
                min={1}
                max={100}
                value={commitmentConfig.minCompletedQuestions}
                onChange={(e) =>
                  updateCommitmentConfig({
                    minCompletedQuestions: Math.max(
                      1,
                      Math.min(100, Number(e.target.value) || 5)
                    ),
                  })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] font-mono tabular-nums"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#697386] dark:text-[#A1A8BD] block">
                Flashcards revisados
              </span>
              <input
                type="number"
                min={1}
                max={100}
                value={commitmentConfig.minReviewedFlashcards}
                onChange={(e) =>
                  updateCommitmentConfig({
                    minReviewedFlashcards: Math.max(
                      1,
                      Math.min(100, Number(e.target.value) || 5)
                    ),
                  })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] font-mono tabular-nums"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#697386] dark:text-[#A1A8BD] block">
                Lembrete fim do dia (h)
              </span>
              <input
                type="number"
                min={12}
                max={23}
                value={commitmentConfig.endOfDayReminderHour}
                onChange={(e) =>
                  updateCommitmentConfig({
                    endOfDayReminderHour: Math.max(
                      12,
                      Math.min(23, Number(e.target.value) || 19)
                    ),
                  })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] font-mono tabular-nums"
              />
            </label>
          </div>
        </div>

        {/* Update Commitment PIN (never reveals existing PIN) */}
        <form
          onSubmit={handleSavePin}
          className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            <KeyRound className="w-3.5 h-3.5 text-[#9674C4]" />
            <span>Alterar código PIN de compromisso</span>
          </div>
          <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
            Por disciplina comportamental, o código atual não é exibido em texto aberto. Você pode definir um novo PIN numérico (4 a 8 dígitos) a qualquer momento.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              value={newPin}
              onChange={(e) => {
                setNewPin(e.target.value.replace(/\D/g, '').slice(0, 8));
                setPinFeedback(null);
              }}
              placeholder="Novo PIN (4–8 dígitos)"
              className="px-3 py-2 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs font-mono w-44"
            />
            <input
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              value={confirmNewPin}
              onChange={(e) => {
                setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 8));
                setPinFeedback(null);
              }}
              placeholder="Confirmar novo PIN"
              className="px-3 py-2 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs font-mono w-44"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium whitespace-nowrap"
            >
              Salvar novo PIN
            </button>
          </div>
          {pinFeedback && (
            <p className="text-xs text-[#7B58AD] dark:text-[#C5AEED] font-medium">
              {pinFeedback}
            </p>
          )}
        </form>

        {/* Register Protected Exception */}
        <form
          onSubmit={handleRegisterException}
          className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            <CalendarCheck2 className="w-3.5 h-3.5 text-[#2E855E] dark:text-[#7AD3A8]" />
            <span>Registrar exceção protegida (doença, emergência, imprevisto ou falha técnica)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[#697386] dark:text-[#A1A8BD] block">Data protegida</span>
              <input
                type="date"
                value={excDateKey}
                min="2026-12-17"
                max="2027-01-17"
                onChange={(e) => setExcDateKey(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#697386] dark:text-[#A1A8BD] block">Motivo oficial</span>
              <select
                value={excType}
                onChange={(e) =>
                  setExcType(e.target.value as CommitmentExceptionType)
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28]"
              >
                {(
                  Object.keys(EXCEPTION_TYPE_LABELS) as CommitmentExceptionType[]
                ).map((k) => (
                  <option key={k} value={k}>
                    {EXCEPTION_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[#697386] dark:text-[#A1A8BD] block">
                Reagendar para (opcional)
              </span>
              <input
                type="date"
                value={excRescheduleDate}
                min="2026-12-18"
                max="2027-01-15"
                onChange={(e) => setExcRescheduleDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28]"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={excReason}
              onChange={(e) => setExcReason(e.target.value)}
              placeholder="Descreva brevemente o ocorrido (ex.: consulta médica, indisponibilidade de energia)"
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#D9F2E5] dark:bg-[#183029] text-[#1D5C3E] dark:text-[#9FE2C0] border border-[#B2E1CA] dark:border-[#2A5344] text-xs font-medium whitespace-nowrap"
            >
              Registrar exceção
            </button>
          </div>

          {commitment.exceptions.length > 0 && (
            <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] space-y-1.5">
              <p className="text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD]">
                Exceções protegidas registradas ({commitment.exceptions.length}):
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {commitment.exceptions.map((exc) => (
                  <div
                    key={exc.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-2 rounded-lg bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044]"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold">
                        {formatDatePtBr(exc.dateKey)}
                      </span>{' '}
                      ·{' '}
                      <span className="font-medium text-[#2E855E] dark:text-[#7AD3A8]">
                        {EXCEPTION_TYPE_LABELS[exc.type]}
                      </span>{' '}
                      — {exc.reason}
                    </div>
                    {exc.rescheduledToDateKey && (
                      <span className="font-mono text-[#697386] dark:text-[#A1A8BD] shrink-0">
                        Reagendado: {formatDatePtBr(exc.rescheduledToDateKey)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Auditable Penalty Ledger with Reversal */}
        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <History className="w-3.5 h-3.5 text-[#9674C4]" />
              <span>Livro de Compromisso (Histórico auditável de penalidades)</span>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[#697386] dark:text-[#A1A8BD]">
              {commitment.penaltyLedger.length} registro(s)
            </span>
          </div>

          {commitment.penaltyLedger.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-[#2E855E] dark:text-[#7AD3A8] py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Nenhuma penalidade registrada até o momento. Todo o histórico de compromisso está limpo.
              </span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {commitment.penaltyLedger.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-3.5 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium">
                      <span className="font-mono">{formatDatePtBr(entry.dateKey)}</span> ·{' '}
                      <span>{entry.reason}</span>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        entry.exceptionStatus === 'revertida'
                          ? 'text-[#2E855E] dark:text-[#7AD3A8]'
                          : 'text-[#9E3254] dark:text-[#F09EB6]'
                      }`}
                    >
                      {entry.exceptionStatus === 'revertida'
                        ? 'Revertida (XP restaurado)'
                        : `Ativa (-${entry.deductedXp} XP)`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums">
                    <span>
                      XP anterior: {entry.previousXp} · Deduzido: -{entry.deductedXp} · Restante:{' '}
                      {entry.remainingXp}
                    </span>
                    {entry.exceptionStatus === 'ativa' && reversingId !== entry.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setReversingId(entry.id);
                          setReversalReason('');
                        }}
                        className="font-sans font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                      >
                        Reverter penalidade
                      </button>
                    )}
                  </div>

                  {entry.reversalReason && (
                    <p className="text-[11px] text-[#2E855E] dark:text-[#7AD3A8]">
                      Motivo da reversão: {entry.reversalReason}
                    </p>
                  )}

                  {reversingId === entry.id && (
                    <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={reversalReason}
                        onChange={(e) => setReversalReason(e.target.value)}
                        placeholder="Justificativa para restaurar o XP (fica registrada no livro)"
                        className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleConfirmReversal(entry.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#2E855E] text-white text-xs font-medium whitespace-nowrap"
                      >
                        Confirmar reversão
                      </button>
                      <button
                        type="button"
                        onClick={() => setReversingId(null)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. AI Tutor & Server Integration Controls (Opt-In, Server-Side Only) */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#9674C4]" />
          <h2 className="text-base font-semibold">
            Tutor Fluctuate e Correção Discursiva (Gemini no servidor)
          </h2>
        </div>

        <p className="text-xs text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
          Por padrão, os recursos de IA permanecem desativados para garantir funcionamento 100% offline-first e evitar qualquer consumo não solicitado. As credenciais são gerenciadas exclusivamente no ambiente do servidor (nunca no navegador).
        </p>

        <label className="py-2 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium">Habilitar chamadas ao Gemini (Fluctuate & Discursiva)</p>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Usa rotas seguras do servidor com cache de respostas e limite diário configurável.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.aiEnabled}
            onChange={(e) => updateSettings({ aiEnabled: e.target.checked })}
            className="w-4 h-4 accent-[#9674C4]"
          />
        </label>

        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div>
            <p className="font-medium">Limite diário de requisições de IA</p>
            <p className="text-[#697386] dark:text-[#A1A8BD] font-mono tabular-nums mt-0.5">
              Uso hoje: {usedToday} / {settings.aiDailyRequestLimit} consultas · Consumo estimado: ~
              {tokensToday.toLocaleString('pt-BR')} tokens
            </p>
          </div>
          <input
            type="number"
            min={1}
            max={100}
            value={settings.aiDailyRequestLimit}
            onChange={(e) =>
              updateSettings({
                aiDailyRequestLimit: Math.max(1, Math.min(100, Number(e.target.value) || 20)),
              })
            }
            className="w-20 px-3 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] font-mono tabular-nums text-right"
          />
        </div>

        {/* Google Drive Sync & Cloud Cache Summary */}
        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <Cloud className="w-4 h-4 text-[#9674C4]" />
                <span>Sincronização e Caches no Google Drive</span>
              </p>
              <p className="text-[#697386] dark:text-[#A1A8BD]">
                {driveConnected
                  ? `Conectado como ${driveUser?.email ?? settings.driveConnectedEmail ?? 'Conta Google'} · Materiais originais em leitura segura + caches salvos na pasta Câmara Quest 2027 — Cache e Dados.`
                  : 'Desconectado nesta sessão · Conecte para sincronizar continuamente a pasta 1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI e gravar seus caches no seu Google Drive.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleOfflineMode()}
                className={`px-3 py-2 rounded-xl border font-medium inline-flex items-center gap-1.5 ${
                  offlineMode
                    ? 'bg-[#F5E8BB] dark:bg-[#3A321C] border-[#D9BE6B] dark:border-[#6B5B2E] text-[#6B5416] dark:text-[#F5E8BB]'
                    : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044]'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>{offlineMode ? 'Sair do modo offline' : 'Usar offline'}</span>
              </button>
              {driveConnected ? (
                <>
                  <button
                    type="button"
                    disabled={offlineMode || cloudSyncStatus === 'syncing'}
                    onClick={() => syncNowToDriveCloud()}
                    className="px-3 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                    <span>{cloudSyncStatus === 'syncing' ? 'Salvando...' : 'Sincronizar agora'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={disconnectDriveAccount}
                    className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] font-medium"
                  >
                    Desconectar Drive
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={connectDriveAccount}
                  className="px-3.5 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white font-medium"
                >
                  Conectar Google Drive
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044]">
            <div className="rounded-lg bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-3 space-y-1">
              <div className="text-[11px] font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                Cache no Google Drive (nuvem)
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums">
                {driveCloudCacheStats
                  ? `${(driveCloudCacheStats.totalBytes / (1024 * 1024)).toFixed(2)} MB`
                  : driveConnected
                  ? 'Ativo na nuvem'
                  : 'Conecte o Drive'}
              </div>
              <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                {driveCloudCacheStats
                  ? `${driveCloudCacheStats.fileCount} arquivo(s) de cache salvos na nuvem`
                  : 'Pasta Câmara Quest 2027 — Cache e Dados'}
              </div>
            </div>

            <div className="rounded-lg bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-3 flex items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD] inline-flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Espaço usado neste PC</span>
                </div>
                <div className="font-mono text-sm font-semibold tabular-nums">
                  {(localPcCacheStats.totalBytes / (1024 * 1024)).toFixed(2)} MB
                </div>
                <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                  {Object.keys(offlineSubjectPacks).length} disciplina(s) baixada(s) offline
                </div>
              </div>
              {localPcCacheStats.totalBytes > 0 && (
                <button
                  type="button"
                  onClick={() => clearUnusedPcCaches()}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#B54768] text-[11px] font-medium inline-flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar temporários</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-[#252638] dark:text-[#F1F2F8]">
                Manter sincronização automática com o Google Drive sempre ativa
              </span>
              <input
                type="checkbox"
                checked={settings.driveAutoSyncOnOpen !== false}
                onChange={(e) => updateSettings({ driveAutoSyncOnOpen: e.target.checked })}
                className="w-4 h-4 accent-[#9674C4]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-[#252638] dark:text-[#F1F2F8]">
                Salvar caches de textos extraídos e estado completo no Google Drive (em vez do PC)
              </span>
              <input
                type="checkbox"
                checked={settings.driveCloudCacheEnabled !== false}
                onChange={(e) => updateSettings({ driveCloudCacheEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#9674C4]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* 5. Backup, Import & Reset */}
      <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#9674C4]" />
          <h2 className="text-base font-semibold">Backup local e portabilidade de dados</h2>
        </div>

        <p className="text-xs text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
          Todo o seu progresso, XP, anotações e marcações em PDF, marcadores de página, Livro de Compromisso, Caderno de Erros, Flashcards, redações e histórico do calendário fica salvo localmente. Exporte backups periódicos em JSON para segurança extra.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              exportBackupJson(state);
              pushToast({
                title: 'Backup JSON exportado',
                tone: 'mint',
              });
            }}
            className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Exportar backup (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs font-medium inline-flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Importar backup (.json)</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2.5 rounded-xl border border-[#EABCCB] dark:border-[#5D3345] text-[#9E3254] dark:text-[#F09EB6] text-xs font-medium inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restaurar demonstração inicial</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#F8DFE7] dark:bg-[#36202A] px-3 py-1.5 text-xs">
              <span className="font-medium">Confirmar restauração?</span>
              <button
                type="button"
                onClick={() => {
                  resetDemoState();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#9E3254] text-white font-medium"
              >
                Sim, restaurar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1A1C28]"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
