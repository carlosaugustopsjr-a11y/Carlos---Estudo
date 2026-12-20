import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { formatDatePtBr, formatTimerSeconds } from '../utils/dateTime';

interface FruitPosition {
  id: number;
  cx: number;
  cy: number;
  r: number;
  threshold: number; // 0..1 progress when this pomegranate appears/ripens
  hue: 'crimson' | 'coral' | 'gold';
}

// 12 pomegranates nestled across the bonsai branches (inspired by the reference photo)
const BONSAI_FRUITS: FruitPosition[] = [
  { id: 1, cx: 21, cy: 55, r: 3.6, threshold: 0.08, hue: 'crimson' },
  { id: 2, cx: 31, cy: 48, r: 3.3, threshold: 0.16, hue: 'coral' },
  { id: 3, cx: 43, cy: 43, r: 3.5, threshold: 0.24, hue: 'gold' },
  { id: 4, cx: 52, cy: 36, r: 3.8, threshold: 0.32, hue: 'crimson' },
  { id: 5, cx: 63, cy: 47, r: 3.4, threshold: 0.40, hue: 'coral' },
  { id: 6, cx: 74, cy: 43, r: 3.7, threshold: 0.48, hue: 'coral' },
  { id: 7, cx: 88, cy: 49, r: 3.6, threshold: 0.56, hue: 'crimson' },
  { id: 8, cx: 71, cy: 23, r: 3.5, threshold: 0.64, hue: 'coral' },
  { id: 9, cx: 84, cy: 33, r: 3.8, threshold: 0.72, hue: 'gold' },
  { id: 10, cx: 34, cy: 37, r: 3.2, threshold: 0.80, hue: 'crimson' },
  { id: 11, cx: 66, cy: 33, r: 3.1, threshold: 0.88, hue: 'coral' },
  { id: 12, cx: 78, cy: 31, r: 3.4, threshold: 0.95, hue: 'crimson' },
];

interface BurstParticle {
  id: number;
  tx: number;
  ty: number;
  rot: number;
  size: number;
  kind: 'fruit' | 'leaf';
  color: string;
  delayMs: number;
}

const BURST_PARTICLES: BurstParticle[] = [
  { id: 1, tx: -58, ty: -46, rot: -160, size: 11, kind: 'fruit', color: '#D9342B', delayMs: 0 },
  { id: 2, tx: -36, ty: -64, rot: 120, size: 10, kind: 'fruit', color: '#EC6D3D', delayMs: 25 },
  { id: 3, tx: -12, ty: -72, rot: -90, size: 12, kind: 'fruit', color: '#E03E32', delayMs: 15 },
  { id: 4, tx: 16, ty: -70, rot: 140, size: 11, kind: 'fruit', color: '#F08C49', delayMs: 40 },
  { id: 5, tx: 42, ty: -58, rot: -130, size: 12, kind: 'fruit', color: '#D62F28', delayMs: 20 },
  { id: 6, tx: 62, ty: -38, rot: 170, size: 10, kind: 'fruit', color: '#EA5B38', delayMs: 35 },
  { id: 7, tx: -66, ty: -14, rot: -110, size: 9, kind: 'fruit', color: '#E99B4E', delayMs: 50 },
  { id: 8, tx: 68, ty: -10, rot: 105, size: 10, kind: 'fruit', color: '#DB382E', delayMs: 45 },
  { id: 9, tx: -46, ty: 18, rot: -145, size: 9, kind: 'fruit', color: '#EC6D3D', delayMs: 65 },
  { id: 10, tx: 48, ty: 20, rot: 155, size: 10, kind: 'fruit', color: '#D9342B', delayMs: 55 },
  { id: 11, tx: -26, ty: -48, rot: -200, size: 9, kind: 'leaf', color: '#4E8C38', delayMs: 10 },
  { id: 12, tx: 28, ty: -52, rot: 185, size: 9, kind: 'leaf', color: '#67A84A', delayMs: 30 },
  { id: 13, tx: -52, ty: -28, rot: -170, size: 8, kind: 'leaf', color: '#3F782E', delayMs: 40 },
  { id: 14, tx: 54, ty: -24, rot: 160, size: 8, kind: 'leaf', color: '#5D9B41', delayMs: 35 },
  { id: 15, tx: 0, ty: -62, rot: 95, size: 9, kind: 'fruit', color: '#F07A43', delayMs: 60 },
  { id: 16, tx: -18, ty: 24, rot: -80, size: 8, kind: 'fruit', color: '#D62F28', delayMs: 70 },
];

