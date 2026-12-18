/**
 * Genuine Web Audio API psychoacoustic, ambient nature/cozy, and meditation sound engine.
 * Zero external audio files (works 100% offline, zero network lag, smooth fade transitions).
 *
 * Includes:
 * 1) Scientific ADHD/TDAH focus tracks: Brown Noise, Pink Noise (MBA/Söderlund), Beta 14 Hz,
 *    Alpha 10 Hz, Gamma 40 Hz isochronic pulse.
 * 2) Nature & Cozy Study Ambience: Chuva Fraca, Jardim Calmo, Cafeteria Calma, Livraria com Música Suave.
 * 3) 10-min Meditation Soundscapes: Tigela Tibetana 432 Hz, Theta 6 Hz + Chuva, Respiração 4-7-8,
 *    Floresta ao Entardecer + authentic Tibetan singing bowl start/finish chimes.
 */

export type AdhdSoundMode =
  | 'brown'
  | 'pink'
  | 'binaural_beta'
  | 'binaural_alpha'
  | 'isochronic_gamma'
  | 'chuva_fraca'
  | 'jardim_calmo'
  | 'cafeteria_calma'
  | 'livraria_musica';

export type MeditationSoundMode =
  | 'tigela_tibetana'
  | 'theta_chuva'
  | 'respiracao_478'
  | 'floresta_entardecer';

export type AnySoundMode = AdhdSoundMode | MeditationSoundMode;
export type AudioChannel = 'study' | 'meditation' | null;

export interface AdhdSoundTrack {
  id: AdhdSoundMode;
  category: 'cientifico' | 'natureza';
  title: string;
  shortLabel: string;
  subtitle: string;
  scienceNote: string;
  requiresHeadphones: boolean;
}

export interface MeditationSoundTrack {
  id: MeditationSoundMode;
  title: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  requiresHeadphones: boolean;
}

export const ADHD_SOUND_TRACKS: AdhdSoundTrack[] = [
  // --- CIENTÍFICOS TDAH ---
  {
    id: 'brown',
    category: 'cientifico',
    title: 'Ruído Marrom (Brownian)',
    shortLabel: 'Marrom',
    subtitle: 'Grave suave (-6 dB/oitava) · Reduz distrações externas',
    scienceNote:
      'Espectro concentrado em baixas frequências: acalma a hiperatividade auditiva sem chiado agudo, ideal para leitura longa.',
    requiresHeadphones: false,
  },
  {
    id: 'pink',
    category: 'cientifico',
    title: 'Ruído Rosa (Pink Noise)',
    shortLabel: 'Rosa',
    subtitle: 'Ressonância estocástica (-3 dB/oitava) · Estudo MBA/TDAH',
    scienceNote:
      'Modelo Moderate Brain Arousal (Söderlund et al.): ruído estacionário equilibrado que favorece ativação dopaminérgica ótima no TDAH.',
    requiresHeadphones: false,
  },
  {
    id: 'binaural_beta',
    category: 'cientifico',
    title: 'Binaural Beta · 14 Hz',
    shortLabel: 'Beta 14 Hz',
    subtitle: 'Atenção sustentada e resolução de questões (usar fones)',
    scienceNote:
      'Estímulo estéreo 200 Hz (E) / 214 Hz (D) sobre base rosa suave na faixa Beta baixa (12–15 Hz), associada a vigilância executiva.',
    requiresHeadphones: true,
  },
  {
    id: 'binaural_alpha',
    category: 'cientifico',
    title: 'Binaural Alfa · 10 Hz',
    shortLabel: 'Alfa 10 Hz',
    subtitle: 'Leitura calma, memória e discursiva (usar fones)',
    scienceNote:
      'Estímulo estéreo 220 Hz (E) / 230 Hz (D) na faixa Alfa (8–12 Hz) sobre base marrom suave para reduzir ansiedade em leitura densa.',
    requiresHeadphones: true,
  },
  {
    id: 'isochronic_gamma',
    category: 'cientifico',
    title: 'Pulso Isocrônico Gama · 40 Hz',
    shortLabel: 'Gama 40 Hz',
    subtitle: 'Foco profundo e integração cognitiva (com ou sem fones)',
    scienceNote:
      'Modulação suave de amplitude a 40 Hz (banda Gama) sobre base acústica quente: atua na atenção executiva mesmo nos alto-falantes.',
    requiresHeadphones: false,
  },

  // --- NATUREZA & AMBIENTES CALMOS ---
  {
    id: 'chuva_fraca',
    category: 'natureza',
    title: 'Chuva Fraca',
    shortLabel: 'Chuva',
    subtitle: 'Garoa macia e gotas leves na folhagem · Relaxante',
    scienceNote:
      'Textura acústica de chuva fina sem trovões nem picos agudos: mascara ruídos imprevisíveis da casa com conforto natural.',
    requiresHeadphones: false,
  },
  {
    id: 'jardim_calmo',
    category: 'natureza',
    title: 'Jardim Calmo',
    shortLabel: 'Jardim',
    subtitle: 'Brisa leve nas folhas, fonte suave e pássaros distantes',
    scienceNote:
      'Paisagem biofílica restauradora (Attention Restoration Theory): reduz fadiga mental entre blocos densos de legislação.',
    requiresHeadphones: false,
  },
  {
    id: 'cafeteria_calma',
    category: 'natureza',
    title: 'Cafeteria Calma',
    shortLabel: 'Cafeteria',
    subtitle: 'Burburinho distante abafado e xícaras sutis · Zero vozes nítidas',
    scienceNote:
      'Efeito coffee-shop (~50–65 dB subjetivos): murmúrio ambiental morno e acolhedor que estimula fluidez sem roubar atenção verbal.',
    requiresHeadphones: false,
  },
  {
    id: 'livraria_musica',
    category: 'natureza',
    title: 'Livraria com Música Suave',
    shortLabel: 'Livraria',
    subtitle: 'Ambiente acolhedor + piano suave lo-fi bem gostosinho ao fundo',
    scienceNote:
      'Acordes lentos e quentes de piano elétrico suave sem letra sobre ambiência de livraria silenciosa — ritmo constante e zero distração.',
    requiresHeadphones: false,
  },
];

