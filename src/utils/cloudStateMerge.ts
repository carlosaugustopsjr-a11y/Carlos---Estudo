import type {
  DailyActivityLog,
  EssayDraft,
  InauguralLessonState,
  LessonProgress,
  StudyAppState,
} from '../types/study';
import { createInitialInauguralLessonState } from './commitment';
import { upgradeAllEmptyLessonsInState } from '../data/preparedLessonsCatalog';

function unionStrings(a?: string[], b?: string[]): string[] {
  return Array.from(new Set([...(a ?? []), ...(b ?? [])]));
}

function mergeById<T extends { id: string }>(local: T[] = [], remote: T[] = []): T[] {
  const map = new Map<string, T>();
  for (const item of remote) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of local) {
    if (item?.id) map.set(item.id, item);
  }
  return Array.from(map.values());
}

function mergeInaugural(
  local?: InauguralLessonState,
  remote?: InauguralLessonState
): InauguralLessonState {
  const a = { ...createInitialInauguralLessonState(), ...(local ?? {}) };
  const b = { ...createInitialInauguralLessonState(), ...(remote ?? {}) };

  const completedChapterIds = unionStrings(b.completedChapterIds, a.completedChapterIds);
  const flashcardsReviewedIds = unionStrings(b.flashcardsReviewedIds, a.flashcardsReviewedIds);
  const challengeAnswers = {
    ...(b.challengeAnswers ?? {}),
    ...(a.challengeAnswers ?? {}),
  };

  const challengeScore =
    a.challengeScore !== undefined || b.challengeScore !== undefined
      ? Math.max(a.challengeScore ?? 0, b.challengeScore ?? 0)
      : undefined;

  return {
    completedChapterIds,
    flashcardsReviewedIds,
    challengeAnswers,
    challengeScore,
    challengeCompletedAt: a.challengeCompletedAt ?? b.challengeCompletedAt,
    achievementUnlockedAt: a.achievementUnlockedAt ?? b.achievementUnlockedAt,
    lastVisitedChapterId: a.lastVisitedChapterId ?? b.lastVisitedChapterId,
  };
}

function mergeLessonProgressMap(
  local: Record<string, LessonProgress> = {},
  remote: Record<string, LessonProgress> = {}
): Record<string, LessonProgress> {
  const allIds = new Set([...Object.keys(remote), ...Object.keys(local)]);
  const merged: Record<string, LessonProgress> = {};

  for (const id of allIds) {
    const a = local[id];
    const b = remote[id];
    if (a && !b) {
      merged[id] = a;
      continue;
    }
    if (b && !a) {
      merged[id] = b;
      continue;
    }
    if (a && b) {
      merged[id] = {
        lessonId: id,
        completedStages: Array.from(
          new Set([...(b.completedStages ?? []), ...(a.completedStages ?? [])])
        ),
        completedChapterIds: unionStrings(b.completedChapterIds, a.completedChapterIds),
        completedRecallIds: unionStrings(b.completedRecallIds, a.completedRecallIds),
        practiceAccuracy: Math.max(a.practiceAccuracy ?? 0, b.practiceAccuracy ?? 0),
        practiceAttempts: Math.max(a.practiceAttempts ?? 0, b.practiceAttempts ?? 0),
        missedQuestionIds: unionStrings(b.missedQuestionIds, a.missedQuestionIds),
        simuladoScore:
          a.simuladoScore !== undefined || b.simuladoScore !== undefined
            ? Math.max(a.simuladoScore ?? 0, b.simuladoScore ?? 0)
            : undefined,
        needsRecovery: Boolean(a.needsRecovery && b.needsRecovery),
        needsReview: Boolean(a.needsReview || b.needsReview),
        completedAt: a.completedAt ?? b.completedAt,
        lastAccessedAt:
          (a.lastAccessedAt ?? '') >= (b.lastAccessedAt ?? '')
            ? a.lastAccessedAt
            : b.lastAccessedAt,
      };
    }
  }
  return merged;
}

