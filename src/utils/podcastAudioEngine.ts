import type { Lesson } from '../types/study';
import {
  getCachedAudioClip,
  getCachedPodcastScript,
  saveCachedAudioClip,
  saveCachedPodcastScript,
} from './podcastCache';

export type TtsVoiceId = 'Charon' | 'Kore' | 'Puck' | 'Fenrir' | 'Zephyr';
export type PodcastFormat = 'dupla' | 'solo';
export type PodcastMusicMood = 'lofi_focus' | 'warm_editorial' | 'calm_piano';
export type PodcastTransitionKind =
  | 'intro_jingle'
  | 'chapter_stinger'
  | 'recall_chime'
  | 'none'
  | 'outro_fade';

export interface PodcastLine {
  speaker: 'Caio' | 'Clara';
  text: string;
  style?: string;
}

export interface PodcastSegment {
  id: string;
  title: string;
  kind: 'intro' | 'topic' | 'pause_recall' | 'trap_alert' | 'outro';
  musicTransition: PodcastTransitionKind;
  pauseAfterSec: number;
  pausePrompt?: string;
  keyTakeaway: string;
  lines: PodcastLine[];
}

export interface PodcastEpisodeScript {
  episodeTitle: string;
  subtitle: string;
  estimatedMinutes: number;
  musicMood: PodcastMusicMood;
  segments: PodcastSegment[];
}

export const TTS_VOICE_OPTIONS: Array<{
  id: TtsVoiceId;
  label: string;
  role: string;
}> = [
  { id: 'Charon', label: 'Prof. Caio', role: 'Grave · Estúdio didático' },
  { id: 'Kore', label: 'Clara', role: 'Clara · Jornalística' },
  { id: 'Puck', label: 'Lucas', role: 'Dinâmica · Enérgica' },
  { id: 'Zephyr', label: 'Helena', role: 'Suave · Calma' },
];

export const PODCAST_MOOD_OPTIONS: Array<{
  id: PodcastMusicMood;
  label: string;
  subtitle: string;
}> = [
  { id: 'lofi_focus', label: 'Lo-fi Estúdio', subtitle: 'Acordes quentes de Rhodes' },
  { id: 'warm_editorial', label: 'Editorial Câmara', subtitle: 'Trilha jornalística suave' },
  { id: 'calm_piano', label: 'Piano Calmo', subtitle: 'Felt piano minimalista' },
];

function quickHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}_${input.length.toString(36)}`;
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = String(base64 || '')
    .replace(/^data:[^;]+;base64,/i, '')
    .replace(/[^A-Za-z0-9+/=]/g, '');
  const binary = atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Safari-safe JSON fetch wrapper: reads text first so HTML error pages / gateway timeouts
 * NEVER throw Safari's cryptic "The string did not match the expected pattern." error.
 */
async function safeFetchJson<T extends { error?: string }>(
  url: string,
  body: Record<string, unknown>,
  fallbackError: string
): Promise<T> {
  let resp: Response;
  try {
    resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Sem conexão com o servidor de áudio. Verifique seu Wi-Fi e tente novamente.');
  }

  const rawText = await resp.text();
  if (!rawText || !rawText.trim()) {
    throw new Error(fallbackError);
  }

  let parsed: T;
  try {
    parsed = JSON.parse(rawText) as T;
  } catch {
    // Server returned HTML (e.g., proxy timeout, 502/504, or app update in progress)
    if (resp.status === 404 || resp.status === 502 || resp.status === 503 || resp.status === 504) {
      throw new Error(
        'O servidor de áudio está atualizando. Recarregue a página uma vez e aperte o play novamente.'
      );
    }
    throw new Error(fallbackError);
  }

  if (!resp.ok) {
    throw new Error(parsed.error || fallbackError);
  }
  return parsed;
}

/**
 * Safari-safe audio fetch helper:
 * - Requests raw binary `audio/wav` (33% smaller, zero JSON.parse/atob overhead on iPhone Safari)
 * - Falls back gracefully to JSON if server returns JSON
 * - Automatically retries once on transient 502/503/504/network blips
 */
async function fetchAudioBinaryOrJson(
  url: string,
  body: Record<string, unknown>,
  fallbackError: string
): Promise<{
  arrayBuffer: ArrayBuffer;
  mimeType: string;
  durationSec: number;
  cached: boolean;
}> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => window.setTimeout(r, 650));
    }

    let resp: Response;
    try {
      resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'audio/wav, application/json',
        },
        body: JSON.stringify(body),
      });
    } catch {
      lastError = new Error(
        'Sem conexão com o servidor de áudio. Verifique seu Wi-Fi e tente novamente.'
      );
      continue;
    }

    const contentType = (resp.headers.get('content-type') || '').toLowerCase();

    if (resp.ok && contentType.includes('audio/')) {
      const arrayBuffer = await resp.arrayBuffer();
      if (arrayBuffer.byteLength > 44) {
        const headerDur = Number(resp.headers.get('x-audio-duration') || '0');
        const durationSec =
          Number.isFinite(headerDur) && headerDur > 0
            ? headerDur
            : Number(((arrayBuffer.byteLength - 44) / 48000).toFixed(2));
        return {
          arrayBuffer,
          mimeType: 'audio/wav',
          durationSec,
          cached: resp.headers.get('x-audio-cached') === '1',
        };
      }
      lastError = new Error(fallbackError);
      continue;
    }

    // Parse JSON or HTML error safely without Safari pattern-match exceptions
    const rawText = await resp.text();
    let parsed: {
      audioBase64?: string;
      mimeType?: string;
      durationSec?: number;
      cached?: boolean;
      error?: string;
    } | null = null;

    if (rawText && rawText.trim()) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
    }

    if (resp.ok && parsed?.audioBase64) {
      const arrayBuffer = base64ToArrayBuffer(parsed.audioBase64);
      if (arrayBuffer.byteLength > 44) {
        return {
          arrayBuffer,
          mimeType: parsed.mimeType || 'audio/wav',
          durationSec: parsed.durationSec || Number(((arrayBuffer.byteLength - 44) / 48000).toFixed(2)),
          cached: Boolean(parsed.cached),
        };
      }
    }

    const retryable =
      resp.status === 429 ||
      resp.status === 502 ||
      resp.status === 503 ||
      resp.status === 504;

    if (!parsed && (resp.status === 404 || retryable)) {
      lastError = new Error(
        'O servidor de áudio está atualizando. Recarregue a página uma vez e aperte o play novamente.'
      );
    } else {
      lastError = new Error(parsed?.error || fallbackError);
    }

    if (!retryable) break;
  }

  throw lastError ?? new Error(fallbackError);
}

export async function fetchNeuralTtsAudio(params: {
  text: string;
  voice?: TtsVoiceId;
  style?: string;
}): Promise<{
  arrayBuffer: ArrayBuffer;
  blobUrl: string;
  durationSec: number;
  cached: boolean;
}> {
  const voice = params.voice ?? 'Charon';
  const cacheKey = `tts_v2:${voice}:${quickHash(params.text)}`;

  const localCached = await getCachedAudioClip(cacheKey).catch(() => null);
  if (localCached && localCached.buffer.byteLength > 44) {
    const blob = new Blob([localCached.buffer], { type: localCached.mimeType });
    return {
      arrayBuffer: localCached.buffer,
      blobUrl: URL.createObjectURL(blob),
      durationSec: localCached.durationSec,
      cached: true,
    };
  }

  const audio = await fetchAudioBinaryOrJson(
    '/api/ai/tts',
    {
      text: params.text,
      voice,
      style: params.style,
    },
    'Não foi possível gerar a voz de estúdio agora. Tente novamente em instantes.'
  );

  void saveCachedAudioClip(
    cacheKey,
    audio.arrayBuffer.slice(0),
    audio.mimeType,
    audio.durationSec
  ).catch(() => undefined);

  const blob = new Blob([audio.arrayBuffer], { type: audio.mimeType });
  return {
    arrayBuffer: audio.arrayBuffer,
    blobUrl: URL.createObjectURL(blob),
    durationSec: audio.durationSec,
    cached: audio.cached,
  };
}

export async function fetchLessonPodcastScript(params: {
  lesson: Lesson;
  subjectName: string;
  format: PodcastFormat;
  forceRegenerate?: boolean;
}): Promise<{ script: PodcastEpisodeScript; cached: boolean }> {
  const { lesson, subjectName, format, forceRegenerate } = params;
  const contentSig = quickHash(
    `${lesson.id}|${lesson.title}|${lesson.chapters
      .map((c) => `${c.title}:${c.paragraphs.length}`)
      .join('|')}`
  );
  const cacheKey = `script_v1:${format}:${lesson.id}:${contentSig}`;

  if (!forceRegenerate) {
    const localScript = await getCachedPodcastScript<PodcastEpisodeScript>(cacheKey).catch(
      () => null
    );
    if (localScript && Array.isArray(localScript.segments) && localScript.segments.length > 0) {
      return { script: localScript, cached: true };
    }
  }

  const data = await safeFetchJson<{
    script?: PodcastEpisodeScript;
    cached?: boolean;
    error?: string;
  }>(
    '/api/ai/podcast/script',
    {
      lessonId: lesson.id,
      subjectName,
      lessonTitle: lesson.title,
      format,
      forceRegenerate: Boolean(forceRegenerate),
      panorama: lesson.panorama,
      chapters: lesson.chapters.map((ch) => ({
        title: ch.title,
        summaryLead: ch.didacticSummaryLead,
        paragraphs: ch.paragraphs,
        strategicHighlights: [
          ...(ch.strategicHighlights ?? []),
          ...(ch.didacticWatchout ? [`Pegadinha Cebraspe: ${ch.didacticWatchout}`] : []),
        ],
        takeaways: ch.didacticTakeaways ?? [],
        comparativeTable: ch.comparativeTable,
      })),
      turboReview: lesson.turboReview,
      activeRecall: lesson.activeRecall,
    },
    'Não foi possível criar uma nova versão do roteiro agora. Usando o roteiro pronto da aula.'
  );

  if (!data.script) {
    throw new Error(data.error || 'Falha ao criar o roteiro do podcast.');
  }

  void saveCachedPodcastScript(cacheKey, data.script).catch(() => undefined);
  return { script: data.script, cached: Boolean(data.cached) };
}

export async function fetchPodcastSegmentAudio(params: {
  format: PodcastFormat;
  lines: PodcastLine[];
  caioVoice?: TtsVoiceId;
  claraVoice?: TtsVoiceId;
}): Promise<{
  arrayBuffer: ArrayBuffer;
  blobUrl: string;
  durationSec: number;
  cached: boolean;
}> {
  const caioVoice = params.caioVoice ?? 'Charon';
  const claraVoice = params.claraVoice ?? 'Kore';
  const cacheKey = `podseg_v2:${params.format}:${caioVoice}:${claraVoice}:${quickHash(
    JSON.stringify(params.lines)
  )}`;

  const localCached = await getCachedAudioClip(cacheKey).catch(() => null);
  if (localCached && localCached.buffer.byteLength > 44) {
    const blob = new Blob([localCached.buffer], { type: localCached.mimeType });
    return {
      arrayBuffer: localCached.buffer,
      blobUrl: URL.createObjectURL(blob),
      durationSec: localCached.durationSec,
      cached: true,
    };
  }

  const audio = await fetchAudioBinaryOrJson(
    '/api/ai/podcast/segment-audio',
    {
      format: params.format,
      lines: params.lines,
      caioVoice,
      claraVoice,
    },
    'Não foi possível gravar o áudio deste bloco agora. Tente novamente em alguns segundos.'
  );

  void saveCachedAudioClip(
    cacheKey,
    audio.arrayBuffer.slice(0),
    audio.mimeType,
    audio.durationSec
  ).catch(() => undefined);

  const blob = new Blob([audio.arrayBuffer], { type: audio.mimeType });
  return {
    arrayBuffer: audio.arrayBuffer,
    blobUrl: URL.createObjectURL(blob),
    durationSec: audio.durationSec,
    cached: audio.cached,
  };
}

// ============================================================================
// STUDIO PODCAST MUSIC BED, TRANSITION STINGERS & AUTO-DUCKING ENGINE
// ============================================================================

const CHORD_PROGRESSIONS: Record<PodcastMusicMood, number[][]> = {
  // Warm Lo-fi Rhodes Maj9 / Min9 progression (Fmaj9 -> Em7 -> Dm9 -> Cmaj9)
  lofi_focus: [
    [174.61, 220.0, 261.63, 329.63, 392.0],
    [164.81, 196.0, 246.94, 293.66, 392.0],
    [146.83, 174.61, 220.0, 261.63, 329.63],
    [130.81, 164.81, 196.0, 246.94, 293.66],
  ],
  // Editorial Journalism Warmth (Cmaj7 -> Am9 -> Fmaj7 -> G6)
  warm_editorial: [
    [130.81, 196.0, 246.94, 329.63],
    [110.0, 164.81, 196.0, 246.94],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 329.63],
  ],
  // Minimalist Felt Piano (Dmaj9 -> Bm7 -> Gmaj7 -> Asus4)
  calm_piano: [
    [146.83, 220.0, 277.18, 329.63],
    [123.47, 185.0, 220.0, 293.66],
    [196.0, 246.94, 293.66, 369.99],
    [220.0, 293.66, 329.63, 440.0],
  ],
};

export class StudioPodcastMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bedGain: GainNode | null = null;
  private stingerGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private chordIndex = 0;
  private isBedRunning = false;
  private mood: PodcastMusicMood = 'lofi_focus';
  private enabled = true;
  private baseVolume = 0.28; // User slider 0..1
  private isSpeaking = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;

      // Subtle low-pass filter so the background music feels warm & velvet-like behind voices
      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 1850;
      warmFilter.Q.value = 0.6;

      this.bedGain = this.ctx.createGain();
      this.bedGain.gain.value = 0.0001;

      this.stingerGain = this.ctx.createGain();
      this.stingerGain.gain.value = 0.35;

      this.bedGain.connect(warmFilter);
      warmFilter.connect(this.masterGain);
      this.stingerGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMood(mood: PodcastMusicMood): void {
    this.mood = mood;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.updateBedGain(0.35);
  }

  public setVolume(vol: number): void {
    this.baseVolume = Math.max(0, Math.min(1, vol));
    this.updateBedGain(0.2);
  }

  public setDucking(speaking: boolean): void {
    this.isSpeaking = speaking;
    this.updateBedGain(speaking ? 0.5 : 0.7);
  }

  private updateBedGain(rampSec: number): void {
    if (!this.ctx || !this.bedGain) return;
    const now = this.ctx.currentTime;
    const target = !this.enabled || !this.isBedRunning
      ? 0.0001
      : this.isSpeaking
      ? Math.max(0.012, this.baseVolume * 0.16)
      : Math.max(0.03, this.baseVolume * 0.52);
    this.bedGain.gain.cancelScheduledValues(now);
    this.bedGain.gain.setValueAtTime(Math.max(0.0001, this.bedGain.gain.value), now);
    this.bedGain.gain.linearRampToValueAtTime(target, now + rampSec);
  }

  public startBed(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.isBedRunning) {
      this.updateBedGain(0.4);
      return;
    }
    this.isBedRunning = true;
    this.updateBedGain(0.8);
    this.triggerNextChord();
    this.loopTimer = window.setInterval(() => {
      if (this.isBedRunning) {
        this.triggerNextChord();
      }
    }, 3600);
  }

  public stopBed(): void {
    this.isBedRunning = false;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.updateBedGain(0.5);
  }

  private triggerNextChord(): void {
    if (!this.ctx || !this.bedGain || !this.enabled) return;
    const progression = CHORD_PROGRESSIONS[this.mood] ?? CHORD_PROGRESSIONS.lofi_focus;
    const chord = progression[this.chordIndex % progression.length];
    this.chordIndex += 1;

    const now = this.ctx.currentTime;
    const duration = 3.9;

    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.bedGain) return;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      // Blend warm sine + gentle triangle on upper notes for Rhodes/Felt Piano timbre
      osc.type = idx === 0 ? 'sine' : this.mood === 'calm_piano' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const startOffset = idx * 0.045;
      const peak = (idx === 0 ? 0.16 : 0.09) / Math.sqrt(chord.length);
      noteGain.gain.setValueAtTime(0.0001, now + startOffset);
      noteGain.gain.linearRampToValueAtTime(peak, now + startOffset + 0.35);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(noteGain);
      noteGain.connect(this.bedGain);

      osc.start(now + startOffset);
      osc.stop(now + duration + 0.05);
    });
  }

  /**
   * Plays a studio podcast transition motif and returns a Promise resolving when complete.
   */
  public async playTransition(kind: PodcastTransitionKind): Promise<void> {
    if (kind === 'none' || !this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.stingerGain) return;

    const now = ctx.currentTime;
    const volScale = Math.max(0.15, this.baseVolume * 0.9);

    const playNote = (
      freq: number,
      startOffset: number,
      dur: number,
      amp: number,
      type: OscillatorType = 'triangle'
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(amp * volScale, now + startOffset + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);

      osc.connect(gain);
      gain.connect(this.stingerGain!);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.05);
    };

    if (kind === 'intro_jingle') {
      // Uplifting 5-note journalistic studio signature
      const notes = [261.63, 329.63, 392.0, 493.88, 523.25];
      notes.forEach((f, i) => playNote(f, i * 0.19, 1.3, 0.24, 'triangle'));
      playNote(130.81, 0, 2.2, 0.28, 'sine');
      await new Promise((r) => window.setTimeout(r, 1750));
      return;
    }

    if (kind === 'chapter_stinger') {
      // Crisp 3-note NPR-style topic shift chime
      playNote(392.0, 0, 0.65, 0.22, 'sine');
      playNote(493.88, 0.16, 0.75, 0.22, 'triangle');
      playNote(587.33, 0.34, 1.0, 0.24, 'sine');
      await new Promise((r) => window.setTimeout(r, 1150));
      return;
    }

    if (kind === 'recall_chime') {
      // Gentle reflective study bell signaling active recall pause
      playNote(523.25, 0, 1.4, 0.24, 'sine');
      playNote(659.25, 0.14, 1.6, 0.18, 'sine');
      await new Promise((r) => window.setTimeout(r, 850));
      return;
    }

    if (kind === 'outro_fade') {
      // Warm resolving cadence
      playNote(523.25, 0, 1.2, 0.2, 'sine');
      playNote(493.88, 0.28, 1.2, 0.18, 'sine');
      playNote(392.0, 0.56, 1.8, 0.22, 'triangle');
      playNote(261.63, 0.56, 2.1, 0.24, 'sine');
      await new Promise((r) => window.setTimeout(r, 2000));
    }
  }

  public dispose(): void {
    this.stopBed();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.bedGain = null;
      this.stingerGain = null;
    }
  }
}

/**
 * Encodes an AudioBuffer (mono or stereo) into a downloadable 16-bit PCM WAV Blob.
 */
function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/**
 * Mixes all podcast segments + musical intro/transitions + ducked background music bed + pauses
 * offline into a single downloadable .wav episode file.
 */
export async function exportMixedPodcastWav(params: {
  script: PodcastEpisodeScript;
  segmentBuffers: ArrayBuffer[];
  mood: PodcastMusicMood;
  includeMusic: boolean;
  includePauses: boolean;
}): Promise<Blob> {
  const sampleRate = 24000;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const decodeCtx = new AudioCtx({ sampleRate });

  const decodedSegments: AudioBuffer[] = [];
  for (const buf of params.segmentBuffers) {
    // Copy buffer because decodeAudioData detaches the passed ArrayBuffer
    const copy = buf.slice(0);
    const decoded = await decodeCtx.decodeAudioData(copy);
    decodedSegments.push(decoded);
  }
  await decodeCtx.close();

  // Compute timeline with intro jingle + speech + pauses + transitions + outro
  const timeline: Array<{
    startSec: number;
    durationSec: number;
    buffer: AudioBuffer;
    pauseAfterSec: number;
    transition: PodcastTransitionKind;
  }> = [];

  let cursor = params.includeMusic ? 2.0 : 0.4;
  for (let i = 0; i < decodedSegments.length; i++) {
    const seg = params.script.segments[i];
    const pauseSec = params.includePauses ? Math.max(0, Math.min(8, seg?.pauseAfterSec ?? 2)) : 0.6;
    const transition: PodcastTransitionKind = seg?.musicTransition ?? 'none';
    timeline.push({
      startSec: cursor,
      durationSec: decodedSegments[i].duration,
      buffer: decodedSegments[i],
      pauseAfterSec: pauseSec,
      transition,
    });
    cursor += decodedSegments[i].duration + pauseSec + (params.includeMusic ? 0.6 : 0.2);
  }
  const totalSec = cursor + (params.includeMusic ? 2.5 : 0.5);

  const offline = new OfflineAudioContext(1, Math.ceil(totalSec * sampleRate), sampleRate);

  // Schedule all spoken segments at full studio clarity
  for (const item of timeline) {
    const src = offline.createBufferSource();
    src.buffer = item.buffer;
    src.connect(offline.destination);
    src.start(item.startSec);
  }

  // Schedule warm background music bed with auto-ducking & transition chimes
  if (params.includeMusic) {
    const bedGain = offline.createGain();
    const filter = offline.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1750;
    bedGain.connect(filter);
    filter.connect(offline.destination);

    // Build ducking envelope across the entire episode
    bedGain.gain.setValueAtTime(0.001, 0);
    bedGain.gain.linearRampToValueAtTime(0.18, 0.8);
    for (const item of timeline) {
      bedGain.gain.linearRampToValueAtTime(0.045, Math.max(0.1, item.startSec - 0.2));
      bedGain.gain.setValueAtTime(0.045, item.startSec + item.durationSec);
      bedGain.gain.linearRampToValueAtTime(0.16, item.startSec + item.durationSec + 0.45);
    }
    bedGain.gain.linearRampToValueAtTime(0.001, totalSec);

    const prog = CHORD_PROGRESSIONS[params.mood] ?? CHORD_PROGRESSIONS.lofi_focus;
    let chordIdx = 0;
    for (let t = 0; t < totalSec - 0.5; t += 3.6) {
      const chord = prog[chordIdx % prog.length];
      chordIdx += 1;
      chord.forEach((freq, idx) => {
        const osc = offline.createOscillator();
        const g = offline.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        const peak = (idx === 0 ? 0.16 : 0.08) / Math.sqrt(chord.length);
        g.gain.setValueAtTime(0.0001, t + idx * 0.04);
        g.gain.linearRampToValueAtTime(peak, t + idx * 0.04 + 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, Math.min(totalSec, t + 3.8));
        osc.connect(g);
        g.connect(bedGain);
        osc.start(t + idx * 0.04);
        osc.stop(Math.min(totalSec, t + 3.85));
      });
    }

    // Intro + chapter transition chimes
    const scheduleChime = (atSec: number, freqs: number[]) => {
      freqs.forEach((f, idx) => {
        const osc = offline.createOscillator();
        const g = offline.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, atSec + idx * 0.16);
        g.gain.setValueAtTime(0.0001, atSec + idx * 0.16);
        g.gain.linearRampToValueAtTime(0.09, atSec + idx * 0.16 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, atSec + idx * 0.16 + 0.9);
        osc.connect(g);
        g.connect(offline.destination);
        osc.start(atSec + idx * 0.16);
        osc.stop(atSec + idx * 0.16 + 0.95);
      });
    };

    scheduleChime(0.25, [261.63, 329.63, 392.0, 523.25]);
    for (const item of timeline) {
      const endT = item.startSec + item.durationSec + 0.15;
      if (item.transition === 'recall_chime') {
        scheduleChime(endT, [523.25, 659.25]);
      } else if (item.transition === 'chapter_stinger') {
        scheduleChime(endT, [392.0, 493.88, 587.33]);
      }
    }
  }

  const rendered = await offline.startRendering();
  return encodeAudioBufferToWavBlob(rendered);
}
