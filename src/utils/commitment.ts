import type {
  CommitmentConfig,
  CommitmentException,
  CommitmentExceptionType,
  CommitmentPenaltyEntry,
  CommitmentState,
  DailyActivityLog,
  DailyMission,
  InauguralLessonState,
  RecoveryMission,
  StudyAppState,
} from '../types/study';
import {
  addDaysToDateKey,
  EXAM_DATE,
  formatDatePtBr,
  parseDateKey,
  PREP_DAY_DATE,
  REST_DAY_DATE,
  STUDY_START_DATE,
  TIMEZONE,
} from './dateTime';

export function isWeekendDateKey(dateKey: string): boolean {
  const day = parseDateKey(dateKey).getUTCDay();
  return day === 0 || day === 6;
}

export const DEFAULT_COMMITMENT_PIN = '5251';

export const DEFAULT_COMMITMENT_CONFIG: CommitmentConfig = {
  enabled: true,
  pinEnabled: true,
  pinCode: DEFAULT_COMMITMENT_PIN,
  penaltyPercent: 20,
  minStudyMinutes: 30,
  minCompletedQuestions: 5,
  minReviewedFlashcards: 5,
  minCompletedPomodoros: 1,
  endOfDayReminderHour: 21,
};

export const DEC18_UNAVAILABILITY_EXCEPTION: CommitmentException = {
  id: 'exc-2026-12-18-09h-11h',
  dateKey: '2026-12-18',
  type: 'reagendamento_aprovado',
  reason:
    'Dia 18/12 aberto sem penalidade — a meta de hoje foi somada ao dia 19/12 para você concluir os dias 18 e 19 juntos com tranquilidade.',
  createdAt: '2026-12-18T08:30:00-03:00',
};

export const DEC19_COMBINED_EXCEPTION: CommitmentException = {
  id: 'exc-2026-12-19-combined-18-19',
  dateKey: '2026-12-19',
  type: 'descanso_programado',
  reason:
    'Final de semana livre (sem penalidade) — as aulas dos dias 18 e 19 foram passadas para domingo (20/12) para você concluir no seu ritmo.',
  createdAt: '2026-12-18T17:00:00-03:00',
};

export const DEC20_FREE_CATCHUP_EXCEPTION: CommitmentException = {
  id: 'exc-2026-12-20-weekend-catchup-18-19',
  dateKey: '2026-12-20',
  type: 'descanso_programado',
  reason:
    'Domingo livre sem penalidade (todos os finais de semana são livres) — aulas dos dias 18 e 19 reunidas aqui para você concluir com tranquilidade.',
  createdAt: '2026-12-19T23:50:00-03:00',
};

export function createInitialCommitmentState(): CommitmentState {
  return {
    config: { ...DEFAULT_COMMITMENT_CONFIG },
    penaltyLedger: [],
    exceptions: [
      { ...DEC18_UNAVAILABILITY_EXCEPTION },
      { ...DEC19_COMBINED_EXCEPTION },
      { ...DEC20_FREE_CATCHUP_EXCEPTION },
    ],
    acknowledgedViolationIds: [],
    pendingPinViolationId: null,
    recoveryMissions: [],
    lastEvaluatedDateKey: undefined,
  };
}

/**
 * Ensures BOTH 2026-12-18 and 2026-12-19 stay open together without penalty:
 * protected from Commitment Mode penalties, reverses any penalty accidentally created for either date,
 * keeps disciplines available without an artificial reduced-hour cap, and keeps all lessons unlocked.
 */
