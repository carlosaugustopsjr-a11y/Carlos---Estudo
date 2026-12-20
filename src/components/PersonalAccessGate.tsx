import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cloud,
  Loader2,
  Lock,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  AUTHORIZED_USER_EMAIL,
  isAuthorizedPersonalAccount,
} from '../utils/googleDriveAuth';

interface PersonalAccessGateProps {
  children: React.ReactNode;
}

export const PersonalAccessGate: React.FC<PersonalAccessGateProps> = ({ children }) => {
  const {
    state,
    driveAuthChecking,
    isSessionAuthorized,
    driveConnected,
    driveUser,
    driveRememberedEmail,
    driveAuthLoading,
    driveAuthError,
    connectDriveAccount,
    offlineMode,
    offlineSubjectPacks,
    toggleOfflineMode,
  } = useStudy();

  const [offlineUnlocked, setOfflineUnlocked] = useState(false);

  const isAuthorizedSession =
    isSessionAuthorized ||
    (driveConnected && isAuthorizedPersonalAccount(driveUser?.email));

  const hasPreviousAuthorizedDeviceSession = isAuthorizedPersonalAccount(
    state.settings.driveConnectedEmail ?? driveRememberedEmail
  );

  const offlinePackCount = Object.keys(offlineSubjectPacks ?? {}).length;
  const canContinueOffline =
    hasPreviousAuthorizedDeviceSession && (offlineMode || offlinePackCount > 0);

  if (isAuthorizedSession || (offlineUnlocked && canContinueOffline)) {
    return <>{children}</>;
  }

  if (driveAuthChecking) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#12131C] text-[#252638] dark:text-[#F1F2F8] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#9674C4]" />
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD]">
            Verificando credenciais da conta pessoal...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#12131C] text-[#252638] dark:text-[#F1F2F8] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-sm p-7 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="space-y-2.5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#E9DFF8] dark:bg-[#2E2442] text-[#7B58AD] dark:text-[#C9B3F0] flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">
            Câmara Quest 2027
          </h1>
          <p className="text-xs text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
            Ambiente pessoal de preparação — Analista Legislativo (Comunicação Social / Jornalismo · Cebraspe)
          </p>
        </div>

        {/* Restricted Access Info */}
        <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2.5 text-xs">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#9674C4] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                Acesso exclusivo da conta autorizada
              </p>
              <p className="text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                Restrito a <span className="font-mono">{AUTHORIZED_USER_EMAIL}</span>.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 pt-1 border-t border-[#E5E7F0] dark:border-[#2C3044]">
            <Cloud className="w-4 h-4 text-[#2A7B55] dark:text-[#7AD9A8] shrink-0 mt-0.5" />
            <p className="text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
              Ao entrar com sua conta Google, todas as aulas geradas, progresso, anotações e PDFs são carregados diretamente do seu Google Drive (sem custos de servidor ou API).
            </p>
          </div>
        </div>

        {/* Error feedback */}
        {driveAuthError && (
          <div className="rounded-2xl bg-[#F8DFE7] dark:bg-[#36202A] border border-[#EABCCB] dark:border-[#5D3345] p-3.5 text-xs text-[#7D2440] dark:text-[#F3B0C4] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{driveAuthError}</span>
          </div>
        )}

        {/* Official-style Sign in with Google button */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={driveAuthLoading}
            onClick={() => {
              void connectDriveAccount();
            }}
            className="w-full py-3 px-4 rounded-xl bg-white dark:bg-[#12131C] border border-[#D4D8E6] dark:border-[#3A405A] hover:border-[#9674C4] shadow-xs text-sm font-medium text-[#252638] dark:text-[#F1F2F8] inline-flex items-center justify-center gap-3 transition-colors disabled:opacity-55 cursor-pointer"
          >
            {driveAuthLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#9674C4]" />
            ) : (
              <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" aria-hidden="true">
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
                ? 'Conectando ao Google Drive...'
                : driveRememberedEmail
                ? 'Entrar com Google e reconectar Drive'
                : 'Entrar com Google'}
            </span>
          </button>

          {canContinueOffline && (
            <button
              type="button"
              onClick={async () => {
                if (!offlineMode) {
                  await toggleOfflineMode();
                }
                setOfflineUnlocked(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#F5E8BB]/75 dark:bg-[#3A321C] border border-[#D9BE6B] dark:border-[#6B5B2E] text-xs font-medium text-[#6B5416] dark:text-[#F5E8BB] inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <WifiOff className="w-4 h-4" />
              <span>
                Continuar no modo offline ({offlinePackCount}{' '}
                {offlinePackCount === 1 ? 'disciplina baixada' : 'disciplinas baixadas'})
              </span>
            </button>
          )}
        </div>

        {/* Footer Privacy Note */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#697386] dark:text-[#A1A8BD]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#9674C4] shrink-0" />
          <span>Seus PDFs originais nunca são alterados · Progresso salvo automaticamente na nuvem</span>
        </div>
      </div>
    </div>
  );
};