const FRUIT_COLORS: Record<FruitPosition['hue'], { main: string; highlight: string }> = {
  crimson: { main: '#D43028', highlight: '#F48A73' },
  coral: { main: '#EA6B3C', highlight: '#F9B985' },
  gold: { main: '#E89B4C', highlight: '#FCE09B' },
};

interface PomegranateBonsaiPomodoroProps {
  variant?: 'header' | 'floating' | 'hero';
}

export const PomegranateBonsaiPomodoro: React.FC<PomegranateBonsaiPomodoroProps> = ({
  variant = 'floating',
}) => {
  const {
    state,
    todayKey,
    togglePomodoro,
    resetPomodoro,
    setPomodoroFullscreen,
    pushToast,
    pdfViewerRequest,
  } = useStudy();

  const { pomodoro, dailyLogs } = state;
  const [hovered, setHovered] = useState(false);
  const [burstKey, setBurstKey] = useState<number>(0);
  const [isBursting, setIsBursting] = useState(false);
  const [resetBounce, setResetBounce] = useState(false);

  const clickTimerRef = useRef<number | null>(null);
  const prevCyclesRef = useRef<number>(pomodoro.completedCyclesToday);
  const clipId = useMemo(
    () => `bonsai-fill-${variant}-${Math.random().toString(36).slice(2, 7)}`,
    [variant]
  );

  // Trigger pomegranate fruit explosion whenever a Pomodoro focus cycle finishes!
  useEffect(() => {
    if (pomodoro.completedCyclesToday > prevCyclesRef.current) {
      setIsBursting(true);
      setBurstKey((k) => k + 1);
      const t = window.setTimeout(() => setIsBursting(false), 1450);
      prevCyclesRef.current = pomodoro.completedCyclesToday;
      return () => window.clearTimeout(t);
    }
    prevCyclesRef.current = pomodoro.completedCyclesToday;
  }, [pomodoro.completedCyclesToday]);

  useEffect(() => {
    return () => {
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
      }
    };
  }, []);

  const totalSec = Math.max(
    1,
    (pomodoro.phase === 'foco' ? pomodoro.focusMinutes : pomodoro.breakMinutes) * 60
  );
  const elapsedSec = Math.max(0, Math.min(totalSec, totalSec - pomodoro.remainingSec));
  const progress = isBursting ? 1 : elapsedSec / totalSec;
  const progressPct = Math.round(progress * 100);

  // Hidden counter: total completed Pomodoros + daily breakdown from dailyLogs
  const { totalPomodoros, todayPomodoros, dailyBreakdown } = useMemo(() => {
    const entries = Object.values(dailyLogs)
      .filter((log) => (log.pomodorosCompleted ?? 0) > 0 || log.dateKey === todayKey)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

    const totalFromLogs = Object.values(dailyLogs).reduce(
      (acc, log) => acc + (log.pomodorosCompleted ?? 0),
      0
    );
    const todayLogCount = dailyLogs[todayKey]?.pomodorosCompleted ?? 0;
    const effectiveToday = Math.max(todayLogCount, pomodoro.completedCyclesToday);
    const effectiveTotal = Math.max(totalFromLogs, effectiveToday);

    const normalizedBreakdown = entries
      .map((log) => ({
        dateKey: log.dateKey,
        count:
          log.dateKey === todayKey
            ? Math.max(log.pomodorosCompleted ?? 0, pomodoro.completedCyclesToday)
            : log.pomodorosCompleted ?? 0,
      }))
      .filter((item) => item.count > 0 || item.dateKey === todayKey)
      .slice(0, 7);

    return {
      totalPomodoros: effectiveTotal,
      todayPomodoros: effectiveToday,
      dailyBreakdown: normalizedBreakdown,
    };
  }, [dailyLogs, todayKey, pomodoro.completedCyclesToday]);

  // 1 click = play/pause, 2 clicks = reset
  const handleClick = () => {
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      resetPomodoro();
      setResetBounce(true);
      window.setTimeout(() => setResetBounce(false), 500);
      pushToast({
        title: 'Bonsai de romã reiniciado',
        description: 'Pronto para começar um novo ciclo de foco.',
        tone: 'lavender',
      });
      return;
    }

    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      togglePomodoro();
    }, 230);
  };

  // Hide floating bonsai while fullscreen focus overlay, distraction-free mode, or PDF side-viewer is open
  if (
    variant === 'floating' &&
    (pomodoro.fullscreenOpen || pomodoro.distractionFree || pdfViewerRequest)
  ) {
    return null;
  }

  // Foliage fill rises smoothly from y=67 (base of canopy) up to y=12 (top crown)
  const canopyBottomY = 67;
  const canopyTopY = 12;
  const fillHeight = (canopyBottomY - canopyTopY) * progress;
  const fillY = canopyBottomY - fillHeight;

  const isHero = variant === 'hero';
  const isFloating = variant === 'floating';
  const svgSizeClass = isHero
    ? 'w-56 h-56 sm:w-64 sm:h-64'
    : isFloating
    ? 'w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24'
    : 'w-11 h-11';
  const burstScale = isHero ? 2.1 : isFloating ? 1.45 : 1;

  // Translucent while filling up so it never distracts during deep reading; full opacity on hover or burst!
  const floatingTransparencyClass = isFloating
    ? pomodoro.isRunning && !isBursting && !hovered
      ? 'opacity-35 bg-white/45 dark:bg-[#1A1C28]/45 border-[#E5E7F0]/50 dark:border-[#2C3044]/50 backdrop-blur-[2px] shadow-none'
      : 'opacity-100 bg-white/95 dark:bg-[#1A1C28]/95 border-[#D8DDE9] dark:border-[#2C3044] shadow-lg hover:border-[#9674C4]'
    : '';

  return (
    <div
      className={
        isFloating
          ? 'fixed bottom-[calc(7.8rem+env(safe-area-inset-bottom))] lg:bottom-24 right-3 sm:right-4 lg:right-6 z-40 inline-flex items-center'
          : 'relative inline-flex items-center'
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Interactive Pomegranate Bonsai Button (Zero visible clock!) */}
      <button
        type="button"
        onClick={handleClick}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        aria-label={
          pomodoro.isRunning
            ? 'Bonsai Pomodoro em andamento. Clique 1 vez para pausar ou 2 vezes para reiniciar.'
            : 'Bonsai Pomodoro pausado. Clique 1 vez para iniciar ou 2 vezes para reiniciar.'
        }
        className={`relative flex items-center justify-center transition-all duration-500 select-none focus-visible:outline-2 focus-visible:outline-[#9674C4] ${
          isHero
            ? 'w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-sm hover:border-[#C5AEED]'
            : isFloating
            ? `w-24 h-24 sm:w-28 sm:h-28 rounded-full border ${floatingTransparencyClass}`
            : `w-11 h-10 rounded-xl border ${
                pomodoro.isRunning
                  ? 'bg-[#D9F2E5]/45 dark:bg-[#183029]/60 border-[#B2E1CA] dark:border-[#2A5344]'
                  : 'bg-[#F3F4F9] dark:bg-[#222536] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
              }`
        } ${isBursting || resetBounce ? 'animate-bonsai-pop' : ''}`}
      >
        {/* Subtle progress aura ring in Hero & Floating modes */}
        {(isHero || isFloating) && (
          <svg
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            viewBox="0 0 120 120"
          >
            <circle
              cx="60"
              cy="60"
              r="55"
              fill="none"
              stroke="currentColor"
              strokeWidth={isFloating ? '2' : '2.5'}
              className="text-[#ECEEF5]/70 dark:text-[#2C3044]/70"
            />
            <circle
              cx="60"
              cy="60"
              r="55"
              fill="none"
              stroke="#5A9A40"
              strokeWidth={isFloating ? '2.8' : '3'}
              strokeLinecap="round"
              strokeDasharray={345.6}
              strokeDashoffset={345.6 - 345.6 * progress}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
          </svg>
        )}

        {/* Artisan Pomegranate Bonsai SVG */}
        <svg
          viewBox="0 0 110 96"
          className={`${svgSizeClass} overflow-visible transition-opacity ${
            pomodoro.isRunning || progress > 0 || isHero ? 'opacity-100' : 'opacity-85'
          }`}
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y={fillY} width="110" height={Math.max(0, fillHeight + 2)} />
            </clipPath>
            <linearGradient id={`${clipId}-pot`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C83C2E" />
              <stop offset="100%" stopColor="#8E1E16" />
            </linearGradient>
            <linearGradient id={`${clipId}-trunk`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8E674A" />
              <stop offset="100%" stopColor="#5A3D29" />
            </linearGradient>
          </defs>

          {/* Soft shadow under ceramic pot */}
          <ellipse cx="56" cy="87" rx="34" ry="4.5" fill="rgba(37,38,56,0.14)" />

          {/* Shallow red-terracotta ceramic bonsai pot (just like reference photo) */}
          <path
            d="M24 72 C24 70, 88 70, 88 72 L84 84 C83 87, 29 87, 28 84 Z"
            fill={`url(#${clipId}-pot)`}
          />
          {/* Pot rim & soil */}
          <ellipse cx="56" cy="72" rx="33" ry="4.2" fill="#DC5344" />
          <ellipse cx="56" cy="71.6" rx="29" ry="2.8" fill="#4A3324" />

          {/* Living Bonsai Tree Group (sways gently while running) */}
          <g className={pomodoro.isRunning ? 'animate-bonsai-sway' : ''}>
            {/* Gnarled woody trunk & sculpted bonsai branches */}
            <path
              d="M49 72 C48 64, 42 58, 35 51 C30 46, 25 46, 20 48 M47 64 C52 57, 56 50, 56 41 M56 54 C64 49, 72 47, 82 44 M54 49 C60 40, 68 35, 76 28 M51 52 C44 45, 39 40, 35 34"
              fill="none"
              stroke={`url(#${clipId}-trunk)`}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Thick bonsai root flare & main trunk body */}
            <path
              d="M44 72 C47 65, 48 59, 46 54 C49 52, 54 53, 58 55 C61 60, 64 66, 68 72 Z"
              fill={`url(#${clipId}-trunk)`}
            />
            <path
              d="M52 71 C53 64, 54 59, 53 55"
              fill="none"
              stroke="#4A301F"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.6"
            />

            {/* BASE SILHOUETTE CANOPY (soft muted foliage waiting to fill as minutes pass) */}
            <g className="text-[#CBD5C5] dark:text-[#2E3B33]" fill="currentColor" opacity="0.82">
              <ellipse cx="26" cy="48" rx="14" ry="8.5" />
              <ellipse cx="38" cy="37" rx="14" ry="9.5" />
              <ellipse cx="53" cy="27" rx="16" ry="10.5" />
              <ellipse cx="70" cy="24" rx="15" ry="9.5" />
              <ellipse cx="83" cy="36" rx="14" ry="9" />
              <ellipse cx="75" cy="46" rx="14" ry="8" />
              <ellipse cx="55" cy="39" rx="17" ry="9.5" />
            </g>

            {/* PROGRESSIVELY FILLING LUSH GREEN CANOPY (fills from 0% -> 100% over 25 min!) */}
            <g clipPath={`url(#${clipId})`}>
              {/* Deep shaded leaves */}
              <g fill="#2E5F26">
                <ellipse cx="26" cy="48" rx="14" ry="8.5" />
                <ellipse cx="38" cy="37" rx="14" ry="9.5" />
                <ellipse cx="53" cy="27" rx="16" ry="10.5" />
                <ellipse cx="70" cy="24" rx="15" ry="9.5" />
                <ellipse cx="83" cy="36" rx="14" ry="9" />
                <ellipse cx="75" cy="46" rx="14" ry="8" />
                <ellipse cx="55" cy="39" rx="17" ry="9.5" />
              </g>
              {/* Mid lush foliage clusters */}
              <g fill="#458233">
                <circle cx="22" cy="46" r="6.5" />
                <circle cx="31" cy="43" r="7" />
                <circle cx="39" cy="34" r="7.5" />
                <circle cx="49" cy="25" r="8" />
                <circle cx="60" cy="23" r="7.5" />
                <circle cx="72" cy="22" r="7.5" />
                <circle cx="82" cy="32" r="7.2" />
                <circle cx="88" cy="39" r="6.2" />
                <circle cx="76" cy="43" r="7" />
                <circle cx="63" cy="38" r="7.5" />
                <circle cx="46" cy="38" r="7" />
              </g>
              {/* Sunlit emerald crown tips */}
              <g fill="#6FB04A">
                <circle cx="24" cy="43" r="3.4" />
                <circle cx="36" cy="31" r="3.8" />
                <circle cx="51" cy="21" r="4.2" />
                <circle cx="66" cy="19" r="3.8" />
                <circle cx="76" cy="20" r="3.4" />
                <circle cx="84" cy="29" r="3.5" />
                <circle cx="78" cy="39" r="3.3" />
                <circle cx="58" cy="33" r="3.8" />
              </g>
            </g>

            {/* RIPENING POMEGRANATE FRUITS (appear one by one as the 25 minutes fill up!) */}
            {BONSAI_FRUITS.map((fruit) => {
              if (progress < fruit.threshold) return null;
              const ripenRatio = Math.min(1, (progress - fruit.threshold) / 0.1 + 0.35);
              const palette = FRUIT_COLORS[fruit.hue];
              return (
                <g
                  key={fruit.id}
                  transform={`translate(${fruit.cx}, ${fruit.cy}) scale(${ripenRatio})`}
                >
                  {/* Little pomegranate crown (calyx) at bottom just like real pomegranates */}
                  <path
                    d={`M-1.3 ${fruit.r - 0.5} L0 ${fruit.r + 1.8} L1.3 ${fruit.r - 0.5} Z`}
                    fill="#9C2A1E"
                  />
                  {/* Fruit body */}
                  <circle cx="0" cy="0" r={fruit.r} fill={palette.main} />
                  {/* Warm sunlit specular highlight */}
                  <circle
                    cx={-fruit.r * 0.32}
                    cy={-fruit.r * 0.32}
                    r={fruit.r * 0.35}
                    fill={palette.highlight}
                    opacity="0.8"
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Subtle tiny running indicator dot (header only, no text/numbers) */}
        {!isHero && !isFloating && pomodoro.isRunning && (
          <span
            className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-[#458233] animate-pulse"
            aria-hidden="true"
          />
        )}

        {/* Celebratory Pomegranate Fruit Burst Explosion when 25 min finishes! */}
        {isBursting && (
          <div
            key={burstKey}
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-50"
            aria-hidden="true"
          >
            {BURST_PARTICLES.map((p) => (
              <span
                key={p.id}
                className="absolute animate-roma-burst"
                style={
                  {
                    '--tx': `${Math.round(p.tx * burstScale)}px`,
                    '--ty': `${Math.round(p.ty * burstScale)}px`,
                    '--rot': `${p.rot}deg`,
                    animationDelay: `${p.delayMs}ms`,
                  } as React.CSSProperties
                }
              >
                {p.kind === 'fruit' ? (
                  <svg
                    width={Math.round(p.size * (isHero ? 1.5 : isFloating ? 1.25 : 1))}
                    height={Math.round(p.size * (isHero ? 1.5 : isFloating ? 1.25 : 1))}
                    viewBox="0 0 14 14"
                  >
                    <path d="M5 11 L7 13.5 L9 11 Z" fill="#8C1E17" />
                    <circle cx="7" cy="6.5" r="5" fill={p.color} />
                    <circle cx="5.4" cy="5" r="1.6" fill="#FCD7A8" opacity="0.85" />
                  </svg>
                ) : (
                  <svg
                    width={Math.round(p.size * (isHero ? 1.4 : isFloating ? 1.2 : 1))}
                    height={Math.round(p.size * (isHero ? 1.4 : isFloating ? 1.2 : 1))}
                    viewBox="0 0 12 12"
                  >
                    <ellipse cx="6" cy="6" rx="5" ry="2.6" fill={p.color} />
                  </svg>
                )}
              </span>
            ))}
          </div>
        )}
      </button>

      {/* Hover-Only Hidden Telemetry Popover (time remaining + total & daily Pomodoro breakdown) */}
      {hovered && (
        <div
          role="tooltip"
          className={`absolute z-50 w-64 rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] shadow-xl p-3.5 text-left space-y-3 ${
            isHero
              ? 'top-full mt-3 left-1/2 -translate-x-1/2'
              : isFloating
              ? 'bottom-full mb-3 right-0'
              : 'top-full mt-2 right-0'
          }`}
        >
          {/* Remaining time & progress */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-[#697386] dark:text-[#A1A8BD]">
                Bonsai de Romã · {pomodoro.isRunning ? 'Em foco' : 'Pausado'}
              </p>
              <p className="font-mono text-lg font-semibold tabular-nums text-[#252638] dark:text-[#F1F2F8]">
                {formatTimerSeconds(pomodoro.remainingSec)}{' '}
                <span className="text-[11px] font-sans font-normal text-[#697386] dark:text-[#A1A8BD]">
                  restantes
                </span>
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums px-2 py-1 rounded-lg bg-[#D9F2E5]/70 dark:bg-[#183029] text-[#1D5C3E] dark:text-[#98E2BD]">
              {progressPct}%
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
            <div
              className="h-full bg-[#5A9A40] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Hidden Pomodoro Counters (Today + All-Time) */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] px-2.5 py-2">
              <div className="text-[10px] text-[#697386] dark:text-[#A1A8BD]">Hoje</div>
              <div className="font-mono font-semibold tabular-nums text-[#252638] dark:text-[#F1F2F8] mt-0.5">
                {todayPomodoros}{' '}
                <span className="font-sans font-normal text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                  {todayPomodoros === 1 ? 'romã' : 'romãs'}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] px-2.5 py-2">
              <div className="text-[10px] text-[#697386] dark:text-[#A1A8BD]">Total acumulado</div>
              <div className="font-mono font-semibold tabular-nums text-[#252638] dark:text-[#F1F2F8] mt-0.5">
                {totalPomodoros}{' '}
                <span className="font-sans font-normal text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                  ciclos
                </span>
              </div>
            </div>
          </div>

          {/* Daily Breakdown */}
          {dailyBreakdown.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-[#E5E7F0] dark:border-[#2C3044]">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#697386] dark:text-[#A1A8BD]">
                Recorte por dia
              </p>
              <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                {dailyBreakdown.map((item) => (
                  <div
                    key={item.dateKey}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span className="text-[#4A5268] dark:text-[#C8CEE0]">
                      {item.dateKey === todayKey ? 'Hoje' : formatDatePtBr(item.dateKey)}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#252638] dark:text-[#F1F2F8]">
                      {item.count} {item.count === 1 ? 'ciclo' : 'ciclos'} ·{' '}
                      {item.count * pomodoro.focusMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Controls hint + Fullscreen Focus button */}
          <div className="pt-2 border-t border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-between gap-2 text-[10px] text-[#697386] dark:text-[#A1A8BD]">
            <span>1 clique: pausar/iniciar · 2 cliques: resetar</span>
            {!isHero && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setHovered(false);
                  setPomodoroFullscreen(true);
                }}
                title="Abrir Modo Foco em tela cheia"
                className="shrink-0 w-6 h-6 rounded-md flex items-center justify-center hover:bg-[#F3F4F9] dark:hover:bg-[#222536] text-[#7B58AD] dark:text-[#C5AEED]"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
