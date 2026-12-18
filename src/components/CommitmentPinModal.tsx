import React, { useState } from 'react';
import { CalendarClock, Lock, ShieldCheck, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { CommitmentExceptionType } from '../types/study';
import { EXCEPTION_TYPE_LABELS } from '../utils/commitment';
import { formatDatePtBr } from '../utils/dateTime';

export const CommitmentPinModal: React.FC = () => {
  const {
    commitment,
    commitmentPinModalOpen,
    dismissCommitmentPinModal,
    acknowledgeCommitmentPin,
    registerCommitmentException,
    setActiveSection,
  } = useStudy();

  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showExceptionForm, setShowExceptionForm] = useState(false);
  const [exceptionType, setExceptionType] =
    useState<CommitmentExceptionType>('doenca_emergencia');
  const [exceptionReason, setExceptionReason] = useState('');

  if (!commitmentPinModalOpen || !commitment.pendingPinViolationId) {
    return null;
  }

  const violation = commitment.penaltyLedger.find(
    (p) => p.id === commitment.pendingPinViolationId
  );

  const handleSubmitPin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = acknowledgeCommitmentPin(pinInput);
    if (!res.ok) {
      setErrorMsg(res.error || 'Código incorreto.');
      return;
    }
    setPinInput('');
    setShowExceptionForm(false);
  };

  const handleSubmitException = (e: React.FormEvent) => {
    e.preventDefault();
    if (!violation) return;
    registerCommitmentException({
      dateKey: violation.dateKey,
      type: exceptionType,
      reason: exceptionReason.trim() || EXCEPTION_TYPE_LABELS[exceptionType],
    });
    setExceptionReason('');
    setShowExceptionForm(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="commitment-pin-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-2xl p-6 sm:p-7 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E9DFF8] dark:bg-[#2D2340] text-[#7B58AD] dark:text-[#C5AEED] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 id="commitment-pin-title" className="text-lg font-semibold">
                Confirmação do Modo compromisso
              </h2>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                Pausa breve de retomada consciente antes de abrir sua próxima aula.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissCommitmentPinModal}
            aria-label="Fechar janela"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#697386] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clear, calm explanation */}
        {violation && (
          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2 text-xs leading-relaxed">
            <p className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
              Dia sem atividade significativa registrada: {formatDatePtBr(violation.dateKey)}
            </p>
            <p className="text-[#4A5268] dark:text-[#C8CEE0]">{violation.reason}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 font-mono text-[11.5px] tabular-nums text-[#697386] dark:text-[#A1A8BD]">
              <span>XP anterior: {violation.previousXp}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#9E3254] dark:text-[#F3B0C4]">
                Dedução ({commitment.config.penaltyPercent}%): −{violation.deductedXp} XP
              </span>
              <span aria-hidden="true">·</span>
              <span>XP atual: {violation.remainingXp}</span>
            </div>
            <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] pt-1">
              Todas as suas aulas concluídas, anotações em PDF, marcadores, flashcards, histórico de simulados e conquistas acadêmicas permanecem intactos.
            </p>
          </div>
        )}

        {!showExceptionForm ? (
          <form onSubmit={handleSubmitPin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="commitment-pin-input"
                className="block text-xs font-semibold text-[#252638] dark:text-[#F1F2F8]"
              >
                Digite seu código de compromisso (PIN) para retomar as aulas
              </label>
              <input
                id="commitment-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Digite o PIN de 4 dígitos"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] font-mono text-base tracking-[0.25em] text-center"
              />
              {errorMsg && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowExceptionForm(true)}
                className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline inline-flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Foi doença, emergência ou falha técnica? Registrar exceção</span>
              </button>

              <button
                type="submit"
                disabled={!pinInput.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] disabled:opacity-45 text-white text-xs font-medium whitespace-nowrap"
              >
                Confirmar e abrir aula
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmitException} className="space-y-3.5">
            <p className="text-xs font-semibold text-[#246648] dark:text-[#9CE0BE]">
              Registrar exceção protegida para {violation ? formatDatePtBr(violation.dateKey) : 'esta data'}
            </p>
            <select
              value={exceptionType}
              onChange={(e) => setExceptionType(e.target.value as CommitmentExceptionType)}
              className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            >
              {(Object.keys(EXCEPTION_TYPE_LABELS) as CommitmentExceptionType[]).map((key) => (
                <option key={key} value={key}>
                  {EXCEPTION_TYPE_LABELS[key]}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={exceptionReason}
              onChange={(e) => setExceptionReason(e.target.value)}
              placeholder="Descreva brevemente o ocorrido (ex.: consulta médica, indisponibilidade de energia/internet)..."
              className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowExceptionForm(false)}
                className="text-xs text-[#697386] hover:underline"
              >
                ← Voltar para o PIN
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#2E855E] text-white text-xs font-medium"
              >
                Proteger data e restaurar XP
              </button>
            </div>
          </form>
        )}

        {/* Reminder of accessible sections */}
        <div className="pt-3 border-t border-[#E5E7F0] dark:border-[#2C3044] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#697386] dark:text-[#A1A8BD]">
          <span>
            Agenda, Calendário, Aula 00, Anotações, Backup e Configurações continuam sempre acessíveis.
          </span>
          <button
            type="button"
            onClick={() => {
              dismissCommitmentPinModal();
              setActiveSection('calendario');
            }}
            className="text-[#7B58AD] dark:text-[#C5AEED] font-medium hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Reorganizar calendário</span>
          </button>
        </div>
      </div>
    </div>
  );
};
