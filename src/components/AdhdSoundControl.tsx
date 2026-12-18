import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Brain,
  Coffee,
  Headphones,
  Pause,
  Play,
  Trees,
  Volume2,
  X,
} from 'lucide-react';
import {
  ADHD_SOUND_TRACKS,
  adhdAudioEngine,
  type AdhdSoundMode,
} from '../utils/adhdAudioEngine';

export const AdhdSoundControl: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [categoryTab, setCategoryTab] = useState<'cientifico' | 'natureza'>('cientifico');
  const [selectedMode, setSelectedMode] = useState<AdhdSoundMode>('brown');
  const [volume, setVolume] = useState<number>(38);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Sync play state if Meditation takes over or audio stops externally
  useEffect(() => {
    return adhdAudioEngine.subscribe(({ channel, mode }) => {
      if (channel === 'study' && mode) {
        setPlaying(true);
        setSelectedMode(mode as AdhdSoundMode);
      } else {
        setPlaying(false);
      }
    });
  }, []);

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

  const currentTrack =
    ADHD_SOUND_TRACKS.find((t) => t.id === selectedMode) ?? ADHD_SOUND_TRACKS[0];

  const visibleTracks = ADHD_SOUND_TRACKS.filter((t) => t.category === categoryTab);

  const handleTogglePlay = () => {
    if (playing) {
      adhdAudioEngine.stop();
    } else {
      adhdAudioEngine.start(selectedMode, volume / 100);
    }
  };

  const handleSelectMode = (mode: AdhdSoundMode) => {
    setSelectedMode(mode);
    adhdAudioEngine.start(mode, volume / 100);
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
        title="Sons de estudo: científicos para TDAH, chuva fraca, jardim, cafeteria calma e livraria com música suave"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
          playing
            ? 'bg-[#D9F2E5]/75 dark:bg-[#183029] border-[#A7DFC2] dark:border-[#2A5344] text-[#1D5C3E] dark:text-[#98E2BD]'
            : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#4F5A70] dark:text-[#B9C5DA] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-[#F1F2F8]'
        }`}
      >
        {playing ? (
          <AudioLines className="w-3.5 h-3.5 shrink-0 animate-pulse" />
        ) : (
          <Headphones className="w-3.5 h-3.5 shrink-0 text-[#7B58AD] dark:text-[#C5AEED]" />
        )}
        <span className="hidden md:inline">
          {playing ? `Som · ${currentTrack.shortLabel}` : 'Sons TDAH'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Sons de concentração para estudo"
          className="absolute right-0 top-full mt-2 z-50 w-[330px] sm:w-[374px] rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-xl p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
                Sons para Estudo &amp; Foco TDAH
              </h3>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                Científicos, natureza e ambientes calmos (100% offline).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar painel de sons"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#697386] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Category Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#ECEEF5] dark:bg-[#222536]">
            <button
              type="button"
              onClick={() => setCategoryTab('cientifico')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                categoryTab === 'cientifico'
                  ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                  : 'text-[#697386] dark:text-[#A1A8BD]'
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              <span>Científicos TDAH</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryTab('natureza')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                categoryTab === 'natureza'
                  ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                  : 'text-[#697386] dark:text-[#A1A8BD]'
              }`}
            >
              <Trees className="w-3.5 h-3.5" />
              <span>Natureza &amp; Locais</span>
            </button>
          </div>

          {/* Track List */}
          <div className="space-y-1.5 max-h-[275px] overflow-y-auto pr-0.5">
            {visibleTracks.map((track) => {
              const active = selectedMode === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectMode(track.id)}
                  className={`w-full text-left rounded-xl border p-2.5 transition-colors ${
                    active
                      ? 'bg-[#E9DFF8]/55 dark:bg-[#2D2340] border-[#9674C4]'
                      : 'bg-[#F8F9FC] dark:bg-[#12131C] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#C5AEED]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8] inline-flex items-center gap-1.5">
                      {track.id === 'cafeteria_calma' && (
                        <Coffee className="w-3.5 h-3.5 text-[#8E674A] shrink-0" />
                      )}
                      <span>{track.title}</span>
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
                      {track.scienceNote}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Play/Pause + Volume Slider */}
          <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center gap-3">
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
                  <span>Tocar</span>
                </>
              )}
            </button>

            <div className="flex-1 flex items-center gap-2">
              <Volume2 className="w-3.5 h-3.5 text-[#697386] dark:text-[#A1A8BD] shrink-0" />
              <input
                type="range"
                min={5}
                max={100}
                value={volume}
                aria-label="Volume do som de concentração"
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