export function ensureDec18ProtectedAndUnlocked(state: StudyAppState): StudyAppState {
  const baseCommitment = state.commitment
    ? {
        ...createInitialCommitmentState(),
        ...state.commitment,
        config: {
          ...DEFAULT_COMMITMENT_CONFIG,
          ...(state.commitment.config ?? {}),
          endOfDayReminderHour:
            state.commitment.config?.endOfDayReminderHour === 19
              ? 21
              : (state.commitment.config?.endOfDayReminderHour ?? 21),
        },
        penaltyLedger: [...(state.commitment.penaltyLedger ?? [])],
        exceptions: [...(state.commitment.exceptions ?? [])],
        acknowledgedViolationIds: [...(state.commitment.acknowledgedViolationIds ?? [])],
        recoveryMissions: [...(state.commitment.recoveryMissions ?? [])],
      }
    : createInitialCommitmentState();

  let exceptions = [...baseCommitment.exceptions];

  const hasDec18Exception = exceptions.some((ex) => ex.dateKey === '2026-12-18');
  exceptions = hasDec18Exception
    ? exceptions.map((ex) =>
        ex.id === DEC18_UNAVAILABILITY_EXCEPTION.id || ex.dateKey === '2026-12-18'
          ? { ...ex, type: 'reagendamento_aprovado' as const, reason: DEC18_UNAVAILABILITY_EXCEPTION.reason }
          : ex
      )
    : [{ ...DEC18_UNAVAILABILITY_EXCEPTION }, ...exceptions];

  const hasDec19Exception = exceptions.some((ex) => ex.dateKey === '2026-12-19');
  exceptions = hasDec19Exception
    ? exceptions.map((ex) =>
        ex.id === DEC19_COMBINED_EXCEPTION.id || ex.dateKey === '2026-12-19'
          ? {
              ...ex,
              type: 'descanso_programado' as const,
              reason: DEC19_COMBINED_EXCEPTION.reason,
            }
          : ex
      )
    : [{ ...DEC19_COMBINED_EXCEPTION }, ...exceptions];

  const hasDec20Exception = exceptions.some((ex) => ex.dateKey === '2026-12-20');
  exceptions = hasDec20Exception
    ? exceptions.map((ex) =>
        ex.id === DEC20_FREE_CATCHUP_EXCEPTION.id || ex.dateKey === '2026-12-20'
          ? {
              ...ex,
              type: 'descanso_programado' as const,
              reason: DEC20_FREE_CATCHUP_EXCEPTION.reason,
            }
          : ex
      )
    : [{ ...DEC20_FREE_CATCHUP_EXCEPTION }, ...exceptions];

  const nextScheduleOverrides = { ...(state.scheduleOverrides ?? {}) };
  const existingDec18Min = nextScheduleOverrides['2026-12-18'];
  if (existingDec18Min === 240 || existingDec18Min === 300 || existingDec18Min === 360) {
    delete nextScheduleOverrides['2026-12-18'];
  }

  let nextState: StudyAppState = {
    ...state,
    settings: {
      ...state.settings,
      freeLessonAccess: state.settings.freeLessonAccess ?? true,
    },
    scheduleOverrides: nextScheduleOverrides,
    commitment: {
      ...baseCommitment,
      exceptions,
    },
  };

  // Reverse any active penalty recorded for Dec 18, Dec 19, Dec 20, or ANY weekend (Sat/Sun)
  const protectedDates = new Set(['2026-12-18', '2026-12-19', '2026-12-20']);
  const activeProtectedPenalties = (nextState.commitment?.penaltyLedger ?? []).filter(
    (p) =>
      p.exceptionStatus === 'ativa' &&
      (protectedDates.has(p.dateKey) || isWeekendDateKey(p.dateKey))
  );
  for (const penalty of activeProtectedPenalties) {
    const reversed = reverseCommitmentPenaltyEntry(
      nextState,
      penalty.id,
      'Finais de semana e dias 18–20/12 livres sem penalidade — cronograma atualizado e XP preservado.'
    );
    nextState = reversed.nextState;
  }

  return nextState;
}

export function createInitialInauguralLessonState(): InauguralLessonState {
  return {
    completedChapterIds: [],
    challengeAnswers: {},
    flashcardsReviewedIds: [],
  };
}

export const EXCEPTION_TYPE_LABELS: Record<CommitmentExceptionType, string> = {
  doenca_emergencia: 'Doença ou emergência pessoal',
  reagendamento_aprovado: 'Reagendamento aprovado',
  descanso_programado: 'Descanso programado',
  falha_tecnica: 'Falha técnica / indisponibilidade',
  imprevisto: 'Imprevisto justificado',
};

/**
 * Returns the current hour (0-23) in America/Sao_Paulo timezone.
 */
export function getSaoPauloHour(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const hourStr = parts.find((p) => p.type === 'hour')?.value ?? '12';
  const parsed = Number(hourStr);
  return Number.isFinite(parsed) ? parsed % 24 : 12;
}

/**
 * Checks whether a date is protected from mandatory study attendance penalties:
 * - Dec 17, 2026 (Preparation & configuration day) and any earlier date
 * - Jan 16, 2027 (Mandatory rest day)
 * - Jan 17, 2027 (Examination day) and any later date
 * - Explicitly overridden 0-minute scheduled rest days in scheduleOverrides
 * - Dates covered by a registered CommitmentException (illness, emergency, approved reschedule, technical failure, etc.)
 */
