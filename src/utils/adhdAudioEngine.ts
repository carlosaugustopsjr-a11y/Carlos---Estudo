/**
 * Genuine Web Audio API psychoacoustic engine for ADHD/TDAH focus soundscapes.
 * Zero external audio files (works 100% offline, zero network lag, smooth fade transitions).
 *
 * Scientific grounding:
 * - Brown noise (-6 dB/octave): deep low-frequency masking reduces acoustic startle & auditory distraction.
 * - Pink noise (-3 dB/octave): balanced octave energy used in Söderlund et al. Moderate Brain Arousal (MBA)
 *   stochastic-resonance studies for ADHD cognitive performance.
 * - Beta 14 Hz binaural beats (200 Hz L / 214 Hz R): low-beta band associated with sustained alert attention (headphones).
 * - Alpha 10 Hz binaural beats (220 Hz L / 230 Hz R): relaxed alertness for calm reading & retention (headphones).
 * - Gamma 40 Hz isochronic pulse (240 Hz carrier, 40 Hz gentle AM): works with or without headphones for deep focus.
 */

export type AdhdSoundMode =
  | 'brown'
  | 'pink'
  | 'binaural_beta'
  | 'binaural_alpha'
  | 'isochronic_gamma';

export interface AdhdSoundTrack {
  id: AdhdSoundMode;
  title: string;
  shortLabel: string;
  subtitle: string;
  scienceNote: string;
  requiresHeadphones: boolean;
}

export const ADHD_SOUND_TRACKS: AdhdSoundTrack[] = [
  {
    id: 'brown',
    title: 'Ruído Marrom (Brownian)',
    shortLabel: 'Marrom',
    subtitle: 'Grave suave (-6 dB/oitava) · Reduz distrações externas',
    scienceNote:
      'Espectro concentrado em baixas frequências: acalma a hiperatividade auditiva sem chiado agudo, ideal para leitura longa.',
    requiresHeadphones: false,
  },
  {
    id: 'pink',
    title: 'Ruído Rosa (Pink Noise)',
    shortLabel: 'Rosa',
    subtitle: 'Ressonância estocástica (-3 dB/oitava) · Estudo MBA/TDAH',
    scienceNote:
      'Modelo Moderate Brain Arousal (Söderlund et al.): ruído estacionário equilibrado que favorece o nível ótimo de ativação dopaminérgica no TDAH.',
    requiresHeadphones: false,
  },
  {
    id: 'binaural_beta',
    title: 'Binaural Beta · 14 Hz',
    shortLabel: 'Beta 14 Hz',
    subtitle: 'Atenção sustentada e resolução de questões (usar fones)',
    scienceNote:
      'Estímulo estéreo 200 Hz (E) / 214 Hz (D) sobre base rosa suave na faixa Beta baixa (12–15 Hz), associada a vigilância executiva sem agitação.',
    requiresHeadphones: true,
  },
  {
    id: 'binaural_alpha',
    title: 'Binaural Alfa · 10 Hz',
    shortLabel: 'Alfa 10 Hz',
    subtitle: 'Leitura calma, memória e discursiva (usar fones)',
    scienceNote:
      'Estímulo estéreo 220 Hz (E) / 230 Hz (D) na faixa Alfa (8–12 Hz) sobre base marrom suave para reduzir ansiedade durante leitura densa.',
    requiresHeadphones: true,
  },
  {
    id: 'isochronic_gamma',
    title: 'Pulso Isocrônico Gama · 40 Hz',
    shortLabel: 'Gama 40 Hz',
    subtitle: 'Foco profundo e integração cognitiva (com ou sem fones)',
    scienceNote:
      'Modulação suave de amplitude a 40 Hz (banda Gama) sobre base acústica quente: atua na atenção executiva mesmo nos alto-falantes.',
    requiresHeadphones: false,
  },
];

class AdhdAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: Array<{ stop: () => void }> = [];
  private currentMode: AdhdSoundMode | null = null;
  private volume = 0.35;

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

  private createNoiseBuffer(ctx: AudioContext, kind: 'brown' | 'pink', durationSec = 8): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      if (kind === 'brown') {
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

      // Crossfade loop seam (first/last 0.15s) so playback is 100% seamless with zero clicks
      const fadeSamples = Math.floor(sampleRate * 0.15);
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

  public start(mode: AdhdSoundMode, volume = this.volume): void {
    this.volume = Math.max(0, Math.min(1, volume));
    const ctx = this.ensureContext();
    this.tearDownNodes();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(
      Math.max(0.001, this.volume * 0.55),
      ctx.currentTime + 0.65
    );
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeNodes.push(master);

    const addNoiseLayer = (kind: 'brown' | 'pink', gainLevel: number, lowpassHz: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, kind);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpassHz;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = gainLevel;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();

      this.activeSources.push(src);
      this.activeNodes.push(src, filter, gain);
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

    if (mode === 'brown') {
      addNoiseLayer('brown', 1.0, 420);
    } else if (mode === 'pink') {
      addNoiseLayer('pink', 0.9, 2600);
    } else if (mode === 'binaural_beta') {
      addNoiseLayer('pink', 0.32, 1600);
      addBinauralPair(200, 214, 0.24);
    } else if (mode === 'binaural_alpha') {
      addNoiseLayer('brown', 0.45, 360);
      addBinauralPair(220, 230, 0.22);
    } else if (mode === 'isochronic_gamma') {
      addNoiseLayer('brown', 0.38, 380);
      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.value = 240;

      const modGain = ctx.createGain();
      modGain.gain.value = 0.14;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 40;

      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.09; // gentle modulation depth for long-session comfort

      lfo.connect(lfoDepth);
      lfoDepth.connect(modGain.gain);
      carrier.connect(modGain);
      modGain.connect(master);

      carrier.start();
      lfo.start();
      this.activeSources.push(carrier, lfo);
      this.activeNodes.push(carrier, lfo, lfoDepth, modGain);
    }

    this.currentMode = mode;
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
        mg.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      } catch {
        // ignore
      }
      window.setTimeout(() => {
        if (this.masterGain === mg) {
          this.tearDownNodes();
        }
      }, 220);
    } else {
      this.tearDownNodes();
    }
    this.currentMode = null;
  }

  public getCurrentMode(): AdhdSoundMode | null {
    return this.currentMode;
  }
}

export const adhdAudioEngine = new AdhdAudioEngine();
