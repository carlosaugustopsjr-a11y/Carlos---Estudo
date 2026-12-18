import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flower2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import {
  MEDITATION_SOUND_TRACKS,
  adhdAudioEngine,
  type MeditationSoundMode,
} from '../utils/adhdAudioEngine';

const MEDITATION_DURATION_SEC = 10 * 60; // 10 minutes

function formatMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

type BreathPhase = 'inhale' | 'hold' | 'exhale';

function getBreathState(elapsedSec: number): {
  phase: BreathPhase;
  label: string;
  remainingInPhase: number;
} {
  // 4-7-8 cycle = 19 seconds
  const cyclePos = elapsedSec % 19;
  if (cyclePos < 4) {
    return { phase: 'inhale', label: 'Inspire devagar', remainingInPhase: 4 - cyclePos };
  }
  if (cyclePos < 11) {
    return { phase: 'hold', label: 'Segure suavemente', remainingInPhase: 11 - cyclePos };
  }
  return { phase: 'exhale', label: 'Expire soltando os ombros', remainingInPhase: 19 - cyclePos };
}

export const MeditationControl: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [selectedMode, setSelectedMode] = useState<MeditationSoundMode>('tigela_tibetana');
  const [remainingSec, setRemainingSec] = useState<number>(MEDITATION_DURATION_SEC);
  const [completed, setCompleted] = useState(false);
  const [volume, setVolume] = useState<number>(42);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastBreathPhaseRef = useRef<BreathPhase | null>(null);

  // Sync if study sounds take over or engine stops externally
  useEffect(() => {
    return adhdAudioEngine.subscribe(({ channel, mode }) => {
      if (channel === 'meditation' && mode) {
        setPlaying(true);
        setSelectedMode(mode as MeditationSoundMode);
      } else {
        setPlaying(false);
      }
    });
  }, []);

  // Close popover on click outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  // 10-minute countdown timer + gentle 4-7-8 breath chime cues + completion singing bowls
  useEffect(() => {
    if (!playing) return;

    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          // 10 minutes completed! Play peaceful triple singing bowl & stop gracefully
          adhdAudioEngine.stop();
          adhdAudioEngine.playSingingBowl(volume / 100, 216, 6.0);
          window.setTimeout(
            () => adhdAudioEngine.playSingingBowl(volume / 100, 288, 6.0),
            1600
          );
          window.setTimeout(
            () => adhdAudioEngine.playSingingBowl(volume / 100, 216, 7.0),
            3400
          );
          setPlaying(false);
          setCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [playing, volume]);

  const elapsedSec = MEDITATION_DURATION_SEC - remainingSec;
  const progressPct = Math.min(100, Math.round((elapsedSec / MEDITATION_DURATION_SEC) * 100));
  const breathState = getBreathState(elapsedSec);

  // Play delicate breath phase chime when 4-7-8 mode is active
  useEffect(() => {
    if (!playing || selectedMode !== 'respiracao_478') {
      lastBreathPhaseRef.current = null;
      return;
    }
    if (lastBreathPhaseRef.current !== breathState.phase) {
      lastBreathPhaseRef.current = breathState.phase;
      adhdAudioEngine.playBreathCue(breathState.phase, volume / 100);
    }
  }, [playing, selectedMode, breathState.phase, volume]);

  const startSession = (mode: MeditationSoundMode, resetIfFinished = true) => {
    const isFreshStart = remainingSec === MEDITATION_DURATION_SEC || remainingSec === 0;
    if (resetIfFinished && remainingSec === 0) {
      setRemainingSec(MEDITATION_DURATION_SEC);
    }
    setCompleted(false);
    setSelectedMode(mode);
    adhdAudioEngine.startMeditation(mode, volume / 100);
    if (isFreshStart) {
      adhdAudioEngine.playSingingBowl(volume / 100, 216, 5.0);
    }
  };

  const handleTogglePlay = () => {
    if (playing) {
      adhdAudioEngine.stop();
    } else {
      startSession(selectedMode, true);
    }
  };

  const handleReset = () => {
    adhdAudioEngine.stop();
    setPlaying(false);
    setCompleted(false);
    setRemainingSec(MEDITATION_DURATION_SEC);
    lastBreathPhaseRef.current = null;
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    if (playing) {
      adhdAudioEngine.setVolume(val / 100);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title="Meditação guiada com sons meditativos de 10 minutos"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
          playing
            ? 'bg-[#E9DFF8]/85 dark:bg-[#2D2340] border-[#BFA3E8] dark:border-[#5D4488] text-[#563886] dark:text-[#DFCFFA]'
            : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#4F5A70] dark:text-[#B9C5DA] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-[#F1F2F8]'
        }`}
      >
        <Flower2
          className={`w-3.5 h-3.5 shrink-0 ${
            playing
              ? 'text-[#7B58AD] dark:text-[#DFCFFA] animate-pulse'
              : 'text-[#7B58AD] dark:text-[#C5AEED]'
          }`}
        />
        <span className="hidden lg:inline">
          {playing ? `Meditação · ${formatMmSs(remainingSec)}` : 'Meditação'}
        </span>
        {playing && (
          <span className="lg:hidden font-mono text-[11px] tabular-nums">
            {formatMmSs(remainingSec)}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Meditação de 10 minutos"
          className="absolute right-0 top-full mt-2 z-50 w-[330px] sm:w-[372px] rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-xl p-4 space-y-3.5"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8] inline-flex items-center gap-1.5">
                <Flower2 className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
                <span>Meditação · 10 min</span>
              </h3>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                Pausa restauradora com sino suave ao iniciar e finalizar.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar meditação"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#697386] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 10-Min Timer & Progress Banner */}
          <div className="rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-gradient-to-br from-[#F7F3FC] to-[#EEF7F3] dark:from-[#231D33] dark:to-[#182924] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-[#6C4A9E] dark:text-[#D5C0FA]">
                  {completed
                    ? 'Sessão concluída'
                    : playing
                    ? 'Em andamento · Respire sem pressa'
                    : 'Pronto para 10 minutos de calma'}
                </p>
                <p className="font-mono text-2xl font-bold tabular-nums text-[#252638] dark:text-[#F1F2F8] mt-0.5">
                  {formatMmSs(remainingSec)}
                </p>
              </div>

              {completed ? (
                <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D5C3E] dark:text-[#98E2BD] bg-[#D9F2E5] dark:bg-[#183029] px-2.5 py-1 rounded-xl">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>10 min</span>
                </div>
              ) : (
                <span className="font-mono text-xs font-semibold tabular-nums px-2 py-1 rounded-lg bg-white/80 dark:bg-[#1A1C28]/80 text-[#5E3F91] dark:text-[#D5C0FA]">
                  {progressPct}%
                </span>
              )}
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/75 dark:bg-[#12131C]/70 overflow-hidden">
              <div
                className="h-full bg-[#9674C4] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Visual Breathing Cue when 4-7-8 track is selected */}
            {selectedMode === 'respiracao_478' && (
              <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-3 h-3 rounded-full transition-transform duration-1000 ${
                      !playing
                        ? 'bg-[#BFA3E8] scale-100'
                        : breathState.phase === 'inhale'
                        ? 'bg-[#3C9A6E] scale-125'
                        : breathState.phase === 'hold'
                        ? 'bg-[#9674C4] scale-125'
                        : 'bg-[#7A9AC7] scale-75'
                    }`}
                  />
                  <span className="font-medium text-[#252638] dark:text-[#F1F2F8]">
                    {playing ? breathState.label : 'Ciclo 4s inspire · 7s segure · 8s expire'}
                  </span>
                </div>
                {playing && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#5E3F91] dark:text-[#D5C0FA]">
                    {breathState.remainingInPhase}s
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Meditation Soundscapes */}
          <div className="space-y-1.5 max-h-[215px] overflow-y-auto pr-0.5">
            {MEDITATION_SOUND_TRACKS.map((track) => {
              const active = selectedMode === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => startSession(track.id, true)}
                  className={`w-full text-left rounded-xl border p-2.5 transition-colors ${
                    active
                      ? 'bg-[#E9DFF8]/55 dark:bg-[#2D2340] border-[#9674C4]'
                      : 'bg-[#F8F9FC] dark:bg-[#12131C] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#C5AEED]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8]">
                      {track.title}
                    </span>
                    {track.requiresHeadphones && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#DCEBFA] dark:bg-[#1D2B3D] text-[#28558A] dark:text-[#9FC7F4]">
                        Fones
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#4A5268] dark:text-[#C8CEE0] mt-0.5">
                    {track.subtitle}
                  </p>
                  {active && (
                    <p className="text-[10px] text-[#697386] dark:text-[#A1A8BD] mt-1.5 leading-relaxed border-t border-[#E5E7F0] dark:border-[#2C3044] pt-1.5">
                      {track.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Controls: Play/Pause + Reset + Volume */}
          <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                playing
                  ? 'bg-[#F8DFE7] dark:bg-[#36202A] text-[#7D2440] dark:text-[#F3B0C4]'
                  : 'bg-[#9674C4] hover:bg-[#815EB2] text-white'
              }`}
            >
              {playing ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>{remainingSec < MEDITATION_DURATION_SEC && remainingSec > 0 ? 'Retomar' : 'Iniciar 10 min'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Reiniciar timer para 10:00"
              aria-label="Reiniciar meditação para 10 minutos"
              className="w-8 h-8 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-white shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <div className="flex-1 flex items-center gap-1.5 min-w-0">
              <Volume2 className="w-3.5 h-3.5 text-[#697386] dark:text-[#A1A8BD] shrink-0" />
              <input
                type="range"
                min={5}
                max={100}
                value={volume}
                aria-label="Volume da meditação"
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-full accent-[#9674C4] cursor-pointer"
              />
              <span className="font-mono text-[11px] tabular-nums text-[#697386] dark:text-[#A1A8BD] w-8 text-right">
                {volume}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