export function isProtectedStudyDate(
  dateKey: string,
  exceptions: CommitmentException[],
  scheduleOverrides: Record<string, number>
): { protected: boolean; reason?: string } {
  if (dateKey <= PREP_DAY_DATE) {
    return {
      protected: true,
      reason: 'Dia de preparação e configuração (sem obrigatoriedade de estudo)',
    };
  }
  if (dateKey === REST_DAY_DATE) {
    return {
      protected: true,
      reason: 'Dia obrigatório de descanso (16 jan 2027)',
    };
  }
  if (dateKey >= EXAM_DATE) {
    return {
      protected: true,
      reason: 'Dia da prova (17 jan 2027) ou posterior',
    };
  }
  if (isWeekendDateKey(dateKey)) {
    return {
      protected: true,
      reason: 'Final de semana livre · Sábados e domingos sem penalidade (estude no seu ritmo)',
    };
  }
  if (dateKey in scheduleOverrides && scheduleOverrides[dateKey] <= 0) {
    return {
      protected: true,
      reason: 'Dia de descanso programado no calendário',
    };
  }
  const matchedException = exceptions.find((ex) => ex.dateKey === dateKey);
  if (matchedException) {
    return {
      protected: true,
      reason: `${EXCEPTION_TYPE_LABELS[matchedException.type]}: ${matchedException.reason}`,
    };
  }
  return { protected: false };
}

/**
 * Evaluates whether a day's activity log qualifies as meaningful study activity.
 * Merely opening the app NEVER counts — only completed learning tasks or recorded Pomodoro/study sessions count.
 */
export function isMeaningfulStudyDay(
  log: DailyActivityLog | undefined,
  config: CommitmentConfig,
  officialChaptersCompletedOnDay = 0
): boolean {
  if (!log) return false;
  const totalQuestions =
    (log.correctAnswers ?? 0) + (log.wrongAnswers ?? 0) + (log.blankAnswers ?? 0);

  if (log.studyMinutes >= config.minStudyMinutes) return true;
  if (log.pomodorosCompleted >= config.minCompletedPomodoros) return true;
  if (log.completedLessons.length >= 1) return true;
  if (officialChaptersCompletedOnDay >= 1) return true;
  if (totalQuestions >= config.minCompletedQuestions) return true;
  if (log.flashcardsReviewed >= config.minReviewedFlashcards) return true;
  if (log.writtenExercisesCompleted >= 1) return true;

  return false;
}

/**
 * Computes the exact XP penalty for a single unexcused missed mandatory day.
 * Deducts floor(currentXp * penaltyPercent / 100), clamped so XP never drops below 0.
 */
export function calculatePenaltyXp(
  currentXp: number,
  penaltyPercent = 20
): { deductedXp: number; remainingXp: number } {
  const safeXp = Math.max(0, Math.floor(currentXp));
  const safePct = Math.max(0, Math.min(100, penaltyPercent));
  const rawDeduction = Math.floor((safeXp * safePct) / 100);
  const deductedXp = Math.min(safeXp, Math.max(0, rawDeduction));
  return {
    deductedXp,
    remainingXp: Math.max(0, safeXp - deductedXp),
  };
}

/**
 * Evaluates all completed official mandatory study days between STUDY_START_DATE (2026-12-18)
 * and yesterday (todayKey - 1).
 *
 * Guarantees:
 * - Never penalizes Dec 17 (prep day), Jan 16 (mandatory rest), Jan 17 (exam day), or approved exceptions.
 * - Applies penalty AT MOST ONCE per missed date (idempotent ledger check).
 * - Never results in negative XP.
 * - Never deletes completed lessons, notes, bookmarks, mastery, flashcards, exam history, or achievements.
 * - Creates a gentle, manageable RecoveryMission for any new unexcused missed day.
 */