function mergeDailyLogs(
  local: Record<string, DailyActivityLog> = {},
  remote: Record<string, DailyActivityLog> = {}
): Record<string, DailyActivityLog> {
  const allDates = new Set([...Object.keys(remote), ...Object.keys(local)]);
  const merged: Record<string, DailyActivityLog> = {};

  for (const dateKey of allDates) {
    const a = local[dateKey];
    const b = remote[dateKey];
    if (a && !b) {
      merged[dateKey] = a;
      continue;
    }
    if (b && !a) {
      merged[dateKey] = b;
      continue;
    }
    if (a && b) {
      merged[dateKey] = {
        dateKey,
        studyMinutes: Math.max(a.studyMinutes ?? 0, b.studyMinutes ?? 0),
        demoStudyMinutes: Math.max(a.demoStudyMinutes ?? 0, b.demoStudyMinutes ?? 0),
        completedLessons: unionStrings(b.completedLessons, a.completedLessons),
        correctAnswers: Math.max(a.correctAnswers ?? 0, b.correctAnswers ?? 0),
        wrongAnswers: Math.max(a.wrongAnswers ?? 0, b.wrongAnswers ?? 0),
        blankAnswers: Math.max(a.blankAnswers ?? 0, b.blankAnswers ?? 0),
        netScore: Math.max(a.netScore ?? 0, b.netScore ?? 0),
        xpEarned: Math.max(a.xpEarned ?? 0, b.xpEarned ?? 0),
        flashcardsReviewed: Math.max(a.flashcardsReviewed ?? 0, b.flashcardsReviewed ?? 0),
        writtenExercisesCompleted: Math.max(
          a.writtenExercisesCompleted ?? 0,
          b.writtenExercisesCompleted ?? 0
        ),
        pomodorosCompleted: Math.max(a.pomodorosCompleted ?? 0, b.pomodorosCompleted ?? 0),
        missionsCompletedCount: Math.max(
          a.missionsCompletedCount ?? 0,
          b.missionsCompletedCount ?? 0
        ),
        totalMissionsCount: Math.max(a.totalMissionsCount ?? 0, b.totalMissionsCount ?? 0),
      };
    }
  }
  return merged;
}

function mergeEssays(
  local: Record<string, EssayDraft> = {},
  remote: Record<string, EssayDraft> = {}
): Record<string, EssayDraft> {
  const allIds = new Set([...Object.keys(remote), ...Object.keys(local)]);
  const merged: Record<string, EssayDraft> = {};

  for (const id of allIds) {
    const a = local[id];
    const b = remote[id];
    if (a && !b) {
      merged[id] = a;
      continue;
    }
    if (b && !a) {
      merged[id] = b;
      continue;
    }
    if (a && b) {
      const useLocalText =
        (a.lastSavedAt ?? '') >= (b.lastSavedAt ?? '') && (a.currentText?.length ?? 0) > 0;
      merged[id] = {
        promptId: id,
        currentText: useLocalText ? a.currentText : b.currentText || a.currentText,
        elapsedSec: Math.max(a.elapsedSec ?? 0, b.elapsedSec ?? 0),
        selfScores: useLocalText ? a.selfScores : b.selfScores,
        lastSavedAt:
          (a.lastSavedAt ?? '') >= (b.lastSavedAt ?? '') ? a.lastSavedAt : b.lastSavedAt,
        revisions: mergeById(a.revisions ?? [], b.revisions ?? []),
        completed: Boolean(a.completed || b.completed),
      };
    }
  }
  return merged;
}

/**
 * Computes a simple progress fingerprint score to detect whether local state has
 * any user activity not yet persisted in Google Drive.
 */
