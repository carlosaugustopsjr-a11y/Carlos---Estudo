import type {
  AdaptiveDayBlock,
  AdaptiveDaySchedule,
  Lesson,
  LessonProgress,
  LessonScheduleInfo,
  ScheduleFeasibilityReport,
  Subject,
  SubjectFeasibilityStatus,
  UserSettings,
} from '../types/study';

export const TIMEZONE = 'America/Sao_Paulo';
export const PREP_DAY_DATE = '2026-12-17';
export const STUDY_START_DATE = '2026-12-18';
export const THEORY_CUTOFF_DATE = '2027-01-10';
export const MOCK_PHASE_START = '2027-01-11';
export const MOCK_PHASE_END = '2027-01-15';
export const REST_DAY_DATE = '2027-01-16';
export const EXAM_DATE = '2027-01-17';

export function getSaoPauloDateKey(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date); // YYYY-MM-DD
}

export function getSaoPauloNowParts(date: Date = new Date()): {
  dateKey: string;
  timeStr: string;
  weekdayIndex: number; // 0=Sun..6=Sat
  weekdayPt: string;
} {
  const dateKey = getSaoPauloDateKey(date);
  const timeStr = new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

  const weekdayLong = new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIMEZONE,
    weekday: 'long',
  }).format(date);

  const parsed = parseDateKey(dateKey);
  return {
    dateKey,
    timeStr,
    weekdayIndex: parsed.getUTCDay(),
    weekdayPt: weekdayLong.charAt(0).toUpperCase() + weekdayLong.slice(1),
  };
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const dt = parseDateKey(dateKey);
  dt.setUTCDate(dt.getUTCDate() + days);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey).getTime();
  const b = parseDateKey(toKey).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function formatDatePtBr(dateKey: string, withWeekday = false): string {
  const dt = parseDateKey(dateKey);
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withWeekday ? { weekday: 'short' } : {}),
  }).format(dt);
}

export function formatMinutesHuman(minutes: number): string {
  if (minutes <= 0) return '0 min';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, '0')}min`;
}

export function formatHoursHuman(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded.toLocaleString('pt-BR')}h`;
}

