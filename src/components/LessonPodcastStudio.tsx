import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Headphones,
  Loader2,
  Music,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Sparkles,
  Timer,
  Users,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Lesson } from '../types/study';
import {
  exportMixedPodcastWav,
  fetchLessonPodcastScript,
  fetchPodcastSegmentAudio,
  PODCAST_MOOD_OPTIONS,
  StudioPodcastMusicEngine,
  type PodcastEpisodeScript,
  type PodcastFormat,
  type PodcastMusicMood,
} from '../utils/podcastAudioEngine';

interface SegmentAudioEntry {
  status: 'idle' | 'loading' | 'ready' | 'error';
  blobUrl?: string;
  arrayBuffer?: ArrayBuffer;
  durationSec?: number;
  error?: string;
}

type PlaybackPhase = 'idle' | 'jingle' | 'speaking' | 'pause' | 'finished';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const LessonPodcastStudio: React.FC<{
  lesson: Lesson;
  subjectName: string;
  offlineMode: boolean;
  onClose?: () => void;
  onStartAudio?: () => void;
}> = ({ lesson, subjectName, offlineMode, onClose, onStartAudio }) => {
  const [format, setFormat] = useState<PodcastFormat>('dupla');
  const [mood, setMood] = useState<PodcastMusicMood>('lofi_focus');
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicVolume, setMusicVolume] = useState(0.32);
  const [pausesEnabled, setPausesEnabled] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [showTranscript, setShowTranscript] = useState(false);

  const [script, setScript] = useState<PodcastEpisodeScript | null>(null);
  const [scriptLoading, setScriptLoading] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);

  const [segmentAudioMap, setSegmentAudioMap] = useState<Record<number, SegmentAudioEntry>>({});
  const [currentSegIdx, setCurrentSegIdx] = useState(0);
  const [phase, setPhase] = useState<PlaybackPhase>('idle');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [pauseRemainingSec, setPauseRemainingSec] = useState(0);
  const [exportingWav, setExportingWav] = useState(false);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const musicEngineRef = useRef<StudioPodcastMusicEngine | null>(null);
  const segmentMapRef = useRef<Record<number, SegmentAudioEntry>>({});
  segmentMapRef.current = segmentAudioMap;

  const pauseTimerRef = useRef<number | null>(null);
  const runTokenRef = useRef(0);
  const scriptRef = useRef<PodcastEpisodeScript | null>(null);
  scriptRef.current = script;
  const playbackRateRef = useRef(playbackRate);
  playbackRateRef.current = playbackRate;
  const pausesEnabledRef = useRef(pausesEnabled);
  pausesEnabledRef.current = pausesEnabled;
  const musicEnabledRef = useRef(musicEnabled);
  musicEnabledRef.current = musicEnabled;

  // Initialize / dispose Web Audio studio music engine & audio element
  useEffect(() => {
    const engine = new StudioPodcastMusicEngine();
    musicEngineRef.current = engine;
    const el = new Audio();
    el.preload = 'auto';
    audioElRef.current = el;

    return () => {
      runTokenRef.current += 1;
      if (pauseTimerRef.current !== null) {
        window.clearInterval(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      el.pause();
      el.src = '';
      engine.dispose();
      // Revoke created object URLs
      Object.values(segmentMapRef.current).forEach((entry) => {
        if (entry.blobUrl) URL.revokeObjectURL(entry.blobUrl);
      });
    };
  }, []);

  // Sync music engine settings live
  useEffect(() => {
    musicEngineRef.current?.setMood(mood);
  }, [mood]);

  useEffect(() => {
    musicEngineRef.current?.setEnabled(musicEnabled);
  }, [musicEnabled]);

  useEffect(() => {
    musicEngineRef.current?.setVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = playbackRate;
      const elWithPitch = audioElRef.current as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      if ('preservesPitch' in elWithPitch) elWithPitch.preservesPitch = true;
      if ('webkitPreservesPitch' in elWithPitch) elWithPitch.webkitPreservesPitch = true;
    }
  }, [playbackRate]);

  // Reset when lesson changes
  useEffect(() => {
    runTokenRef.current += 1;
    if (pauseTimerRef.current !== null) {
      window.clearInterval(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
    }
    musicEngineRef.current?.stopBed();
    Object.values(segmentMapRef.current).forEach((entry) => {
      if (entry.blobUrl) URL.revokeObjectURL(entry.blobUrl);
    });
    setScript(null);
    setSegmentAudioMap({});
    setCurrentSegIdx(0);
    setPhase('idle');
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPauseRemainingSec(0);
    setScriptError(null);
  }, [lesson.id]);

  // Synthesize a single segment if not already ready/loading
  const ensureSegmentAudio = useCallback(
    async (
      targetScript: PodcastEpisodeScript,
      segIdx: number,
      activeFormat: PodcastFormat
    ): Promise<SegmentAudioEntry | null> => {
      const seg = targetScript.segments[segIdx];
      if (!seg) return null;

      const existing = segmentMapRef.current[segIdx];
      if (existing?.status === 'ready' && existing.blobUrl) {
        return existing;
      }

      setSegmentAudioMap((prev) => ({
        ...prev,
        [segIdx]: { status: 'loading' },
      }));

      try {
        const res = await fetchPodcastSegmentAudio({
          format: activeFormat,
          lines: seg.lines,
          caioVoice: 'Charon',
          claraVoice: 'Kore',
        });
        const readyEntry: SegmentAudioEntry = {
          status: 'ready',
          blobUrl: res.blobUrl,
          arrayBuffer: res.arrayBuffer,
          durationSec: res.durationSec,
        };
        setSegmentAudioMap((prev) => ({
          ...prev,
          [segIdx]: readyEntry,
        }));
        return readyEntry;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao gravar áudio do bloco.';
        const errEntry: SegmentAudioEntry = {
          status: 'error',
          error: msg,
        };
        setSegmentAudioMap((prev) => ({
          ...prev,
          [segIdx]: errEntry,
        }));
        return null;
      }
    },
    []
  );

  // Background prefetch of remaining segments sequentially (gentle on API rate limits)
  const prefetchRemainingSegments = useCallback(
    async (
      targetScript: PodcastEpisodeScript,
      startIdx: number,
      activeFormat: PodcastFormat,
      token: number
    ) => {
      for (let i = startIdx; i < targetScript.segments.length; i++) {
        if (runTokenRef.current !== token) return;
        const current = segmentMapRef.current[i];
        if (current?.status === 'ready' || current?.status === 'loading') continue;
        await ensureSegmentAudio(targetScript, i, activeFormat);
      }
    },
    [ensureSegmentAudio]
  );

  const stopPlaybackCompletely = useCallback(() => {
    runTokenRef.current += 1;
    if (pauseTimerRef.current !== null) {
      window.clearInterval(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    musicEngineRef.current?.stopBed();
    setIsPlaying(false);
    setPauseRemainingSec(0);
  }, []);

  const playSegmentAtIndex = useCallback(
    async (
      targetScript: PodcastEpisodeScript,
      segIdx: number,
      activeFormat: PodcastFormat,
      playIntroFirst = false
    ) => {
      const seg = targetScript.segments[segIdx];
      if (!seg) {
        musicEngineRef.current?.setDucking(false);
        if (musicEnabledRef.current) {
          await musicEngineRef.current?.playTransition('outro_fade');
        }
        musicEngineRef.current?.stopBed();
        setPhase('finished');
        setIsPlaying(false);
        return;
      }

      onStartAudio?.();
      const token = ++runTokenRef.current;
      if (pauseTimerRef.current !== null) {
        window.clearInterval(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      setCurrentSegIdx(segIdx);
      setIsPlaying(true);
      setCurrentTime(0);
      setPauseRemainingSec(0);

      // Start gentle background music bed
      musicEngineRef.current?.startBed();

      // Play intro jingle when starting from block 0
      if (playIntroFirst && segIdx === 0 && musicEnabledRef.current) {
        setPhase('jingle');
        musicEngineRef.current?.setDucking(false);
        // Kick off segment 0 synthesis in parallel with intro jingle!
        const audioPromise = ensureSegmentAudio(targetScript, 0, activeFormat);
        await musicEngineRef.current?.playTransition('intro_jingle');
        if (runTokenRef.current !== token) return;
        const entry = await audioPromise;
        if (runTokenRef.current !== token) return;
        if (!entry?.blobUrl) {
          setIsPlaying(false);
          setPhase('idle');
          return;
        }
        // Kick off background prefetch for blocks 1..N while block 0 plays
        void prefetchRemainingSegments(targetScript, 1, activeFormat, token);
        await playLoadedSegmentAudio(targetScript, segIdx, entry.blobUrl, activeFormat, token);
        return;
      }

      // Ensure segment audio is ready
      setPhase('speaking');
      const entry = await ensureSegmentAudio(targetScript, segIdx, activeFormat);
      if (runTokenRef.current !== token) return;
      if (!entry?.blobUrl) {
        setIsPlaying(false);
        setPhase('idle');
        return;
      }

      // Ensure next blocks are prefetching in background
      void prefetchRemainingSegments(targetScript, segIdx + 1, activeFormat, token);
      await playLoadedSegmentAudio(targetScript, segIdx, entry.blobUrl, activeFormat, token);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ensureSegmentAudio, prefetchRemainingSegments, onStartAudio]
  );

  const playLoadedSegmentAudio = async (
    targetScript: PodcastEpisodeScript,
    segIdx: number,
    blobUrl: string,
    activeFormat: PodcastFormat,
    token: number
  ) => {
    const el = audioElRef.current;
    if (!el) return;

    const seg = targetScript.segments[segIdx];
    setPhase('speaking');
    musicEngineRef.current?.setDucking(true);

    el.pause();
    el.src = blobUrl;
    el.playbackRate = playbackRateRef.current;
    const elWithPitch = el as HTMLAudioElement & {
      preservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    if ('preservesPitch' in elWithPitch) elWithPitch.preservesPitch = true;
    if ('webkitPreservesPitch' in elWithPitch) elWithPitch.webkitPreservesPitch = true;

    el.ontimeupdate = () => {
      if (runTokenRef.current !== token) return;
      setCurrentTime(el.currentTime || 0);
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
    };

    el.onloadedmetadata = () => {
      if (runTokenRef.current !== token) return;
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
    };

    el.onended = async () => {
      if (runTokenRef.current !== token) return;
      const hasNext = segIdx + 1 < targetScript.segments.length;

      // Swell music & play musical transition / reflective study pause
      musicEngineRef.current?.setDucking(false);

      if (!hasNext) {
        if (musicEnabledRef.current) {
          setPhase('jingle');
          await musicEngineRef.current?.playTransition('outro_fade');
        }
        if (runTokenRef.current !== token) return;
        musicEngineRef.current?.stopBed();
        setPhase('finished');
        setIsPlaying(false);
        return;
      }

      const pauseSec = pausesEnabledRef.current
        ? Math.max(0, Math.min(10, seg.pauseAfterSec || 0))
        : 0;

      if (musicEnabledRef.current && seg.musicTransition && seg.musicTransition !== 'none') {
        if (seg.musicTransition === 'recall_chime') {
          await musicEngineRef.current?.playTransition('recall_chime');
        } else if (seg.musicTransition === 'chapter_stinger') {
          await musicEngineRef.current?.playTransition('chapter_stinger');
        }
      }
      if (runTokenRef.current !== token) return;

      if (pauseSec > 0) {
        setPhase('pause');
        setPauseRemainingSec(pauseSec);
        await new Promise<void>((resolve) => {
          let left = pauseSec;
          pauseTimerRef.current = window.setInterval(() => {
            if (runTokenRef.current !== token) {
              if (pauseTimerRef.current !== null) {
                window.clearInterval(pauseTimerRef.current);
                pauseTimerRef.current = null;
              }
              resolve();
              return;
            }
            left -= 1;
            setPauseRemainingSec(Math.max(0, left));
            if (left <= 0) {
              if (pauseTimerRef.current !== null) {
                window.clearInterval(pauseTimerRef.current);
                pauseTimerRef.current = null;
              }
              resolve();
            }
          }, 1000);
        });
        if (runTokenRef.current !== token) return;
      }

      // Advance smoothly to next block
      void playSegmentAtIndex(targetScript, segIdx + 1, activeFormat, false);
    };

    try {
      await el.play();
    } catch {
      // Autoplay blocked or interrupted
      setIsPlaying(false);
    }
  };

  const handleGeneratePodcast = async (forceRegenerate = false) => {
    if (offlineMode) {
      setScriptError('Você está no modo offline. Volte online para gerar novos episódios do podcast.');
      return;
    }

    stopPlaybackCompletely();
    setScriptLoading(true);
    setScriptError(null);

    // Revoke previous audio URLs
    Object.values(segmentMapRef.current).forEach((entry) => {
      if (entry.blobUrl) URL.revokeObjectURL(entry.blobUrl);
    });
    setSegmentAudioMap({});

    try {
      const { script: generated } = await fetchLessonPodcastScript({
        lesson,
        subjectName,
        format,
        forceRegenerate,
      });

      setScript(generated);
      if (
        generated.musicMood === 'lofi_focus' ||
        generated.musicMood === 'warm_editorial' ||
        generated.musicMood === 'calm_piano'
      ) {
        setMood(generated.musicMood);
      }
      setScriptLoading(false);

      // Immediately start playing intro + block 0 while prefetching the rest!
      void playSegmentAtIndex(generated, 0, format, true);
    } catch (err) {
      setScriptLoading(false);
      setScriptError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o podcast desta aula agora.'
      );
    }
  };

  const handleTogglePlayPause = () => {
    if (!script) return;
    const el = audioElRef.current;

    if (isPlaying) {
      if (pauseTimerRef.current !== null) {
        window.clearInterval(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      el?.pause();
      musicEngineRef.current?.stopBed();
      setIsPlaying(false);
      return;
    }

    // Resume or restart
    if (phase === 'finished') {
      void playSegmentAtIndex(script, 0, format, true);
      return;
    }
    if (phase === 'pause') {
      void playSegmentAtIndex(script, currentSegIdx + 1, format, false);
      return;
    }
    if (el && el.src && el.paused && el.currentTime > 0 && el.currentTime < (el.duration || 999)) {
      onStartAudio?.();
      musicEngineRef.current?.startBed();
      musicEngineRef.current?.setDucking(true);
      setIsPlaying(true);
      void el.play();
      return;
    }
    void playSegmentAtIndex(script, currentSegIdx, format, currentSegIdx === 0);
  };

  const handleSeekOffset = (deltaSec: number) => {
    const el = audioElRef.current;
    if (!el || !Number.isFinite(el.duration)) return;
    el.currentTime = Math.max(0, Math.min(el.duration, (el.currentTime || 0) + deltaSec));
    setCurrentTime(el.currentTime);
  };

  const handleJumpToSegment = (idx: number) => {
    if (!script || idx < 0 || idx >= script.segments.length) return;
    void playSegmentAtIndex(script, idx, format, false);
  };

  const handleExportFullWav = async () => {
    if (!script || exportingWav) return;
    setExportingWav(true);
    setScriptError(null);
    try {
      const buffers: ArrayBuffer[] = [];
      for (let i = 0; i < script.segments.length; i++) {
        let entry: SegmentAudioEntry | null = segmentMapRef.current[i] ?? null;
        if (!entry || entry.status !== 'ready' || !entry.arrayBuffer) {
          entry = await ensureSegmentAudio(script, i, format);
        }
        if (!entry?.arrayBuffer) {
          throw new Error(`Não foi possível preparar o áudio do bloco ${i + 1} para download.`);
        }
        buffers.push(entry.arrayBuffer);
      }

      const wavBlob = await exportMixedPodcastWav({
        script,
        segmentBuffers: buffers,
        mood,
        includeMusic: musicEnabled,
        includePauses: pausesEnabled,
      });

      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      const safeTitle = (script.episodeTitle || lesson.title)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
      a.href = url;
      a.download = `camaracast-${safeTitle || 'episodio'}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      setScriptError(
        err instanceof Error ? err.message : 'Erro ao exportar o episódio completo.'
      );
    } finally {
      setExportingWav(false);
    }
  };

  // Wire iPhone Lock Screen & Mac Media Keys (MediaSession API)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !script) return;
    const activeSeg = script.segments[currentSegIdx];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeSeg ? `${activeSeg.title} · ${script.episodeTitle}` : script.episodeTitle,
        artist: format === 'dupla' ? 'Prof. Caio Mendes & Clara · CâmaraCast' : 'Prof. Caio Mendes · CâmaraCast',
        album: `${subjectName} · Câmara Quest 2027`,
      });
      navigator.mediaSession.setActionHandler('play', () => handleTogglePlayPause());
      navigator.mediaSession.setActionHandler('pause', () => handleTogglePlayPause());
      navigator.mediaSession.setActionHandler('seekbackward', () => handleSeekOffset(-15));
      navigator.mediaSession.setActionHandler('seekforward', () => handleSeekOffset(15));
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (currentSegIdx > 0) handleJumpToSegment(currentSegIdx - 1);
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (currentSegIdx + 1 < script.segments.length) handleJumpToSegment(currentSegIdx + 1);
      });
    } catch {
      // Ignore MediaSession errors on unsupported browsers
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [script, currentSegIdx, isPlaying, format, subjectName]);

  const readySegmentsCount = useMemo(
    () =>
      Object.values(segmentAudioMap).filter((s) => s.status === 'ready').length,
    [segmentAudioMap]
  );

  const activeSegment = script?.segments[currentSegIdx] ?? null;
  const activeEntry = segmentAudioMap[currentSegIdx];

  return (
    <section className="rounded-2xl bg-gradient-to-br from-[#F7F4FC] via-white to-[#F2F6FC] dark:from-[#1E1A2E] dark:via-[#191B28] dark:to-[#161B2A] border border-[#D8C8F0] dark:border-[#3A3057] p-4 sm:p-6 space-y-5 shadow-sm">
      {/* Studio Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#9674C4] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Radio className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7B58AD] dark:text-[#C8B2F0]">
                CâmaraCast · Estúdio de Áudio
              </span>
              {script && (
                <span className="text-[11px] font-mono text-[#697386] dark:text-[#A1A8BD]">
                  {readySegmentsCount}/{script.segments.length} blocos gravados
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-[#252638] dark:text-[#F1F2F8] leading-snug mt-0.5">
              {script ? script.episodeTitle : `Podcast completo: ${lesson.title}`}
            </h3>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5 leading-relaxed">
              {script
                ? script.subtitle
                : 'Explicação feita sob medida para estudar ouvindo, com vozes neurais de estúdio, trilha suave com redução automática nas falas e pausas de fixação.'}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={() => {
              stopPlaybackCompletely();
              onClose();
            }}
            aria-label="Fechar estúdio de podcast"
            className="p-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Format & Sound Design Configuration Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Format Toggle */}
        <div className="rounded-xl bg-white/80 dark:bg-[#12131C]/70 border border-[#E5E7F0] dark:border-[#2C3044] p-2.5 space-y-1.5">
          <span className="text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD] block">
            Apresentação
          </span>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setFormat('dupla')}
              className={`px-2 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                format === 'dupla'
                  ? 'bg-[#9674C4] text-white'
                  : 'bg-[#F3F4F9] dark:bg-[#1E2130] text-[#4F5A70] dark:text-[#A1A8BD]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Dupla</span>
            </button>
            <button
              type="button"
              onClick={() => setFormat('solo')}
              className={`px-2 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                format === 'solo'
                  ? 'bg-[#9674C4] text-white'
                  : 'bg-[#F3F4F9] dark:bg-[#1E2130] text-[#4F5A70] dark:text-[#A1A8BD]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Solo Caio</span>
            </button>
          </div>
        </div>

        {/* Music Mood Selector */}
        <div className="rounded-xl bg-white/80 dark:bg-[#12131C]/70 border border-[#E5E7F0] dark:border-[#2C3044] p-2.5 space-y-1.5">
          <span className="text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD] flex items-center gap-1">
            <Music className="w-3 h-3 text-[#9674C4]" />
            <span>Trilha & vinhetas</span>
          </span>
          <select
            aria-label="Estilo da trilha musical"
            value={mood}
            onChange={(e) => setMood(e.target.value as PodcastMusicMood)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#1A1C28] text-xs font-medium"
          >
            {PODCAST_MOOD_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} — {opt.subtitle}
              </option>
            ))}
          </select>
        </div>

        {/* Background Music Volume + Mute */}
        <div className="rounded-xl bg-white/80 dark:bg-[#12131C]/70 border border-[#E5E7F0] dark:border-[#2C3044] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD]">
              Volume da música
            </span>
            <button
              type="button"
              onClick={() => setMusicEnabled((v) => !v)}
              className="text-[11px] font-medium text-[#7B58AD] dark:text-[#C8B2F0] inline-flex items-center gap-1"
            >
              {musicEnabled ? (
                <>
                  <Volume2 className="w-3 h-3" />
                  <span>Ligada</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3 h-3" />
                  <span>Muda</span>
                </>
              )}
            </button>
          </div>
          <input
            type="range"
            min={0.05}
            max={0.7}
            step={0.05}
            disabled={!musicEnabled}
            value={musicVolume}
            onChange={(e) => setMusicVolume(Number(e.target.value))}
            aria-label="Volume da música de fundo"
            className="w-full accent-[#9674C4] h-2 cursor-pointer"
          />
        </div>

        {/* Active Recall Pauses Toggle */}
        <div className="rounded-xl bg-white/80 dark:bg-[#12131C]/70 border border-[#E5E7F0] dark:border-[#2C3044] p-2.5 flex flex-col justify-between">
          <span className="text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD] flex items-center gap-1">
            <Timer className="w-3 h-3 text-[#9674C4]" />
            <span>Pausas musicais</span>
          </span>
          <button
            type="button"
            onClick={() => setPausesEnabled((v) => !v)}
            aria-pressed={pausesEnabled}
            className={`mt-1 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              pausesEnabled
                ? 'bg-[#D9F2E5] dark:bg-[#183029] text-[#1D5E41] dark:text-[#9BE2C0] border border-[#B2E1CA] dark:border-[#2A5344]'
                : 'bg-[#F3F4F9] dark:bg-[#1E2130] text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            {pausesEnabled ? 'Pausas de fixação ativas' : 'Sem pausas entre blocos'}
          </button>
        </div>
      </div>

      {scriptError && (
        <div className="rounded-xl bg-[#FCE8EE] dark:bg-[#351D26] border border-[#F2C2D0] dark:border-[#5D2E3F] px-4 py-3 text-xs text-[#8F2848] dark:text-[#F6B4C8]">
          {scriptError}
        </div>
      )}

      {/* Pre-generation CTA */}
      {!script && (
        <div className="rounded-2xl bg-white/90 dark:bg-[#131520] border border-[#E5E7F0] dark:border-[#2C3044] p-5 text-center space-y-3">
          <p className="text-sm text-[#3A4154] dark:text-[#CFD4E3] max-w-xl mx-auto leading-relaxed">
            {format === 'dupla'
              ? 'O Prof. Caio Mendes e a Clara vão conduzir um episódio completo cobrindo todos os capítulos desta aula, com exemplos em áudio, vinhetas musicais e pausa de memória ativa.'
              : 'O Prof. Caio Mendes vai conduzir um episódio solo focado cobrindo 100% desta aula, com trilha suave de estúdio e pausas guiadas para fixação.'}
          </p>
          <button
            type="button"
            disabled={scriptLoading}
            onClick={() => void handleGeneratePodcast(false)}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            {scriptLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Escrevendo roteiro completo do episódio...</span>
              </>
            ) : (
              <>
                <Headphones className="w-4 h-4" />
                <span>Gerar e ouvir podcast da aula</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Active Podcast Player */}
      {script && (
        <div className="space-y-4">
          {/* Now Playing Deck */}
          <div className="rounded-2xl bg-white dark:bg-[#141622] border border-[#E5E7F0] dark:border-[#2C3044] p-4 sm:p-5 space-y-4">
            {/* Phase / Block Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7B58AD] dark:text-[#C8B2F0]">
                  {phase === 'jingle'
                    ? 'Vinheta musical de estúdio'
                    : phase === 'pause'
                    ? `Pausa musical de fixação · ${pauseRemainingSec}s`
                    : phase === 'finished'
                    ? 'Episódio concluído'
                    : `Bloco ${currentSegIdx + 1} de ${script.segments.length}`}
                </p>
                <h4 className="text-sm sm:text-base font-semibold text-[#252638] dark:text-[#F1F2F8] truncate">
                  {activeSegment?.title}
                </h4>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <select
                  aria-label="Velocidade do podcast"
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  className="px-2 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#1A1C28] text-xs font-mono"
                >
                  <option value={0.85}>0.85x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.15}>1.15x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={1.75}>1.75x</option>
                  <option value={2}>2.0x</option>
                </select>

                <button
                  type="button"
                  disabled={exportingWav}
                  onClick={() => void handleExportFullWav()}
                  title="Baixar episódio completo mixado com música e pausas (.wav)"
                  className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  {exportingWav ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9674C4]" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#9674C4]" />
                  )}
                  <span className="hidden sm:inline">
                    {exportingWav ? 'Mixando...' : 'Baixar .wav'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={scriptLoading}
                  onClick={() => void handleGeneratePodcast(true)}
                  title="Gerar um novo roteiro de podcast com o formato atual"
                  className="p-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-white transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${scriptLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Reflective Pause Banner (when in active-recall pause countdown) */}
            {phase === 'pause' && (
              <div className="rounded-xl bg-[#F5E8BB]/60 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#5D4D28] p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#5B4716] dark:text-[#F0D890] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Pausa de fixação · Responda mentalmente ({pauseRemainingSec}s)</span>
                  </p>
                  {activeSegment?.pausePrompt && (
                    <p className="text-xs text-[#4A3B14] dark:text-[#E8D5A0]">
                      {activeSegment.pausePrompt}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleJumpToSegment(currentSegIdx + 1)}
                  className="px-3 py-1.5 rounded-lg bg-[#5B4716] text-white text-xs font-medium shrink-0"
                >
                  Próximo bloco
                </button>
              </div>
            )}

            {/* Loading audio state for active segment */}
            {activeEntry?.status === 'loading' && phase !== 'jingle' && (
              <div className="flex items-center gap-2 text-xs text-[#7B58AD] dark:text-[#C8B2F0] bg-[#EFE9FA] dark:bg-[#251E38] px-3.5 py-2.5 rounded-xl">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Gravando vozes de estúdio do bloco {currentSegIdx + 1}...</span>
              </div>
            )}

            {/* Scrubbable Progress Bar */}
            <div className="space-y-1">
              <input
                type="range"
                min={0}
                max={Math.max(1, duration || activeEntry?.durationSec || 1)}
                step={0.25}
                value={Math.min(currentTime, Math.max(1, duration || activeEntry?.durationSec || 1))}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  if (audioElRef.current) audioElRef.current.currentTime = next;
                  setCurrentTime(next);
                }}
                aria-label="Progresso do bloco atual"
                className="w-full accent-[#9674C4] h-2 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-[#697386] dark:text-[#A1A8BD] tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration || activeEntry?.durationSec || 0)}</span>
              </div>
            </div>

            {/* Big Touch-Friendly Transport Controls */}
            <div className="flex items-center justify-center gap-3 sm:gap-5 pt-1">
              <button
                type="button"
                disabled={currentSegIdx === 0}
                onClick={() => handleJumpToSegment(currentSegIdx - 1)}
                aria-label="Bloco anterior"
                className="p-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] disabled:opacity-40 hover:border-[#9674C4] transition-colors"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleSeekOffset(-15)}
                aria-label="Voltar 15 segundos"
                className="px-2.5 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs font-mono inline-flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>15s</span>
              </button>

              <button
                type="button"
                onClick={handleTogglePlayPause}
                aria-label={isPlaying ? 'Pausar podcast' : 'Tocar podcast'}
                className="w-13 h-13 rounded-full bg-[#9674C4] hover:bg-[#815EB2] text-white flex items-center justify-center shadow-md transition-transform active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSeekOffset(15)}
                aria-label="Avançar 15 segundos"
                className="px-2.5 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs font-mono inline-flex items-center gap-1 transition-colors"
              >
                <span>15s</span>
                <RotateCw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={currentSegIdx >= script.segments.length - 1}
                onClick={() => handleJumpToSegment(currentSegIdx + 1)}
                aria-label="Próximo bloco"
                className="p-2.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] disabled:opacity-40 hover:border-[#9674C4] transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Key Takeaway of Current Block */}
            {activeSegment?.keyTakeaway && (
              <div className="rounded-xl bg-[#F6F2FC] dark:bg-[#221D33] border border-[#E2D6F5] dark:border-[#3A3057] px-3.5 py-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7B58AD] dark:text-[#C8B2F0]">
                  Ideia-chave deste bloco
                </p>
                <p className="text-xs sm:text-sm text-[#252638] dark:text-[#F1F2F8] mt-0.5 leading-relaxed">
                  {activeSegment.keyTakeaway}
                </p>
              </div>
            )}
          </div>

          {/* Episode Chapter Playlist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#4F5A70] dark:text-[#B9C5DA]">
                Blocos do episódio ({script.segments.length})
              </p>
              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                className="text-xs font-medium text-[#7B58AD] dark:text-[#C8B2F0] inline-flex items-center gap-1 hover:underline"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{showTranscript ? 'Ocultar roteiro' : 'Acompanhar roteiro'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {script.segments.map((seg, idx) => {
                const entry = segmentAudioMap[idx];
                const isCurrent = idx === currentSegIdx;
                return (
                  <button
                    key={seg.id || idx}
                    type="button"
                    onClick={() => handleJumpToSegment(idx)}
                    className={`text-left rounded-xl p-3 border transition-all flex items-center justify-between gap-2.5 ${
                      isCurrent
                        ? 'bg-[#EAE2F8]/80 dark:bg-[#2A2242] border-[#9674C4] text-[#252638] dark:text-white'
                        : 'bg-white/80 dark:bg-[#141622] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#C9B3EC] text-[#3A4154] dark:text-[#CFD4E3]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono text-[#7B58AD] dark:text-[#C8B2F0]">
                          0{idx + 1}
                        </span>
                        <span className="text-xs font-semibold truncate">{seg.title}</span>
                      </div>
                      <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] truncate mt-0.5">
                        {seg.pauseAfterSec > 0
                          ? `Com pausa musical de ${seg.pauseAfterSec}s`
                          : 'Encerramento musical'}
                      </p>
                    </div>
                    <div className="shrink-0">
                      {entry?.status === 'loading' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#9674C4]" />
                      ) : entry?.status === 'ready' ? (
                        <span className="text-[11px] font-mono text-[#3C9A6E] dark:text-[#7CD6AB] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {entry.durationSec ? formatTime(entry.durationSec) : ''}
                        </span>
                      ) : (
                        <Play className="w-3.5 h-3.5 text-[#8E96AD]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Synchronized Script Transcript */}
          {showTranscript && activeSegment && (
            <div className="rounded-xl bg-white dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2.5 max-h-72 overflow-y-auto">
              <p className="text-xs font-semibold text-[#7B58AD] dark:text-[#C8B2F0]">
                Roteiro · {activeSegment.title}
              </p>
              {activeSegment.lines.map((line, idx) => (
                <div key={idx} className="text-xs sm:text-sm leading-relaxed">
                  <span
                    className={`font-semibold mr-1.5 ${
                      line.speaker === 'Clara'
                        ? 'text-[#3C9A6E] dark:text-[#7CD6AB]'
                        : 'text-[#7B58AD] dark:text-[#C8B2F0]'
                    }`}
                  >
                    {line.speaker === 'Clara' ? 'Clara:' : 'Prof. Caio:'}
                  </span>
                  <span className="text-[#2E3446] dark:text-[#DCE0EC]">
                    {line.text.replace(/<breath>/g, '').trim()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