export function evaluateMissedCommitmentDays(
  state: StudyAppState,
  todayKey: string,
  nowIso: string = new Date().toISOString()
): {
  nextState: StudyAppState;
  newPenalties: CommitmentPenaltyEntry[];
} {
  const currentCommitment: CommitmentState = state.commitment
    ? {
        ...state.commitment,
        config: { ...DEFAULT_COMMITMENT_CONFIG, ...state.commitment.config },
        penaltyLedger: [...state.commitment.penaltyLedger],
        exceptions: [...state.commitment.exceptions],
        acknowledgedViolationIds: [...state.commitment.acknowledgedViolationIds],
        recoveryMissions: [...state.commitment.recoveryMissions],
      }
    : createInitialCommitmentState();

  if (!currentCommitment.config.enabled) {
    return { nextState: state, newPenalties: [] };
  }

  // Nothing to evaluate before Dec 19 (since Dec 18 is the first official mandatory study day)
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  if (yesterdayKey < STUDY_START_DATE) {
    if (currentCommitment.lastEvaluatedDateKey === todayKey && state.commitment) {
      return { nextState: state, newPenalties: [] };
    }
    return {
      nextState: {
        ...state,
        commitment: {
          ...currentCommitment,
          lastEvaluatedDateKey: todayKey,
        },
      },
      newPenalties: [],
    };
  }

  const processedDates = new Set(currentCommitment.penaltyLedger.map((p) => p.dateKey));
  const chapterCountByDate: Record<string, number> = {};
  for (const ev of state.rewardEvents) {
    if (!ev.isDemo && ev.source === 'capitulo') {
      chapterCountByDate[ev.dateKey] = (chapterCountByDate[ev.dateKey] ?? 0) + 1;
    }
  }

  let runningXp = Math.max(0, state.xp);
  const newPenalties: CommitmentPenaltyEntry[] = [];
  const newRecoveryMissions: RecoveryMission[] = [];

  let cursor = STUDY_START_DATE;
  const maxCursor = yesterdayKey > REST_DAY_DATE ? REST_DAY_DATE : yesterdayKey;

  while (cursor <= maxCursor) {
    if (!processedDates.has(cursor)) {
      const protection = isProtectedStudyDate(
        cursor,
        currentCommitment.exceptions,
        state.scheduleOverrides
      );

      if (!protection.protected) {
        const dayLog = state.dailyLogs[cursor];
        const meaningful = isMeaningfulStudyDay(
          dayLog,
          currentCommitment.config,
          chapterCountByDate[cursor] ?? 0
        );

        if (!meaningful) {
          const previousXp = runningXp;
          const { deductedXp, remainingXp } = calculatePenaltyXp(
            previousXp,
            currentCommitment.config.penaltyPercent
          );
          runningXp = remainingXp;

          const entryId = `pen-${cursor}`;
          const entry: CommitmentPenaltyEntry = {
            id: entryId,
            dateKey: cursor,
            reason: `Ausência de atividade de estudo significativa registrada em ${formatDatePtBr(
              cursor
            )} (mínimo: ${currentCommitment.config.minStudyMinutes} min ou conclusão de tarefa/Pomodoro oficial).`,
            previousXp,
            deductedXp,
            remainingXp,
            exceptionStatus: 'ativa',
            createdAt: nowIso,
          };

          newPenalties.push(entry);
          processedDates.add(cursor);

          // Gentle, manageable recovery mission to regain XP legitimately
          const hasRecovery = currentCommitment.recoveryMissions.some(
            (rm) => rm.forMissedDateKey === cursor
          );
          if (!hasRecovery) {
            const recoveryBonus = Math.max(60, Math.min(200, deductedXp > 0 ? deductedXp : 80));
            newRecoveryMissions.push({
              id: `rec-${cursor}`,
              forMissedDateKey: cursor,
              title: `Missão de Recuperação · ${formatDatePtBr(cursor)}`,
              description:
                'Conclua 2 tarefas de estudo hoje (capítulos, bateria de questões, flashcards ou ciclo Pomodoro) para reconstruir seu ritmo com tranquilidade.',
              targetTasks: 2,
              completedTasks: 0,
              xpBonus: recoveryBonus,
              completed: false,
              createdAt: nowIso,
            });
          }
        }
      }
    }
    cursor = addDaysToDateKey(cursor, 1);
  }

  if (newPenalties.length === 0) {
    if (currentCommitment.lastEvaluatedDateKey === todayKey && state.commitment) {
      return { nextState: state, newPenalties: [] };
    }
    return {
      nextState: {
        ...state,
        commitment: {
          ...currentCommitment,
          lastEvaluatedDateKey: todayKey,
        },
      },
      newPenalties: [],
    };
  }

  const latestViolation = newPenalties[newPenalties.length - 1];
  const nextPendingPin =
    currentCommitment.config.pinEnabled
      ? latestViolation.id
      : currentCommitment.pendingPinViolationId;

  const updatedCommitment: CommitmentState = {
    ...currentCommitment,
    penaltyLedger: [...newPenalties.reverse(), ...currentCommitment.penaltyLedger],
    recoveryMissions: [...newRecoveryMissions, ...currentCommitment.recoveryMissions],
    pendingPinViolationId: nextPendingPin,
    lastEvaluatedDateKey: todayKey,
  };

  return {
    nextState: {
      ...state,
      xp: runningXp,
      commitment: updatedCommitment,
    },
    newPenalties,
  };
}

/**
 * Reverses a previously applied penalty entry without deleting the historical record,
 * restoring the exact deducted XP and clearing the PIN lock if it referred to that entry.
 */