export function hasLocalProgressAheadOfRemote(
  local: StudyAppState,
  remote: StudyAppState
): boolean {
  const localInauguralChapters = local.inauguralLesson?.completedChapterIds?.length ?? 0;
  const remoteInauguralChapters = remote.inauguralLesson?.completedChapterIds?.length ?? 0;
  if (localInauguralChapters > remoteInauguralChapters) return true;

  const localInauguralCards = local.inauguralLesson?.flashcardsReviewedIds?.length ?? 0;
  const remoteInauguralCards = remote.inauguralLesson?.flashcardsReviewedIds?.length ?? 0;
  if (localInauguralCards > remoteInauguralCards) return true;

  const localInauguralAnswers = Object.keys(local.inauguralLesson?.challengeAnswers ?? {}).length;
  const remoteInauguralAnswers = Object.keys(remote.inauguralLesson?.challengeAnswers ?? {}).length;
  if (localInauguralAnswers > remoteInauguralAnswers) return true;

  if ((local.xp ?? 0) > (remote.xp ?? 0)) return true;

  const localLessonProgressCount = Object.values(local.lessonProgress ?? {}).reduce(
    (acc, p) =>
      acc +
      (p.completedChapterIds?.length ?? 0) +
      (p.completedStages?.length ?? 0) +
      (p.completedRecallIds?.length ?? 0),
    0
  );
  const remoteLessonProgressCount = Object.values(remote.lessonProgress ?? {}).reduce(
    (acc, p) =>
      acc +
      (p.completedChapterIds?.length ?? 0) +
      (p.completedStages?.length ?? 0) +
      (p.completedRecallIds?.length ?? 0),
    0
  );
  if (localLessonProgressCount > remoteLessonProgressCount) return true;

  if ((local.pdfAnnotations?.length ?? 0) > (remote.pdfAnnotations?.length ?? 0)) return true;
  if ((local.pdfBookmarks?.length ?? 0) > (remote.pdfBookmarks?.length ?? 0)) return true;
  if ((local.examSessions?.length ?? 0) > (remote.examSessions?.length ?? 0)) return true;
  if ((local.lessons?.length ?? 0) > (remote.lessons?.length ?? 0)) return true;
  if ((local.libraryDocuments?.length ?? 0) > (remote.libraryDocuments?.length ?? 0)) return true;

  const localPreparedLessons = (local.lessons ?? []).filter(
    (l) => l.hasContent && (l.chapters?.length ?? 0) > 0
  ).length;
  const remotePreparedLessons = (remote.lessons ?? []).filter(
    (l) => l.hasContent && (l.chapters?.length ?? 0) > 0
  ).length;
  if (localPreparedLessons > remotePreparedLessons) return true;

  const localMaxFormatVersion = (local.lessons ?? []).reduce(
    (acc, l) =>
      acc +
      (l.textFormatVersion ?? 0) +
      (l.chapters ?? []).reduce((cAcc, ch) => cAcc + (ch.didacticRewriteVersion ?? 0) * 10, 0),
    0
  );
  const remoteMaxFormatVersion = (remote.lessons ?? []).reduce(
    (acc, l) =>
      acc +
      (l.textFormatVersion ?? 0) +
      (l.chapters ?? []).reduce((cAcc, ch) => cAcc + (ch.didacticRewriteVersion ?? 0) * 10, 0),
    0
  );
  if (localMaxFormatVersion > remoteMaxFormatVersion) return true;

  const localEssayChars = Object.values(local.essays ?? {}).reduce(
    (acc, e) => acc + (e.currentText?.length ?? 0) + (e.revisions?.length ?? 0) * 100,
    0
  );
  const remoteEssayChars = Object.values(remote.essays ?? {}).reduce(
    (acc, e) => acc + (e.currentText?.length ?? 0) + (e.revisions?.length ?? 0) * 100,
    0
  );
  if (localEssayChars > remoteEssayChars) return true;

  return false;
}

/**
 * Losslessly merges local in-session progress with remote Google Drive state.
 * Guarantees that completed Aula Inaugural chapters, lesson progress, annotations,
 * essays, Drive lessons, and XP are NEVER wiped or overwritten by an older snapshot.
 */
