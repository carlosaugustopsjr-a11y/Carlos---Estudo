// Synthesized gentle audio chimes via Web Audio API + lightweight optional confetti

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playFeedbackSound(
  type: 'correct' | 'wrong' | 'milestone' | 'pomodoro' | 'click',
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (freq: number, startOffset: number, duration: number, gainPeak = 0.08) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (type === 'correct') {
    playTone(587.33, 0, 0.14, 0.06); // D5
    playTone(880, 0.09, 0.22, 0.07); // A5
  } else if (type === 'wrong') {
    playTone(311.13, 0, 0.16, 0.05); // D#4
    playTone(261.63, 0.11, 0.2, 0.05); // C4
  } else if (type === 'milestone') {
    playTone(523.25, 0, 0.18, 0.07); // C5
    playTone(659.25, 0.1, 0.18, 0.07); // E5
    playTone(783.99, 0.2, 0.24, 0.08); // G5
    playTone(1046.5, 0.32, 0.36, 0.08); // C6
  } else if (type === 'pomodoro') {
    playTone(440, 0, 0.28, 0.07);
    playTone(554.37, 0.22, 0.36, 0.07);
  } else if (type === 'click') {
    playTone(620, 0, 0.05, 0.025);
  }
}

export function launchSubtleConfetti(enabled: boolean, reducedMotion: boolean): void {
  if (!enabled || reducedMotion || typeof document === 'undefined') return;

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.scale(dpr, dpr);

  const colors = ['#9674C4', '#B79CED', '#8EC5FC', '#7AD3A8', '#F2A6C1', '#E8CF78'];
  const particles = Array.from({ length: 48 }, () => ({
    x: window.innerWidth * (0.25 + Math.random() * 0.5),
    y: window.innerHeight * 0.25 + Math.random() * 40,
    vx: (Math.random() - 0.5) * 7,
    vy: -4 - Math.random() * 6,
    size: 4 + Math.random() * 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    rotation: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.2,
    alpha: 1,
  }));

  const start = performance.now();
  const duration = 1400;

  const frame = (now: number) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.rotation += p.vRot;
      p.alpha = Math.max(0, 1 - elapsed / duration);

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    }

    if (elapsed < duration) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  };

  requestAnimationFrame(frame);
}
