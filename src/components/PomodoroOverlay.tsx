import React, { useEffect, useState } from 'react';
import {
  Coffee,
  EyeOff,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatTimerSeconds } from '../utils/dateTime';

export const PomodoroOverlay: React.FC = () => {
  const {
    state,
    togglePomodoro,
    resetPomodoro,
    switchPomodoroPhase,
    emergencyPausePomodoro,
    setPomodoroFullscreen,
    setDistractionFree,
    setPomodoroDurations,
    updateSettings,
  } = useStudy();

  const [breathStage, setBreathStage] = useState<'Inspire suavemente' | 'Segure' | 'Expire devagar'>(
    'Inspire suavemente'
  );

  const { pomodoro, settings } = state;

  useEffect(() => {
    if (!pomodoro.fullscreenOpen || pomodoro.phase !== 'pausa') return;
    const stages: Array<'Inspire suavemente' | 'Segure' | 'Expire devagar'> = [
      'Inspire suavemente',
      'Segure',
      'Expire devagar',
    ];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % stages.length;
      setBreathStage(stages[idx]);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [pomodoro.fullscreenOpen, pomodoro.phase]);

  if (!pomodoro.fullscreenOpen) return null;

  const totalSec =
    (pomodoro.phase === 'foco' ? pomodoro.focusMinutes : pomodoro.breakMinutes) * 60;
  const elapsedPct =
    totalSec > 0 ? Math.min(100, Math.round(((totalSec - pomodoro.remainingSec) / totalSec) * 100)) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modo Foco Pomodoro"
      className="fixed inset-0 z-50 bg-[#F8F9FC] dark:bg-[#12131C] text-[#252638] dark:text-[#F1F2F8] flex flex-col"
    >
      {/* Minimal Top Bar */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#E5E7F0] dark:border-[#2C3044]">
        <div className="flex items-center gap-3 text-sm">
          <span className="font-semibold">Modo Foco</span>
          <span className="text-[#697386] dark:text-[#A1A8BD]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#697386] dark:text-[#A1A8BD]">
            Ciclos hoje: <strong className="font-mono tabular-nums">{pomodoro.completedCyclesToday}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateSettings({ soundEffects: !settings.soundEffects })}
            className="px-3 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium flex items-center gap-1.5 hover:bg-white dark:hover:bg-[#1A1C28]"
          >
            {settings.soundEffects ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{settings.soundEffects ? 'Som ativo' : 'Silencioso'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDistractionFree(!pomodoro.distractionFree);
              setPomodoroFullscreen(false);
            }}
            className="px-3 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium flex items-center gap-1.5 hover:bg-white dark:hover:bg-[#1A1C28]"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>
              {pomodoro.distractionFree ? 'Mostrar barras' : 'Leitura sem distrações'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPomodoroFullscreen(false)}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium flex items-center gap-1.5 hover:border-[#9674C4]"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Voltar aos estudos</span>
          </button>
        </div>
      </div>

      {/* Centered Focus Canvas */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {/* Phase Selector */}
        <div className="inline-flex p-1 rounded-xl bg-[#ECEEF5] dark:bg-[#222536] mb-10">
          <button
            type="button"
            onClick={() => switchPomodoroPhase('foco')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              pomodoro.phase === 'foco'
                ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                : 'text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            Estudo focado ({pomodoro.focusMinutes} min)
          </button>
          <button
            type="button"
            onClick={() => switchPomodoroPhase('pausa')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              pomodoro.phase === 'pausa'
                ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                : 'text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>Pausa respiratória ({pomodoro.breakMinutes} min)</span>
          </button>
        </div>

        {/* Breathing Circle (During Break) or Focus Ring */}
        <div className="relative flex items-center justify-center w-64 h-64 sm:w-72 sm:h-72 mb-8">
          {pomodoro.phase === 'pausa' ? (
            <div
              className={`w-56 h-56 sm:w-64 sm:h-64 rounded-full bg-[#D9F2E5] dark:bg-[#183029] border border-[#B2E1CA] dark:border-[#2A5344] flex flex-col items-center justify-center ${
                settings.reducedMotion ? '' : 'animate-breathe'
              }`}
            >
              <span className="font-mono text-5xl font-semibold tabular-nums">
                {formatTimerSeconds(pomodoro.remainingSec)}
              </span>
              <span className="text-sm font-medium text-[#2A6049] dark:text-[#9FD8BD] mt-2">
                {breathStage}
              </span>
            </div>
          ) : (
            <div className="w-60 h-60 sm:w-68 sm:h-68 rounded-full bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] flex flex-col items-center justify-center relative">
              <svg
                className="absolute inset-0 w-full h-full -rotate-90"
                viewBox="0 0 120 120"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-[#ECEEF5] dark:text-[#2C3044]"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="#9674C4"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={339.3}
                  strokeDashoffset={339.3 - (339.3 * elapsedPct) / 100}
                />
              </svg>
              <span className="font-mono text-5xl sm:text-6xl font-semibold tabular-nums relative z-10">
                {formatTimerSeconds(pomodoro.remainingSec)}
              </span>
              <span className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-2 relative z-10">
                {pomodoro.isEmergencyPaused
                  ? 'Pausa de emergência ativa'
                  : pomodoro.isRunning
                  ? 'Sessão em andamento · +25 XP ao concluir'
                  : 'Pronto para iniciar'}
              </span>
            </div>
          )}
        </div>

        {/* Main Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
          <button
            type="button"
            onClick={togglePomodoro}
            className="px-6 py-3 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white font-medium text-sm flex items-center gap-2 transition-colors"
          >
            {pomodoro.isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>{pomodoro.isEmergencyPaused ? 'Retomar foco' : 'Iniciar'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={resetPomodoro}
            className="px-4 py-3 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] text-sm font-medium flex items-center gap-2 hover:border-[#9674C4] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reiniciar</span>
          </button>

          <button
            type="button"
            onClick={() => emergencyPausePomodoro()}
            className="px-4 py-3 rounded-xl bg-[#F5E8BB] dark:bg-[#332B19] text-[#252638] dark:text-[#F5E8BB] border border-[#E4D191] dark:border-[#574828] text-sm font-medium flex items-center gap-2"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Pausa de emergência</span>
          </button>
        </div>

        {/* Gentle Duration Adjustments */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#697386] dark:text-[#A1A8BD]">
          <label className="flex items-center gap-2">
            <span>Foco (min):</span>
            <input
              type="number"
              min={5}
              max={60}
              value={pomodoro.focusMinutes}
              onChange={(e) =>
                setPomodoroDurations(Number(e.target.value) || 25, pomodoro.breakMinutes)
              }
              className="w-16 px-2 py-1 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] font-mono tabular-nums"
            />
          </label>
          <label className="flex items-center gap-2">
            <span>Pausa (min):</span>
            <input
              type="number"
              min={0}
              max={20}
              value={pomodoro.breakMinutes}
              onChange={(e) => {
                const val = Number(e.target.value);
                setPomodoroDurations(pomodoro.focusMinutes, Number.isFinite(val) ? val : 0);
              }}
              className="w-16 px-2 py-1 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] font-mono tabular-nums"
            />
          </label>
          <button
            type="button"
            onClick={() =>
              setPomodoroDurations(pomodoro.focusMinutes, pomodoro.breakMinutes === 0 ? 5 : 0)
            }
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              pomodoro.breakMinutes === 0
                ? 'bg-[#D9F2E5]/70 dark:bg-[#183029] border-[#9AD8B9] dark:border-[#2A5344] text-[#1D5E41] dark:text-[#A5E2C4]'
                : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
            }`}
          >
            {pomodoro.breakMinutes === 0 ? 'Modo contínuo ativo (0 min)' : 'Estudar nos intervalos (0 min)'}
          </button>
        </div>
      </div>
    </div>
  );
};