export function reverseCommitmentPenaltyEntry(
  state: StudyAppState,
  penaltyId: string,
  reversalReason: string,
  nowIso: string = new Date().toISOString()
): { nextState: StudyAppState; restoredXp: number } {
  const commitment = state.commitment ?? createInitialCommitmentState();
  const target = commitment.penaltyLedger.find((p) => p.id === penaltyId);
  if (!target || target.exceptionStatus !== 'ativa') {
    return { nextState: state, restoredXp: 0 };
  }

  const cleanReason =
    reversalReason.trim() || 'Penalidade revertida manualmente após revisão de justificativa.';

  const updatedLedger = commitment.penaltyLedger.map((entry) =>
    entry.id === penaltyId
      ? {
          ...entry,
          exceptionStatus: 'revertida' as const,
          reversalReason: cleanReason,
          reversedAt: nowIso,
        }
      : entry
  );

  // Also add an exception record for that date so future evaluations keep it protected
  const hasExceptionForDate = commitment.exceptions.some((ex) => ex.dateKey === target.dateKey);
  const updatedExceptions: CommitmentException[] = hasExceptionForDate
    ? commitment.exceptions
    : [
        {
          id: `exc-rev-${target.dateKey}-${Date.now()}`,
          dateKey: target.dateKey,
          type: 'imprevisto',
          reason: `Reversão de penalidade: ${cleanReason}`,
          createdAt: nowIso,
        },
        ...commitment.exceptions,
      ];

  const nextPendingPin =
    commitment.pendingPinViolationId === penaltyId ? null : commitment.pendingPinViolationId;

  return {
    nextState: {
      ...state,
      xp: state.xp + target.deductedXp,
      commitment: {
        ...commitment,
        penaltyLedger: updatedLedger,
        exceptions: updatedExceptions,
        pendingPinViolationId: nextPendingPin,
      },
    },
    restoredXp: target.deductedXp,
  };
}

/**
 * Acknowledges the active commitment violation using the behavioral PIN code.
 * Unlocks normal lesson access once the code matches; never blocks Aula 00, calendar, notes, or settings.
 */
export function acknowledgeCommitmentViolationWithPin(
  state: StudyAppState,
  enteredPin: string
): { ok: boolean; nextState: StudyAppState; error?: string } {
  const commitment = state.commitment ?? createInitialCommitmentState();
  const expectedPin = commitment.config.pinCode || DEFAULT_COMMITMENT_PIN;

  if (enteredPin.trim() !== expectedPin) {
    return {
      ok: false,
      nextState: state,
      error: 'Código de compromisso incorreto. Verifique o PIN configurado e tente novamente.',
    };
  }

  const violationId = commitment.pendingPinViolationId;
  const acknowledged = violationId
    ? Array.from(new Set([...commitment.acknowledgedViolationIds, violationId]))
    : commitment.acknowledgedViolationIds;

  return {
    ok: true,
    nextState: {
      ...state,
      commitment: {
        ...commitment,
        acknowledgedViolationIds: acknowledged,
        pendingPinViolationId: null,
      },
    },
  };
}

/**
 * Determines whether the proactive end-of-day reminder should be highlighted
 * for the current day in America/Sao_Paulo.
 */
export function getProactiveReminderStatus(params: {
  todayKey: string;
  currentHourSaoPaulo: number;
  todayLog: DailyActivityLog;
  todayMissions: DailyMission[];
  commitment: CommitmentState;
  scheduleOverrides: Record<string, number>;
}): {
  isMandatoryToday: boolean;
  hasMeaningfulStudyToday: boolean;
  pendingMissionsCount: number;
  isEndOfDayWarning: boolean;
  protectionReason?: string;
} {
  const {
    todayKey,
    currentHourSaoPaulo,
    todayLog,
    todayMissions,
    commitment,
    scheduleOverrides,
  } = params;

  const protection = isProtectedStudyDate(
    todayKey,
    commitment.exceptions,
    scheduleOverrides
  );

  if (protection.protected || !commitment.config.enabled) {
    return {
      isMandatoryToday: false,
      hasMeaningfulStudyToday: false,
      pendingMissionsCount: 0,
      isEndOfDayWarning: false,
      protectionReason: protection.reason,
    };
  }

  const pendingMissionsCount = todayMissions.filter((m) => !m.completed).length;
  const hasMeaningfulStudyToday = isMeaningfulStudyDay(todayLog, commitment.config);
  const isEndOfDayWarning =
    currentHourSaoPaulo >= commitment.config.endOfDayReminderHour &&
    (!hasMeaningfulStudyToday || pendingMissionsCount > 0);

  return {
    isMandatoryToday: true,
    hasMeaningfulStudyToday,
    pendingMissionsCount,
    isEndOfDayWarning,
  };
}