export const MEDITATION_SOUND_TRACKS: MeditationSoundTrack[] = [
  {
    id: 'tigela_tibetana',
    title: 'Tigela Tibetana · 432 Hz',
    shortLabel: 'Tigela 432 Hz',
    subtitle: 'Ressonância quente e harmônicos lentos',
    description:
      'Drone harmônico suave afinado em 432 Hz acompanhado de toques espaçados de tigela tibetana para desacelerar os pensamentos.',
    requiresHeadphones: false,
  },
  {
    id: 'theta_chuva',
    title: 'Onda Theta 6 Hz + Chuva Suave',
    shortLabel: 'Theta 6 Hz',
    subtitle: 'Relaxamento profundo + garoa bem levinha',
    description:
      'Batimento binaural Theta (6 Hz) envolto em chuva fina para soltar a tensão mental antes ou depois de uma sessão intensa.',
    requiresHeadphones: true,
  },
  {
    id: 'respiracao_478',
    title: 'Respiração 4-7-8 + Sinos Suaves',
    shortLabel: 'Resp. 4-7-8',
    subtitle: 'Acompanha o círculo visual com sinos delicados',
    description:
      'Base acolhedora com notas pentatônicas suaves sincronizadas ao ciclo Inspire 4s · Segure 7s · Expire 8s (ativa o nervo vago).',
    requiresHeadphones: false,
  },
  {
    id: 'floresta_entardecer',
    title: 'Floresta ao Entardecer',
    shortLabel: 'Entardecer',
    subtitle: 'Brisa calma, riacho distante e pad aconchegante',
    description:
      'Ambiência serena de fim de tarde na mata para descansar a mente por 10 minutos sem sono excessivo.',
    requiresHeadphones: false,
  },
];

type EngineListener = (state: {
  channel: AudioChannel;
  mode: AnySoundMode | null;
}) => void;

class AdhdAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: Array<{ stop: () => void }> = [];
  private activeTimers: number[] = [];
  private currentChannel: AudioChannel = null;
  private currentMode: AnySoundMode | null = null;
  private volume = 0.38;
  private listeners = new Set<EngineListener>();

  public subscribe(listener: EngineListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = { channel: this.currentChannel, mode: this.currentMode };
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    kind: 'brown' | 'pink' | 'white',
    durationSec = 8
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      if (kind === 'white') {
        for (let i = 0; i < length; i++) {
          output[i] = (Math.random() * 2 - 1) * 0.45;
        }
      } else if (kind === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          output[i] = Math.max(-1, Math.min(1, lastOut * 3.1));
        }
      } else {
        // Paul Kellet's accurate 7-pole pink noise filter (-3 dB/octave)
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
          b6 = white * 0.115926;
          output[i] = Math.max(-1, Math.min(1, pink * 0.09));
        }
      }

      // Seamless crossfade loop seam
      const fadeSamples = Math.floor(sampleRate * 0.18);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const startVal = output[i];
        const endVal = output[length - fadeSamples + i];
        output[length - fadeSamples + i] = endVal * (1 - t) + startVal * t;
      }
    }

    return buffer;
  }

  private tearDownNodes(): void {
    for (const timerId of this.activeTimers) {
      window.clearTimeout(timerId);
      window.clearInterval(timerId);
    }
    this.activeTimers = [];

    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // already disconnected
      }
    }
    this.activeSources = [];
    this.activeNodes = [];
    this.masterGain = null;
  }

  private scheduleRecurring(fn: () => void, minMs: number, maxMs: number): void {
    const loop = () => {
      if (!this.masterGain) return;
      fn();
      const delay = minMs + Math.random() * (maxMs - minMs);
      const id = window.setTimeout(loop, delay);
      this.activeTimers.push(id);
    };
    const firstId = window.setTimeout(loop, Math.min(minMs, 900));
    this.activeTimers.push(firstId);
  }

  /** Plays a gentle Tibetan singing bowl bell (for meditation start / end / cues). */
  public playSingingBowl(volume = this.volume, pitchHz = 216, durationSec = 5.5): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(Math.max(0.02, volume * 0.28), now);
    out.connect(ctx.destination);

    // Authentic metallic-warm Tibetan bowl partials
    const partials = [
      { mult: 1.0, amp: 0.55, decay: durationSec },
      { mult: 2.756, amp: 0.24, decay: durationSec * 0.72 },
      { mult: 5.404, amp: 0.08, decay: durationSec * 0.42 },
      { mult: 1.006, amp: 0.35, decay: durationSec * 0.95 }, // gentle natural beating
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitchHz * p.mult, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.amp, now + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + p.decay + 0.1);
    });
  }

  /** Plays a soft chime cue for breathing transitions (4-7-8). */
  public playBreathCue(phase: 'inhale' | 'hold' | 'exhale', volume = this.volume): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const freq = phase === 'inhale' ? 396 : phase === 'hold' ? 432 : 324;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.max(0.015, volume * 0.14), now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  public start(mode: AdhdSoundMode, volume = this.volume): void {
    this.startInternal('study', mode, volume);
  }

  public startMeditation(mode: MeditationSoundMode, volume = this.volume): void {
    this.startInternal('meditation', mode, volume);
  }

  private startInternal(channel: Exclude<AudioChannel, null>, mode: AnySoundMode, volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    const ctx = this.ensureContext();
    this.tearDownNodes();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(
      Math.max(0.001, this.volume * 0.55),
      ctx.currentTime + 0.75
    );
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeNodes.push(master);

    const addNoiseLayer = (
      kind: 'brown' | 'pink' | 'white',
      gainLevel: number,
      filterType: BiquadFilterType,
      freqHz: number,
      q = 0.7,
      panVal = 0
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, kind);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freqHz;
      filter.Q.value = q;

      const gain = ctx.createGain();
      gain.gain.value = gainLevel;

      const panner = ctx.createStereoPanner();
      panner.pan.value = panVal;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      panner.connect(master);
      src.start();

      this.activeSources.push(src);
      this.activeNodes.push(src, filter, gain, panner);
      return { filter, gain };
    };

    const addLfoToParam = (param: AudioParam, rateHz: number, depth: number) => {
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = rateHz;

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = depth;

      lfo.connect(lfoGain);
      lfoGain.connect(param);
      lfo.start();

      this.activeSources.push(lfo);
      this.activeNodes.push(lfo, lfoGain);
    };

    const addBinauralPair = (leftHz: number, rightHz: number, gainLevel: number) => {
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = leftHz;
      oscR.frequency.value = rightHz;

      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      panL.pan.value = -1;
      panR.pan.value = 1;

      const pairGain = ctx.createGain();
      pairGain.gain.value = gainLevel;

      oscL.connect(panL);
      oscR.connect(panR);
      panL.connect(pairGain);
      panR.connect(pairGain);
      pairGain.connect(master);

      oscL.start();
      oscR.start();

      this.activeSources.push(oscL, oscR);
      this.activeNodes.push(oscL, oscR, panL, panR, pairGain);
    };

    const addWarmPad = (freqs: number[], gainPerVoice: number, lowpassHz = 650) => {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = lowpassHz;
      lp.connect(master);
      this.activeNodes.push(lp);

      freqs.forEach((hz, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = hz;

        const g = ctx.createGain();
        g.gain.value = gainPerVoice;

        osc.connect(g);
        g.connect(lp);
        osc.start();

        addLfoToParam(g.gain, 0.05 + idx * 0.017, gainPerVoice * 0.28);

        this.activeSources.push(osc);
        this.activeNodes.push(osc, g);
      });
    };

    // Helper: soft raindrop plink on leaves
    const triggerRainDrop = (soft = true) => {
      if (!this.masterGain) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const baseHz = 950 + Math.random() * 1400;
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 0.58, now + 0.065);

      const g = ctx.createGain();
      const peak = (soft ? 0.032 : 0.05) * (0.6 + Math.random() * 0.6);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.85;

      osc.connect(g);
      g.connect(pan);
      pan.connect(master);
      osc.start(now);
      osc.stop(now + 0.1);
    };

    // Helper: peaceful distant garden songbird chirp (2–3 delicate glides)
    const triggerGentleBird = () => {
      if (!this.masterGain) return;
      const now = ctx.currentTime;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.75;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 3400;
      pan.connect(filter);
      filter.connect(master);

      const notes = 2 + Math.floor(Math.random() * 2);
      const startPitch = 2000 + Math.random() * 900;

      for (let i = 0; i < notes; i++) {
        const t0 = now + i * 0.22;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startPitch * (1 + i * 0.06), t0);
        osc.frequency.exponentialRampToValueAtTime(startPitch * (1.16 + Math.random() * 0.08), t0 + 0.08);
        osc.frequency.exponentialRampToValueAtTime(startPitch * 0.94, t0 + 0.17);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.032, t0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);

        osc.connect(g);
        g.connect(pan);
        osc.start(t0);
        osc.stop(t0 + 0.2);
      }
    };

    // Helper: delicate porcelain cup clink in a quiet coffee shop
    const triggerCafeCupClink = () => {
      if (!this.masterGain) return;
      const now = ctx.currentTime;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.7;
      pan.connect(master);

      const base = 2400 + Math.random() * 900;
      [1, 1.48].forEach((mult, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * mult, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.022 : 0.011, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

        osc.connect(g);
        g.connect(pan);
        osc.start(now);
        osc.stop(now + 0.22);
      });
    };

    // Helper: warm cozy lo-fi felt/Rhodes piano chord for Livraria com Música Suave
    const playWarmBookstoreChord = (freqs: number[], durationSec = 5.4) => {
      if (!this.masterGain) return;
      const now = ctx.currentTime;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1150, now);
      lp.frequency.exponentialRampToValueAtTime(520, now + durationSec * 0.85);
      lp.Q.value = 0.6;
      lp.connect(master);

      freqs.forEach((hz, idx) => {
        // Gentle staggered arpeggio roll (felt piano feel)
        const t0 = now + idx * 0.085;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(hz, t0);
        osc2.frequency.setValueAtTime(hz * 2, t0); // soft Rhodes bell harmonic

        const g1 = ctx.createGain();
        g1.gain.setValueAtTime(0.0001, t0);
        g1.gain.linearRampToValueAtTime(0.072, t0 + 0.06);
        g1.gain.exponentialRampToValueAtTime(0.026, t0 + 1.4);
        g1.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.0001, t0);
        g2.gain.linearRampToValueAtTime(0.016, t0 + 0.04);
        g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);

        const pan = ctx.createStereoPanner();
        pan.pan.value = (idx - (freqs.length - 1) / 2) * 0.16;

        osc1.connect(g1);
        osc2.connect(g2);
        g1.connect(pan);
        g2.connect(pan);
        pan.connect(lp);

        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(t0 + durationSec + 0.1);
        osc2.stop(t0 + 1.1);
      });
    };

    // =========================================================================
    // MODE SYNTHESIS
    // =========================================================================
    if (mode === 'brown') {
      addNoiseLayer('brown', 1.0, 'lowpass', 420);
    } else if (mode === 'pink') {
      addNoiseLayer('pink', 0.9, 'lowpass', 2600);
    } else if (mode === 'binaural_beta') {
      addNoiseLayer('pink', 0.32, 'lowpass', 1600);
      addBinauralPair(200, 214, 0.24);
    } else if (mode === 'binaural_alpha') {
      addNoiseLayer('brown', 0.45, 'lowpass', 360);
      addBinauralPair(220, 230, 0.22);
    } else if (mode === 'isochronic_gamma') {
      addNoiseLayer('brown', 0.38, 'lowpass', 380);
      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.value = 240;

      const modGain = ctx.createGain();
      modGain.gain.value = 0.14;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 40;

      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.09;

      lfo.connect(lfoDepth);
      lfoDepth.connect(modGain.gain);
      carrier.connect(modGain);
      modGain.connect(master);

      carrier.start();
      lfo.start();
      this.activeSources.push(carrier, lfo);
      this.activeNodes.push(carrier, lfo, lfoDepth, modGain);
    } else if (mode === 'chuva_fraca') {
      // Soft roof/ambient rain cushion + delicate high drizzle + occasional leaf raindrops
      const bed = addNoiseLayer('pink', 0.52, 'lowpass', 1150, 0.5);
      addLfoToParam(bed.filter.frequency, 0.09, 260);
      const drizzle = addNoiseLayer('pink', 0.26, 'bandpass', 2400, 0.9);
      addLfoToParam(drizzle.gain.gain, 0.14, 0.07);
      addNoiseLayer('brown', 0.28, 'lowpass', 260);
      this.scheduleRecurring(() => triggerRainDrop(true), 240, 920);
    } else if (mode === 'jardim_calmo') {
      // Gentle breeze in leaves + soft fountain trickle + peaceful sparse birdsong
      const breezeL = addNoiseLayer('pink', 0.32, 'bandpass', 540, 1.1, -0.4);
      const breezeR = addNoiseLayer('pink', 0.32, 'bandpass', 680, 1.2, 0.4);
      addLfoToParam(breezeL.filter.frequency, 0.07, 210);
      addLfoToParam(breezeR.filter.frequency, 0.055, 190);
      addLfoToParam(breezeL.gain.gain, 0.08, 0.12);
      addLfoToParam(breezeR.gain.gain, 0.065, 0.12);
      // Soft garden water fountain murmur
      addNoiseLayer('brown', 0.22, 'lowpass', 320);
      addNoiseLayer('pink', 0.14, 'bandpass', 1500, 1.8);
      this.scheduleRecurring(() => triggerGentleBird(), 3400, 8200);
      this.scheduleRecurring(() => triggerRainDrop(true), 1200, 3200);
    } else if (mode === 'cafeteria_calma') {
      // Cozy muffled coffee-shop warmth (formant-filtered noise beds + gentle cup clinks)
      addNoiseLayer('brown', 0.52, 'lowpass', 340);
      const murmur1 = addNoiseLayer('pink', 0.34, 'bandpass', 520, 1.6, -0.35);
      const murmur2 = addNoiseLayer('pink', 0.28, 'bandpass', 880, 1.8, 0.35);
      addLfoToParam(murmur1.gain.gain, 0.19, 0.09);
      addLfoToParam(murmur2.gain.gain, 0.13, 0.08);
      addLfoToParam(murmur1.filter.frequency, 0.11, 140);
      // Very subtle distant porcelain clinks
      this.scheduleRecurring(() => triggerCafeCupClink(), 3800, 9500);
    } else if (mode === 'livraria_musica') {
      // Cozy quiet bookstore room tone + warm slow lo-fi felt-piano progression (Cmaj9 -> Am9 -> Fmaj9 -> G6/9)
      addNoiseLayer('brown', 0.26, 'lowpass', 240);
      addNoiseLayer('pink', 0.08, 'bandpass', 1400, 1.0); // subtle warm paper/vinyl air

      const progression: number[][] = [
        [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
        [110.0, 196.0, 246.94, 261.63, 329.63], // Am9
        [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
        [196.0, 246.94, 293.66, 329.63, 440.0], // G6/9
        [164.81, 246.94, 293.66, 392.0, 493.88], // Em7
        [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
        [174.61, 261.63, 329.63, 392.0, 440.0], // Fmaj13
        [196.0, 246.94, 329.63, 349.23, 440.0], // G13
      ];
      let step = 0;
      const playNext = () => {
        if (!this.masterGain) return;
        playWarmBookstoreChord(progression[step % progression.length], 5.6);
        step += 1;
      };
      playNext();
      const chordInterval = window.setInterval(playNext, 4900);
      this.activeTimers.push(chordInterval);
    } else if (mode === 'tigela_tibetana') {
      // 432 Hz warm meditative drone + periodic Tibetan singing bowl resonance
      addWarmPad([108, 162, 216, 324], 0.075, 520);
      addNoiseLayer('brown', 0.16, 'lowpass', 200);
      const bowlPitches = [216, 288, 324, 216];
      let idx = 0;
      this.scheduleRecurring(() => {
        this.playSingingBowl(this.volume * 0.8, bowlPitches[idx % bowlPitches.length], 6.5);
        idx += 1;
      }, 7500, 12500);
    } else if (mode === 'theta_chuva') {
      // Deep calm 6 Hz Theta binaural + ultra-soft misty rain
      addNoiseLayer('pink', 0.34, 'lowpass', 900);
      addNoiseLayer('brown', 0.24, 'lowpass', 240);
      addBinauralPair(180, 186, 0.21);
      this.scheduleRecurring(() => triggerRainDrop(true), 600, 1700);
    } else if (mode === 'respiracao_478') {
      // Serene warm healing pad (432 Hz fifth) to cradle guided 4-7-8 breathing
      addWarmPad([144, 216, 288, 432], 0.068, 480);
      addNoiseLayer('brown', 0.14, 'lowpass', 220);
    } else if (mode === 'floresta_entardecer') {
      // Calm twilight breeze + distant gentle stream + warm twilight harmonic pad
      addWarmPad([130.81, 196.0, 261.63], 0.055, 420);
      const breeze = addNoiseLayer('pink', 0.28, 'bandpass', 480, 1.1);
      addLfoToParam(breeze.filter.frequency, 0.06, 170);
      addNoiseLayer('brown', 0.24, 'lowpass', 280);
      this.scheduleRecurring(() => triggerRainDrop(true), 1500, 3800);
    }

    this.currentChannel = channel;
    this.currentMode = mode;
    this.emit();
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.0001, this.volume * 0.55),
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public stop(): void {
    if (this.ctx && this.masterGain) {
      const ctx = this.ctx;
      const mg = this.masterGain;
      try {
        mg.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.07);
      } catch {
        // ignore
      }
      window.setTimeout(() => {
        if (this.masterGain === mg) {
          this.tearDownNodes();
        }
      }, 240);
    } else {
      this.tearDownNodes();
    }
    this.currentChannel = null;
    this.currentMode = null;
    this.emit();
  }

  public getCurrentState(): { channel: AudioChannel; mode: AnySoundMode | null } {
    return { channel: this.currentChannel, mode: this.currentMode };
  }
}

export const adhdAudioEngine = new AdhdAudioEngine();