export function formatTimerSeconds(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getCountdownToExam(now: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  isPast: boolean;
  isExamDay: boolean;
} {
  // Exam starts at 08:00 America/Sao_Paulo (UTC-3 => 11:00 UTC) on 2027-01-17
  const examUtcMs = Date.UTC(2027, 0, 17, 11, 0, 0);
  const diffMs = examUtcMs - now.getTime();
  const todayKey = getSaoPauloDateKey(now);
  if (diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      isPast: todayKey > EXAM_DATE,
      isExamDay: todayKey === EXAM_DATE,
    };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return {
    days,
    hours,
    minutes,
    isPast: false,
    isExamDay: todayKey === EXAM_DATE,
  };
}

export function getCountdownToOfficialStart(now: Date = new Date()): {
  hasStarted: boolean;
  isPrepDay: boolean;
  hours: number;
  minutes: number;
} {
  const todayKey = getSaoPauloDateKey(now);
  // Official start: 2026-12-18 00:00 America/Sao_Paulo (UTC-3 => 03:00 UTC)
  const startUtcMs = Date.UTC(2026, 11, 18, 3, 0, 0);
  const diffMs = startUtcMs - now.getTime();
  if (todayKey >= STUDY_START_DATE || diffMs <= 0) {
    return {
      hasStarted: true,
      isPrepDay: false,
      hours: 0,
      minutes: 0,
    };
  }
  const totalMinutes = Math.max(1, Math.floor(diffMs / 60000));
  return {
    hasStarted: false,
    isPrepDay: todayKey === PREP_DAY_DATE,
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

export function isFullMockWeekday(dateKey: string): boolean {
  const day = parseDateKey(dateKey).getUTCDay();
  // Friday (5), Saturday (6), Sunday (0)
  return day === 5 || day === 6 || day === 0;
}

export function isPrepDayKey(dateKey: string): boolean {
  return dateKey === PREP_DAY_DATE;
}

export function isOfficialStudyDayKey(dateKey: string): boolean {
  return dateKey >= STUDY_START_DATE && dateKey <= MOCK_PHASE_END;
}

export function getStudyCalendarDateKeys(): string[] {
  const keys: string[] = [];
  let cursor = PREP_DAY_DATE;
  while (cursor <= EXAM_DATE) {
    keys.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
  }
  return keys;
}

/**
 * Computes the next spaced-repetition date anchored to at least Dec 18, 2026
 * and capped at Jan 15, 2027 (never scheduling on the mandatory rest day Jan 16).
 */
export function computeSpacedRepetitionNextDate(
  todayKey: string,
  baseIntervalDays: number
): { nextReviewDate: string; effectiveIntervalDays: number } {
  const anchorKey = todayKey < STUDY_START_DATE ? STUDY_START_DATE : todayKey;
  const daysUntilMockEnd = Math.max(0, diffDaysBetweenKeys(anchorKey, MOCK_PHASE_END));

  let intervalDays = Math.max(1, baseIntervalDays);
  if (daysUntilMockEnd <= 5) {
    intervalDays = Math.min(intervalDays, Math.max(1, Math.floor(daysUntilMockEnd / 2) || 1));
  } else if (daysUntilMockEnd <= 12) {
    intervalDays = Math.min(intervalDays, 5);
  } else if (daysUntilMockEnd <= 18) {
    intervalDays = Math.min(intervalDays, 7);
  }

  let candidate = addDaysToDateKey(anchorKey, intervalDays);
  if (candidate > MOCK_PHASE_END) {
    candidate = MOCK_PHASE_END;
  }
  if (candidate === REST_DAY_DATE) {
    candidate = MOCK_PHASE_END;
  }

  const effectiveIntervalDays = Math.max(0, diffDaysBetweenKeys(anchorKey, candidate));
  return { nextReviewDate: candidate, effectiveIntervalDays };
}

/**
 * Generates an adaptive schedule from Dec 17, 2026 (Preparation Day, optional)
 * through the official journey Dec 18, 2026 – Jan 17, 2027.
 * Respects daily budget (up to 8h), max 3 subjects/day, priority, syllabus coverage,
 * actual student performance, and mandatory phase boundaries.
 */
export function buildAdaptiveSchedule(
  subjects: Subject[],
  settings: UserSettings,
  subjectMastery: Record<string, number>,
  scheduleOverrides: Record<string, number>,
  subjectCoverage: Record<string, number> = {}
): AdaptiveDaySchedule[] {
  // Rank subjects by preliminary priority + adaptive boost for lower official mastery & lower syllabus coverage
  const rankedSubjects = [...subjects].sort((a, b) => {
    const masteryA = subjectMastery[a.id] ?? 0;
    const masteryB = subjectMastery[b.id] ?? 0;
    const covA = subjectCoverage[a.id] ?? 0;
    const covB = subjectCoverage[b.id] ?? 0;

    // Lower score = scheduled earlier and more frequently
    const scoreA = a.priority * 12 + masteryA * 0.14 + covA * 0.08;
    const scoreB = b.priority * 12 + masteryB * 0.14 + covB * 0.08;
    return scoreA - scoreB;
  });

  const allDates = getStudyCalendarDateKeys();
  let intensiveDayIndex = 0;

  return allDates.map((dateKey) => {
    const isPrepDay = dateKey === PREP_DAY_DATE;
    const isRestDay = dateKey === REST_DAY_DATE;
    const isExamDay = dateKey === EXAM_DATE;
    const isMockPhase = dateKey >= MOCK_PHASE_START && dateKey <= MOCK_PHASE_END;

    if (isPrepDay) {
      return {
        dateKey,
        phaseLabel: 'Dia de Preparação e Configuração',
        totalBudgetMinutes: 0,
        subjects: [],
        blocks: [
          {
            type: 'preparacao',
            label:
              'Organização opcional: conectar Google Drive, importar PDFs na Biblioteca, revisar prioridades e ajustar conforto visual (sem missões obrigatórias)',
            minutes: 0,
            subjectIds: [],
          },
        ],
        isPrepDay: true,
        isRestDay: false,
        isExamDay: false,
        isFullMockDay: false,
        isMockPhase: false,
        isIntroDay: false,
      };
    }

    if (isExamDay) {
      return {
        dateKey,
        phaseLabel: 'Dia da Prova',
        totalBudgetMinutes: 0,
        subjects: [],
        blocks: [
          {
            type: 'prova',
            label: 'Prova Câmara dos Deputados — Analista Legislativo (Jornalismo · Cebraspe)',
            minutes: 0,
            subjectIds: [],
          },
        ],
        isPrepDay: false,
        isRestDay: false,
        isExamDay: true,
        isFullMockDay: false,
        isMockPhase: false,
        isIntroDay: false,
      };
    }

    if (isRestDay) {
      return {
        dateKey,
        phaseLabel: 'Dia de Descanso Obrigatório',
        totalBudgetMinutes: 0,
        subjects: [],
        blocks: [
          {
            type: 'descanso',
            label: 'Descanso obrigatório: repouso mental, hidratação, sono e logística para a prova',
            minutes: 0,
            subjectIds: [],
          },
        ],
        isPrepDay: false,
        isRestDay: true,
        isExamDay: false,
        isFullMockDay: false,
        isMockPhase: false,
        isIntroDay: false,
      };
    }

    const dayIdx = intensiveDayIndex++;
    const isWeekendMock = isFullMockWeekday(dateKey) && !isMockPhase;

    const baseBudget = settings.intensiveDayMinutes;
    const budget = Math.max(
      60,
      Math.min(480, scheduleOverrides[dateKey] ?? baseBudget)
    );

    // Distribute up to 3 subjects per day (2 if compact budget <= 3h) weighted by priority, mastery & coverage
    const maxSubjectsToday = budget <= 180 ? 2 : 3;
    const topTier = rankedSubjects.slice(0, 5);
    const midTier = rankedSubjects.slice(5, 9);
    const supportTier = rankedSubjects.slice(9, 12);

    const candidates: Subject[] = [];
    if (isMockPhase) {
      // Strategic revision prioritizes top-tier & weakest-mastery subjects
      const weakestFirst = [...subjects].sort((a, b) => {
        const mA = subjectMastery[a.id] ?? 0;
        const mB = subjectMastery[b.id] ?? 0;
        if (mA !== mB) return mA - mB;
        return a.priority - b.priority;
      });
      candidates.push(
        weakestFirst[dayIdx % weakestFirst.length],
        topTier[dayIdx % topTier.length],
        topTier[(dayIdx + 2) % topTier.length]
      );
    } else {
      const s1 = topTier[dayIdx % topTier.length];
      const s2 =
        dayIdx % 2 === 0
          ? topTier[(dayIdx + 2) % topTier.length]
          : midTier[dayIdx % midTier.length];
      const s3 =
        dayIdx % 3 === 0
          ? supportTier[Math.floor(dayIdx / 3) % Math.max(1, supportTier.length)]
          : midTier[(dayIdx + 1) % midTier.length];
      candidates.push(s1, s2, s3);
    }

    const picked: Subject[] = [];
    for (const c of candidates) {
      if (c && !picked.some((p) => p.id === c.id) && picked.length < maxSubjectsToday) {
        picked.push(c);
      }
    }
    for (const fallback of rankedSubjects) {
      if (picked.length >= maxSubjectsToday) break;
      if (!picked.some((p) => p.id === fallback.id)) {
        picked.push(fallback);
      }
    }

    const blocks: AdaptiveDayBlock[] = [];

    if (isMockPhase) {
      // Jan 11-15: comprehensive mock examinations, corrections and strategic revision
      const mockMins = Math.round(budget * 0.45);
      const correctionMins = Math.round(budget * 0.25);
      const discursivaMins = Math.round(budget * 0.15);
      const flashMins = Math.max(0, budget - mockMins - correctionMins - discursivaMins);
      blocks.push(
        {
          type: 'simulado',
          label: 'Simulado Geral Integrado Cebraspe',
          minutes: mockMins,
          subjectIds: picked.map((s) => s.id),
        },
        {
          type: 'correcao',
          label: 'Correção Detalhada e Caderno de Erros (4/4)',
          minutes: correctionMins,
          subjectIds: picked.map((s) => s.id),
        },
        {
          type: 'discursiva',
          label: 'Prática Discursiva Cronometrada',
          minutes: discursivaMins,
          subjectIds: ['discursiva'],
        },
        {
          type: 'flashcards',
          label: 'Revisão Estratégica e Flashcards',
          minutes: flashMins,
          subjectIds: picked.map((s) => s.id),
        }
      );
    } else {
      // Intensive period Dec 18, 2026 – Jan 10, 2027 (up to 8h/day = 480 min)
      // Daily components: Theory + Cebraspe Questions + Corrections + Flashcards + Written Practice
      const discursivaMins = Math.max(10, Math.min(45, Math.round(budget * 0.085)));
      const flashcardsMins = Math.max(10, Math.min(40, Math.round(budget * 0.075)));
      const correctionMins = Math.max(10, Math.min(55, Math.round(budget * 0.095)));
      const questionsMins = Math.max(15, Math.round(budget * 0.185));
      const theoryMins = Math.max(
        15,
        budget - discursivaMins - flashcardsMins - correctionMins - questionsMins
      );

      const isDec18Flex = dateKey === '2026-12-18';
      const isDec19Combined = dateKey === '2026-12-19';

      blocks.push(
        {
          type: 'teoria',
          label: isDec19Combined
            ? 'Teoria Estruturada e Recuperação Ativa (Dias 18 e 19 combinados)'
            : isDec18Flex
            ? 'Teoria Estruturada e Recuperação Ativa (Dia 18 aberto · sem penalidade)'
            : 'Teoria Estruturada e Recuperação Ativa',
          minutes: theoryMins,
          subjectIds: picked.map((s) => s.id),
        },
        {
          type: isWeekendMock ? 'simulado' : 'questoes',
          label: isDec19Combined
            ? 'Questões Cebraspe / Simulado combinado (Dias 18 e 19)'
            : isWeekendMock
            ? 'Questões Cebraspe / Simulado de Fim de Semana'
            : 'Bateria de Questões Cebraspe (Certo/Errado)',
          minutes: questionsMins,
          subjectIds: picked.map((s) => s.id),
        },
        {
          type: 'correcao',
          label: 'Correções Comentadas e Caderno de Erros',
          minutes: correctionMins,
          subjectIds: picked.map((s) => s.id),
        },
        {
          type: 'flashcards',
          label: 'Flashcards (Repetição Espaçada)',
          minutes: flashcardsMins,
          subjectIds: picked.map((s) => s.id),
        },
        {
          type: 'discursiva',
          label: 'Prática Discursiva Diária',
          minutes: discursivaMins,
          subjectIds: ['discursiva'],
        }
      );
    }

    const phaseLabel = isMockPhase
      ? 'Reta Final — Simulados, Correções e Revisão'
      : dateKey === '2026-12-18'
      ? 'Dia 18 aberto (sem penalidade) · Meta somada com 19/12'
      : dateKey === '2026-12-19'
      ? 'Mutirão 18 + 19 dez · Meta combinada dos dois dias (sem penalidade)'
      : isWeekendMock
      ? 'Ciclo Intensivo · Teoria, Simulado e Discursiva'
      : 'Ciclo Intensivo — Teoria, Questões e Discursiva';

    return {
      dateKey,
      phaseLabel,
      totalBudgetMinutes: budget,
      subjects: picked,
      blocks,
      isPrepDay: false,
      isRestDay: false,
      isExamDay: false,
      isFullMockDay: isWeekendMock || isMockPhase,
      isMockPhase,
      isIntroDay: false,
    };
  });
}

/**
 * Evaluates realistic syllabus feasibility from the remaining intensive window
 * (max(todayKey, STUDY_START_DATE) through Jan 10, 2027) and flags any subjects
 * or total workload that cannot realistically fit.
 */
export function computeScheduleFeasibility(
  schedule: AdaptiveDaySchedule[],
  subjects: Subject[],
  subjectMastery: Record<string, number>,
  subjectCoverage: Record<string, number>,
  todayKey: string
): ScheduleFeasibilityReport {
  const effectiveStartKey = todayKey < STUDY_START_DATE ? STUDY_START_DATE : todayKey;

  const remainingIntensiveDaysList = schedule.filter(
    (d) =>
      d.dateKey >= effectiveStartKey &&
      d.dateKey <= THEORY_CUTOFF_DATE &&
      !d.isPrepDay &&
      !d.isRestDay &&
      !d.isExamDay
  );

  const remainingMockDaysList = schedule.filter(
    (d) => d.dateKey >= effectiveStartKey && d.isMockPhase
  );

  const availableIntensiveMinutes = remainingIntensiveDaysList.reduce(
    (acc, d) => acc + d.totalBudgetMinutes,
    0
  );
  const availableTheoryMinutes = remainingIntensiveDaysList.reduce(
    (acc, d) =>
      acc +
      d.blocks
        .filter((b) => b.type === 'teoria' || b.type === 'discursiva')
        .reduce((s, b) => s + b.minutes, 0),
    0
  );

  // Sum allocated minutes per subject across remaining intensive days
  const allocatedMinutesBySubject: Record<string, number> = {};
  for (const s of subjects) {
    allocatedMinutesBySubject[s.id] = 0;
  }

  for (const day of remainingIntensiveDaysList) {
    for (const block of day.blocks) {
      if (block.minutes <= 0 || block.subjectIds.length === 0) continue;
      const share = block.minutes / block.subjectIds.length;
      for (const sid of block.subjectIds) {
        allocatedMinutesBySubject[sid] = (allocatedMinutesBySubject[sid] ?? 0) + share;
      }
    }
  }

  const allSubjects: SubjectFeasibilityStatus[] = [...subjects]
    .sort((a, b) => a.priority - b.priority)
    .map((s) => {
      const masteryPct = subjectMastery[s.id] ?? 0;
      const coveragePct = subjectCoverage[s.id] ?? 0;
      // Completed fraction reduces remaining target hours proportionally (max 75% reduction to preserve review)
      const combinedProgress = Math.min(1, (masteryPct * 0.6 + coveragePct * 0.4) / 100);
      const remainingRequiredHours = Math.max(
        2,
        Math.round(s.targetHours * (1 - combinedProgress * 0.75) * 10) / 10
      );
      const allocatedHours = Math.round(((allocatedMinutesBySubject[s.id] ?? 0) / 60) * 10) / 10;
      const deficitHours = Math.max(
        0,
        Math.round((remainingRequiredHours - allocatedHours) * 10) / 10
      );

      let status: SubjectFeasibilityStatus['status'] = 'adequado';
      if (deficitHours >= 4 || (remainingRequiredHours > 0 && allocatedHours < remainingRequiredHours * 0.78)) {
        status = 'excede_cronograma';
      } else if (deficitHours >= 1.5) {
        status = 'apertado';
      }

      return {
        subjectId: s.id,
        subjectCode: s.code,
        subjectName: s.name,
        priority: s.priority,
        targetHours: s.targetHours,
        remainingRequiredHours,
        allocatedHours,
        deficitHours,
        coveragePct,
        masteryPct,
        status,
      };
    });

  const totalRequiredHours =
    Math.round(allSubjects.reduce((acc, s) => acc + s.remainingRequiredHours, 0) * 10) / 10;
  const availableIntensiveHours = Math.round((availableIntensiveMinutes / 60) * 10) / 10;
  const availableTheoryHours = Math.round((availableTheoryMinutes / 60) * 10) / 10;
  const overflowHours = Math.max(
    0,
    Math.round((totalRequiredHours - availableIntensiveHours) * 10) / 10
  );

  const flaggedSubjects = allSubjects.filter((s) => s.status === 'excede_cronograma');
  const fitsSchedule = overflowHours <= 0 && flaggedSubjects.length === 0;

  const recommendations: string[] = [];
  if (overflowHours > 0) {
    recommendations.push(
      `A meta atual do edital soma ${formatHoursHuman(totalRequiredHours)}, superando em ${formatHoursHuman(overflowHours)} o orçamento disponível de ${formatHoursHuman(availableIntensiveHours)} entre ${formatDatePtBr(effectiveStartKey)} e 10 jan.`
    );
  }
  if (flaggedSubjects.length > 0) {
    const names = flaggedSubjects
      .slice(0, 4)
      .map((s) => `${s.subjectCode}. ${s.subjectName} (−${formatHoursHuman(s.deficitHours)})`)
      .join(', ');
    recommendations.push(
      `Disciplinas com risco de cobertura incompleta antes de 10 jan: ${names}${
        flaggedSubjects.length > 4 ? ` e mais ${flaggedSubjects.length - 4}` : ''
      }.`
    );
    recommendations.push(
      'Priorize estudo orientado por questões Cebraspe e resumos objetivos nas disciplinas de menor peso (09–12) para proteger Regimento Interno, Jornalismo, Processo Legislativo e Discursiva.'
    );
  } else if (remainingIntensiveDaysList.length > 0) {
    recommendations.push(
      `O orçamento configurado (${formatHoursHuman(availableIntensiveHours)} em ${remainingIntensiveDaysList.length} dia(s) intensivo(s)) acomoda a meta restante até 10 jan.`
    );
  }

  return {
    effectiveStartKey,
    remainingIntensiveDays: remainingIntensiveDaysList.length,
    remainingMockDays: remainingMockDaysList.length,
    availableIntensiveHours,
    availableTheoryHours,
    totalRequiredHours,
    overflowHours,
    fitsSchedule,
    flaggedSubjects,
    allSubjects,
    recommendations,
  };
}

/**
 * Recalculates target dates for each lesson sequence starting from Dec 18, 2026.
 */
export function buildLessonScheduleMap(
  lessons: Lesson[],
  subjects: Subject[],
  schedule: AdaptiveDaySchedule[],
  lessonProgress: Record<string, LessonProgress>
): Record<string, LessonScheduleInfo> {
  const result: Record<string, LessonScheduleInfo> = {};
  const intensiveDays = schedule.filter(
    (d) => !d.isPrepDay && !d.isRestDay && !d.isExamDay && !d.isMockPhase
  );
  const mockDays = schedule.filter((d) => d.isMockPhase);
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  // Group lessons per subject sorted by real-first then order
  const bySubject = new Map<string, Lesson[]>();
  for (const l of lessons) {
    const list = bySubject.get(l.subjectId) ?? [];
    list.push(l);
    bySubject.set(l.subjectId, list);
  }

  for (const [subjectId, list] of bySubject.entries()) {
    const sorted = [...list].sort((a, b) => {
      const realA = a.origin !== 'demonstracao' ? 0 : 1;
      const realB = b.origin !== 'demonstracao' ? 0 : 1;
      if (realA !== realB) return realA - realB;
      return a.order - b.order;
    });

    const subjectDays = intensiveDays.filter((d) =>
      d.subjects.some((s) => s.id === subjectId)
    );
    const subjPriority = subjectById.get(subjectId)?.priority ?? 12;

    let slotIdx = 0;
    for (const lesson of sorted) {
      const prog = lessonProgress[lesson.id];
      if (prog?.completedAt) {
        result[lesson.id] = {
          lessonId: lesson.id,
          scheduledDateKey: prog.completedAt.slice(0, 10),
          fitsBeforeTheoryCutoff: true,
          phaseLabel: 'Concluída',
        };
        continue;
      }

      if (slotIdx < subjectDays.length) {
        const targetDay = subjectDays[slotIdx];
        result[lesson.id] = {
          lessonId: lesson.id,
          scheduledDateKey: targetDay.dateKey,
          fitsBeforeTheoryCutoff: targetDay.dateKey <= THEORY_CUTOFF_DATE,
          phaseLabel: 'Ciclo Intensivo (18 dez – 10 jan)',
        };
      } else if (intensiveDays.length > 0 && subjPriority <= 6 && slotIdx < subjectDays.length + 2) {
        const overflowDay = intensiveDays[intensiveDays.length - 1];
        result[lesson.id] = {
          lessonId: lesson.id,
          scheduledDateKey: overflowDay.dateKey,
          fitsBeforeTheoryCutoff: true,
          phaseLabel: 'Limite da janela teórica (10 jan)',
        };
      } else {
        const fallbackDate = mockDays[0]?.dateKey ?? MOCK_PHASE_START;
        result[lesson.id] = {
          lessonId: lesson.id,
          scheduledDateKey: fallbackDate,
          fitsBeforeTheoryCutoff: false,
          phaseLabel: 'Excede janela teórica (10 jan)',
        };
      }
      slotIdx += 1;
    }
  }

  return result;
}

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const thresholds = [
    { level: 1, xp: 0, title: 'Iniciante Legislativo' },
    { level: 2, xp: 200, title: 'Observador Parlamentar' },
    { level: 3, xp: 500, title: 'Estudante Disciplinado' },
    { level: 4, xp: 900, title: 'Redator em Formação' },
    { level: 5, xp: 1400, title: 'Analista Júnior' },
    { level: 6, xp: 2100, title: 'Estrategista Cebraspe' },
    { level: 7, xp: 3000, title: 'Especialista Regimental' },
    { level: 8, xp: 4100, title: 'Comentarista Constitucional' },
    { level: 9, xp: 5400, title: 'Mestre da Discursiva' },
    { level: 10, xp: 7000, title: 'Rumo à Câmara 2027' },
  ];

  let current = thresholds[0];
  let next = thresholds[1];

  for (let i = 0; i < thresholds.length; i++) {
    if (xp >= thresholds[i].xp) {
      current = thresholds[i];
      next = thresholds[i + 1] ?? {
        level: current.level + 1,
        xp: current.xp + 2000,
        title: 'Domínio Legislativo Pleno',
      };
    }
  }

  const span = Math.max(1, next.xp - current.xp);
  const gained = Math.max(0, xp - current.xp);
  return {
    level: current.level,
    title: current.title,
    currentLevelXp: gained,
    nextLevelXp: span,
    progressPercent: Math.min(100, Math.round((gained / span) * 100)),
  };
}