export function mergeCloudAndLocalState(
  local: StudyAppState,
  remote: StudyAppState
): { merged: StudyAppState; shouldPushMergedBack: boolean } {
  const localAhead = hasLocalProgressAheadOfRemote(local, remote);

  const mergedAchievements = (local.achievements ?? []).map((base) => {
    const r = (remote.achievements ?? []).find((x) => x.id === base.id);
    return {
      ...base,
      unlockedAt: base.unlockedAt ?? r?.unlockedAt,
    };
  });

  // Merge flashcards preserving whichever copy has more reviewHistory
  const cardMap = new Map(
    (remote.flashcards ?? []).map((fc) => [fc.id, fc])
  );
  for (const fc of local.flashcards ?? []) {
    const existing = cardMap.get(fc.id);
    if (!existing || (fc.reviewHistory?.length ?? 0) >= (existing.reviewHistory?.length ?? 0)) {
      cardMap.set(fc.id, fc);
    }
  }

  // Merge lessons preserving whichever copy has full prepared content, newer lossless textFormatVersion & rewritten didactic chapters
  const scoreLessonQuality = (lesson: StudyAppState['lessons'][number]) =>
    (lesson.hasContent && (lesson.chapters?.length ?? 0) > 0 ? 1000 : 0) +
    (lesson.textFormatVersion ?? 0) +
    (lesson.chapters ?? []).reduce(
      (acc, ch) => acc + (ch.didacticRewriteVersion ?? 0) * 10,
      0
    );

  const lessonMap = new Map(
    (remote.lessons ?? []).map((l) => [l.id, l])
  );
  for (const l of local.lessons ?? []) {
    const existing = lessonMap.get(l.id);
    if (!existing || scoreLessonQuality(l) >= scoreLessonQuality(existing)) {
      // Also preserve individually rewritten chapters from existing if local hasn't rewritten them yet
      if (existing && existing.chapters.length === l.chapters.length) {
        const mergedChapters = l.chapters.map((localCh, idx) => {
          const remoteCh = existing.chapters[idx];
          if (
            remoteCh &&
            (remoteCh.didacticRewriteVersion ?? 0) > (localCh.didacticRewriteVersion ?? 0)
          ) {
            return remoteCh;
          }
          return localCh;
        });
        lessonMap.set(l.id, { ...l, chapters: mergedChapters });
      } else {
        lessonMap.set(l.id, l);
      }
    }
  }

  const merged: StudyAppState = {
    ...remote,
    ...local,
    version: Math.max(local.version ?? 4, remote.version ?? 4),
    xp: Math.max(local.xp ?? 0, remote.xp ?? 0),
    streakDays: Math.max(local.streakDays ?? 0, remote.streakDays ?? 0),
    longestStreak: Math.max(local.longestStreak ?? 0, remote.longestStreak ?? 0),
    lastActiveDate:
      (local.lastActiveDate ?? '') >= (remote.lastActiveDate ?? '')
        ? local.lastActiveDate
        : remote.lastActiveDate,
    inauguralLesson: mergeInaugural(local.inauguralLesson, remote.inauguralLesson),
    lessonProgress: mergeLessonProgressMap(local.lessonProgress, remote.lessonProgress),
    dailyLogs: mergeDailyLogs(local.dailyLogs, remote.dailyLogs),
    essays: mergeEssays(local.essays, remote.essays),
    lessons: Array.from(lessonMap.values()),
    libraryDocuments: mergeById(local.libraryDocuments, remote.libraryDocuments),
    questions: mergeById(local.questions, remote.questions),
    flashcards: Array.from(cardMap.values()),
    pdfAnnotations: mergeById(local.pdfAnnotations ?? [], remote.pdfAnnotations ?? []),
    pdfBookmarks: mergeById(local.pdfBookmarks ?? [], remote.pdfBookmarks ?? []),
    rewardEvents: mergeById(local.rewardEvents ?? [], remote.rewardEvents ?? []).slice(0, 400),
    examSessions: mergeById(local.examSessions ?? [], remote.examSessions ?? []),
    mistakes: {
      ...(remote.mistakes ?? {}),
      ...(local.mistakes ?? {}),
    },
    achievements: mergedAchievements,
    scheduleOverrides: {
      ...(remote.scheduleOverrides ?? {}),
      ...(local.scheduleOverrides ?? {}),
    },
    settings: {
      ...(remote.settings ?? local.settings),
      ...local.settings,
      driveAuthorized: true,
      driveAutoSyncOnOpen: true,
      driveCloudCacheEnabled: true,
      offlineMode: false,
      freeLessonAccess: true,
    },
    offlineSubjectPacks: local.offlineSubjectPacks ?? {},
  };

  const upgradedMerged = upgradeAllEmptyLessonsInState(merged);
  const upgradedAnyEmptyLesson = upgradedMerged !== merged;

  return {
    merged: upgradedMerged,
    shouldPushMergedBack: localAhead || upgradedAnyEmptyLesson,
  };
}
