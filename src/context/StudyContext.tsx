import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInitialStudyState,
  INITIAL_ACHIEVEMENTS,
  MOTIVATIONAL_MESSAGES_PT,
} from '../data/demoData';
import { upgradeAllEmptyLessonsInState } from '../data/preparedLessonsCatalog';
import type {
  AdaptiveDaySchedule,
  AnnotationColor,
  AuditStatus,
  CommitmentConfig,
  CommitmentExceptionType,
  CommitmentState,
  ContentProvenance,
  DailyActivityLog,
  DailyMission,
  DocumentCategory,
  DocumentProcessingJob,
  DriveSyncLogEntry,
  ExamAnswerRecord,
  ExamSession,
  ExtractedDocumentPayload,
  Flashcard,
  FlashcardRating,
  FlashcardType,
  InauguralLessonState,
  Lesson,
  LessonChapter,
  LessonNodeStatus,
  LessonProgress,
  LessonScheduleInfo,
  LessonStageId,
  LibraryDocument,
  MistakeCategory,
  NavSection,
  OfflineSubjectPack,
  PdfAnnotation,
  PdfBookmark,
  PdfHighlightRect,
  PdfViewerRequest,
  PedagogicalBlock,
  ProcessingPipelineStage,
  Question,
  RewardEvent,
  ScheduleFeasibilityReport,
  SourceReference,
  StudyAppState,
  SyllabusAuditItem,
  UserSettings,
} from '../types/study';
import {
  acknowledgeCommitmentViolationWithPin,
  createInitialCommitmentState,
  createInitialInauguralLessonState,
  DEFAULT_COMMITMENT_CONFIG,
  ensureDec18ProtectedAndUnlocked,
  evaluateMissedCommitmentDays,
  EXCEPTION_TYPE_LABELS,
  getProactiveReminderStatus,
  getSaoPauloHour,
  reverseCommitmentPenaltyEntry,
} from '../utils/commitment';
import {
  buildAdaptiveSchedule,
  buildLessonScheduleMap,
  computeScheduleFeasibility,
  computeSpacedRepetitionNextDate,
  diffDaysBetweenKeys,
  EXAM_DATE,
  getLevelInfo,
  getSaoPauloDateKey,
  MOCK_PHASE_END,
  MOCK_PHASE_START,
  PREP_DAY_DATE,
  REST_DAY_DATE,
  STUDY_START_DATE,
} from '../utils/dateTime';
import {
  AUTHORIZED_DRIVE_FOLDER_ID,
  AUTHORIZED_USER_EMAIL,
  clearCachedDriveToken,
  connectGoogleDrive,
  disconnectGoogleDrive,
  getDriveAccessToken,
  initDriveAuth,
  trySilentDriveTokenRefresh,
  type DriveAuthUser,
} from '../utils/googleDriveAuth';
import {
  createEmptyFirestoreSyncHashes,
  loadFullStateFromFirestore,
  saveStudyStateToFirestore,
  subscribeToFirestoreUpdates,
  type FirestoreSyncHashes,
} from '../utils/firestoreCloudSync';
import { launchSubtleConfetti, playFeedbackSound } from '../utils/sound';
import {
  clearDriveCloudCacheIds,
  deleteExtractedFromDriveCloud,
  fetchDriveCloudCacheStatus,
  loadExtractedFromDriveCloud,
  loadStateFromDriveCloud,
  saveExtractedToDriveCloud,
  saveStateToDriveCloud,
  type DriveCloudCacheStatus,
} from '../utils/driveCloudCache';
import { mergeCloudAndLocalState } from '../utils/cloudStateMerge';
import {
  DriveApiError,
  extractPdfInBrowser,
  fetchDrivePdfArrayBufferDirect,
  scanAuthorizedDriveFolderDirect,
} from '../utils/driveDirectClient';
import { buildLessonFromExtractedPdfLocally } from '../utils/localLessonBuilder';
import {
  clearLocalPcCaches,
  deleteExtractedDocument,
  deletePdfBlob,
  getExtractedDocument,
  getLocalPcCacheStats,
  getPdfArrayBuffer,
  loadStateFromLocalStorage,
  saveExtractedDocument,
  savePdfArrayBuffer,
  savePdfBlob,
  saveStateToLocalStorage,
  type LocalPcCacheStats,
} from '../utils/storage';

export interface ToastNotice {
  id: string;
  title: string;
  description?: string;
  tone: 'lavender' | 'mint' | 'gold' | 'pink';
}

interface StudyContextValue {
  state: StudyAppState;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  openLesson: (lessonId: string, stage?: LessonStageId) => void;
  isLessonReaderOpen: boolean;
  closeLessonReader: () => void;
  activeLessonStage: LessonStageId;
  setActiveLessonStage: (stage: LessonStageId) => void;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;

  // Derived metrics (official statistics exclude demonstration activity)
  todayKey: string;
  isPrepDay: boolean;
  isRestDay: boolean;
  isExamDay: boolean;
  todayLog: DailyActivityLog;
  todayMissions: DailyMission[];
  optionalPrepChecklist: DailyMission[];
  levelInfo: ReturnType<typeof getLevelInfo>;
  dueFlashcards: Flashcard[];
  officialDueFlashcards: Flashcard[];
  activeMistakesList: Array<StudyAppState['mistakes'][string]>;
  recoveredMistakesList: Array<StudyAppState['mistakes'][string]>;
  officialActiveMistakesList: Array<StudyAppState['mistakes'][string]>;
  officialRecoveredMistakesList: Array<StudyAppState['mistakes'][string]>;
  officialExamSessions: ExamSession[];
  demoExamSessionsCount: number;
  demoActivityExcludedCount: number;
  totalStudyMinutes: number;
  overallNetScore: number;
  syllabusCoveragePct: number;
  subjectCoverageMap: Record<string, number>;
  subjectMasteryMap: Record<string, number>;
  adaptiveSchedule: AdaptiveDaySchedule[];
  scheduleFeasibility: ScheduleFeasibilityReport;
  lessonScheduleMap: Record<string, LessonScheduleInfo>;
  getLessonStatus: (lesson: Lesson) => LessonNodeStatus;
  getLessonUnlockChecklist: (lesson: Lesson) => {
    ready: boolean;
    items: Array<{ label: string; done: boolean }>;
  };

  // Actions
  updateSettings: (partial: Partial<UserSettings>) => void;
  moveSubjectPriority: (subjectId: string, direction: 'up' | 'down') => void;
  setDayBudgetOverride: (dateKey: string, minutes: number) => void;

  // Lesson & Stage actions
  markStageComplete: (lessonId: string, stage: LessonStageId) => void;
  completeChapter: (lessonId: string, chapterId: string) => void;
  completeRecallPrompt: (lessonId: string, promptId: string) => void;
  recordLessonPracticeResult: (
    lessonId: string,
    answers: ExamAnswerRecord[],
    isSimuladoStage?: boolean
  ) => { accuracy: number; passed: boolean; missedIds: string[] };

  // Exam & Mistake actions
  submitExamSession: (params: {
    mode: ExamSession['mode'];
    answers: ExamAnswerRecord[];
    subjectFilter?: string;
    lessonId?: string;
    isPartialDemo: boolean;
  }) => ExamSession;
  updateMistakeMetadata: (
    questionId: string,
    updates: { category?: MistakeCategory; notes?: string }
  ) => void;

  // Flashcards actions
  reviewFlashcard: (cardId: string, rating: FlashcardRating) => void;
  addFlashcard: (card: {
    subjectId: string;
    lessonId?: string;
    type: FlashcardType;
    front: string;
    back: string;
    hint?: string;
    tags: string[];
  }) => void;

  // Discursiva actions
  saveEssayDraft: (
    promptId: string,
    text: string,
    elapsedSec: number,
    selfScores: Record<string, number>
  ) => void;
  submitEssayRevision: (
    promptId: string,
    text: string,
    elapsedSec: number,
    selfScores: Record<string, number>,
    aiFeedback?: { text: string; disclaimer: string }
  ) => void;

  // Library actions
  uploadLocalPdf: (params: {
    file: File;
    subjectId: string;
    title: string;
    pageReference: string;
    notes: string;
    documentCategory?: DocumentCategory;
  }) => Promise<string>;
  updateLibraryDocument: (id: string, updates: Partial<LibraryDocument>) => void;
  removeLibraryDocument: (id: string) => Promise<void>;

  // Phase 2: Google Drive OAuth, Incremental Sync & 10-Stage Processing Queue
  driveAuthChecking: boolean;
  isSessionAuthorized: boolean;
  driveUser: DriveAuthUser | null;
  driveRememberedEmail: string | null;
  driveConnected: boolean;
  driveAuthLoading: boolean;
  driveSyncing: boolean;
  driveAuthError: string | null;
  connectDriveAccount: () => Promise<void>;
  disconnectDriveAccount: () => Promise<void>;
  syncGoogleDriveFolder: (overrideToken?: string, overrideEmail?: string) => Promise<void>;
  extractDocumentContent: (documentId: string) => Promise<ExtractedDocumentPayload | null>;
  generateLessonFromDocument: (params: {
    documentId: string;
    selectionMode: 'completo' | 'capitulos' | 'paginas';
    selectedChapterIds: string[];
    pageStart: number;
    pageEnd: number;
    preferLocal?: boolean;
    extractedOverride?: ExtractedDocumentPayload;
    silentToast?: boolean;
  }) => Promise<{ lessonId: string; cached: boolean } | null>;
  rebuildLessonTextFromPdf: (
    lessonId: string,
    options?: { forceReextractPdf?: boolean; silent?: boolean }
  ) => Promise<boolean>;
  rewriteChapterWithGemini: (
    lessonId: string,
    chapterId: string,
    options?: { force?: boolean; silent?: boolean }
  ) => Promise<boolean>;
  rewriteLessonWithGemini: (
    lessonId: string,
    options?: { forceAll?: boolean; silent?: boolean }
  ) => Promise<number>;
  rewritingLessonProgress: {
    lessonId: string;
    completed: number;
    total: number;
    activeChapterId: string | null;
    currentChapterTitle?: string;
  } | null;
  batchExtractState: {
    running: boolean;
    currentIndex: number;
    total: number;
    currentFileName: string;
    completedCount: number;
    failedCount: number;
  };
  extractAndPrepareAllDriveDocuments: () => Promise<void>;
  cancelBatchExtractAll: () => void;
  pauseProcessingJob: (jobId: string) => void;
  removeProcessingJob: (jobId: string) => void;
  clearLessonReauditFlag: (lessonId: string) => void;

  // Audit actions
  updateAuditItem: (id: string, updates: Partial<SyllabusAuditItem>) => void;
  addAuditItem: (item: Omit<SyllabusAuditItem, 'id'>) => void;

  // Pomodoro actions
  togglePomodoro: () => void;
  resetPomodoro: () => void;
  switchPomodoroPhase: (phase: 'foco' | 'pausa') => void;
  emergencyPausePomodoro: (reason?: string) => void;
  setPomodoroFullscreen: (open: boolean) => void;
  setDistractionFree: (enabled: boolean) => void;
  setPomodoroDurations: (focusMinutes: number, breakMinutes: number) => void;

  // AI usage tracking
  recordAiUsage: (estimatedTokens?: number) => void;

  // Phase 3: Integrated PDF Source Viewer & Fluctuate Bridge
  pdfViewerRequest: PdfViewerRequest | null;
  openSourceReference: (
    ref: SourceReference,
    context?: {
      subjectId?: string;
      lessonId?: string;
      chapterId?: string;
      chapterLabel?: string;
      returnAnchorId?: string;
    }
  ) => void;
  openPdfDocument: (req: PdfViewerRequest) => void;
  closePdfViewer: () => void;
  returnHighlightAnchorId: string | null;
  jumpBackToLessonExplanation: (anchorId?: string) => void;
  fluctuatePromptRequest: { text: string; contextLabel?: string; timestamp: number } | null;
  askFluctuateFromSelection: (text: string, contextLabel?: string) => void;
  clearFluctuatePromptRequest: () => void;

  // Phase 3: Persistent PDF Annotations & Bookmarks
  pdfAnnotations: PdfAnnotation[];
  pdfBookmarks: PdfBookmark[];
  addPdfAnnotation: (input: {
    documentId: string;
    driveFileId?: string;
    fileName: string;
    subjectId?: string;
    lessonId?: string;
    chapterId?: string;
    chapterLabel?: string;
    pageNumber: number;
    printedPageNumber?: string;
    quoteText: string;
    noteText?: string;
    color: AnnotationColor;
    style: 'highlight' | 'underline';
    rects: PdfHighlightRect[];
    tags?: string[];
  }) => PdfAnnotation;
  updatePdfAnnotation: (
    id: string,
    updates: Partial<Pick<PdfAnnotation, 'noteText' | 'color' | 'style' | 'tags' | 'chapterId' | 'chapterLabel' | 'subjectId' | 'lessonId'>>
  ) => void;
  deletePdfAnnotation: (id: string) => void;
  togglePdfBookmark: (input: {
    documentId: string;
    driveFileId?: string;
    fileName: string;
    subjectId?: string;
    lessonId?: string;
    pageNumber: number;
    label?: string;
  }) => boolean;
  updatePdfBookmark: (id: string, label: string) => void;

  // Phase 3: Inaugural Lesson (Aula 00) — never counts as mandatory day or inflates official readiness
  inauguralLesson: InauguralLessonState;
  saveInauguralVisit: (chapterId: string) => void;
  saveInauguralChallengeDraft: (answers: Record<string, string>) => void;
  markInauguralChapterDone: (chapterId: string) => void;
  recordInauguralFlashcardReview: (cardId: string) => void;
  submitInauguralChallenge: (answers: Record<string, string>, score: number, total: number) => void;

  // Phase 3: Commitment Mode ("Modo compromisso")
  commitment: CommitmentState;
  proactiveReminderStatus: ReturnType<typeof getProactiveReminderStatus>;
  commitmentPinModalOpen: boolean;
  openCommitmentPinModal: () => void;
  dismissCommitmentPinModal: () => void;
  updateCommitmentConfig: (partial: Partial<CommitmentConfig>) => void;
  acknowledgeCommitmentPin: (pin: string) => { ok: boolean; error?: string };
  registerCommitmentException: (params: {
    dateKey: string;
    type: CommitmentExceptionType;
    reason: string;
    rescheduledToDateKey?: string;
  }) => void;
  reverseCommitmentPenalty: (penaltyId: string, reversalReason: string) => void;
  completeRecoveryTask: (missionId: string) => void;

  // Phase 4: Always-on Drive Cloud Cache, Offline Mode & Per-Subject Offline Downloads
  offlineMode: boolean;
  browserOnline: boolean;
  toggleOfflineMode: () => Promise<void>;
  cloudSyncStatus: 'offline' | 'disconnected' | 'syncing' | 'synced' | 'error';
  lastCloudSyncAt: string | null;
  driveCloudCacheStats: DriveCloudCacheStatus | null;
  localPcCacheStats: LocalPcCacheStats;
  refreshCacheStats: () => Promise<void>;
  syncNowToDriveCloud: () => Promise<void>;
  clearUnusedPcCaches: () => Promise<void>;
  loadExtractedDocumentSmart: (documentId: string) => Promise<ExtractedDocumentPayload | null>;
  offlineSubjectPacks: Record<string, OfflineSubjectPack>;
  downloadingSubjectId: string | null;
  downloadProgressLabel: string | null;
  downloadSubjectOffline: (subjectId: string) => Promise<void>;
  removeSubjectOffline: (subjectId: string) => Promise<void>;

  // Backup & Reset
  importFullState: (newState: StudyAppState) => void;
  resetDemoState: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

const XP_VALUES = {
  capitulo: 20,
  exercicio: 10,
  flashcard: 5,
  pomodoro: 25,
  simulado_diario: 50,
  discursiva: 50,
  aula_completa: 100,
  missoes_diarias: 150,
} as const;

const REQUIRED_UNLOCK_STAGES: LessonStageId[] = [
  'panorama',
  'teoria',
  'recuperacao',
  'exercicios',
  'flashcards',
  'turbo',
  'simulado',
];

function ensureDailyLog(
  logs: Record<string, DailyActivityLog>,
  dateKey: string
): DailyActivityLog {
  return (
    logs[dateKey] ?? {
      dateKey,
      studyMinutes: 0,
      demoStudyMinutes: 0,
      completedLessons: [],
      correctAnswers: 0,
      wrongAnswers: 0,
      blankAnswers: 0,
      netScore: 0,
      xpEarned: 0,
      flashcardsReviewed: 0,
      writtenExercisesCompleted: 0,
      pomodorosCompleted: 0,
      missionsCompletedCount: 0,
      totalMissionsCount: dateKey < STUDY_START_DATE || dateKey >= REST_DAY_DATE ? 0 : 5,
    }
  );
}

function hydrateInitialState(): StudyAppState {
  const saved = loadStateFromLocalStorage();
  if (!saved) return createInitialStudyState();

  // Recover elapsed Pomodoro time if it was running before reload
  const pomo = { ...saved.pomodoro };
  if (pomo.isRunning && pomo.lastTickTimestamp) {
    const elapsedSec = Math.floor((Date.now() - pomo.lastTickTimestamp) / 1000);
    if (elapsedSec > 0) {
      pomo.remainingSec = Math.max(0, pomo.remainingSec - elapsedSec);
      pomo.lastTickTimestamp = Date.now();
    }
  }

  // Migrate v1 -> v2 (Dec 18 official start) while preserving ALL imported materials, settings & user progress
  const needsScheduleMigration = (saved.version ?? 1) < 2;
  const demoQuestionIds = new Set(
    (saved.questions ?? [])
      .filter((q) => q.origin === 'demonstracao')
      .map((q) => q.id)
  );

  // Recalculate spaced repetition dates so nothing is anchored to Dec 17 prep day or Jan 16 rest day
  const migratedFlashcards = (saved.flashcards ?? []).map((fc) => {
    let nextDate = fc.nextReviewDate;
    if (nextDate === PREP_DAY_DATE && fc.reviewHistory.length === 0) {
      nextDate = STUDY_START_DATE;
    }
    if (nextDate >= REST_DAY_DATE) {
      nextDate = MOCK_PHASE_END;
    }
    return nextDate === fc.nextReviewDate ? fc : { ...fc, nextReviewDate: nextDate };
  });

  // Tag demo mistakes explicitly so they stay separated from official metrics
  const migratedMistakes: StudyAppState['mistakes'] = {};
  for (const [qId, entry] of Object.entries(saved.mistakes ?? {})) {
    const isDemoMistake = entry.isDemo ?? demoQuestionIds.has(qId);
    migratedMistakes[qId] = { ...entry, isDemo: isDemoMistake };
  }

  // Merge any newly introduced schedule achievements without losing unlocked timestamps
  const existingAchById = new Map((saved.achievements ?? []).map((a) => [a.id, a]));
  const migratedAchievements = INITIAL_ACHIEVEMENTS.map((base) => {
    const prev = existingAchById.get(base.id);
    return prev ? { ...base, unlockedAt: prev.unlockedAt } : { ...base };
  });

  // Clean up stale Dec 17 override if migrating from the old 1h intro day
  const nextOverrides = { ...(saved.scheduleOverrides ?? {}) };
  if (needsScheduleMigration && PREP_DAY_DATE in nextOverrides) {
    delete nextOverrides[PREP_DAY_DATE];
  }

  // Official streak starts on Dec 18, 2026 — do not count Dec 17 as Day 1 or penalize for it
  const hasOfficialActivitySinceStart = Object.values(saved.dailyLogs ?? {}).some(
    (log) =>
      log.dateKey >= STUDY_START_DATE &&
      (log.studyMinutes > 0 || log.xpEarned > 0 || log.completedLessons.length > 0)
  );
  const migratedStreakDays =
    needsScheduleMigration && !hasOfficialActivitySinceStart && saved.lastActiveDate <= PREP_DAY_DATE
      ? 0
      : saved.streakDays;
  const migratedLongestStreak =
    needsScheduleMigration && !hasOfficialActivitySinceStart && saved.lastActiveDate <= PREP_DAY_DATE
      ? 0
      : saved.longestStreak;
  const migratedLastActiveDate =
    needsScheduleMigration && !hasOfficialActivitySinceStart && saved.lastActiveDate <= PREP_DAY_DATE
      ? ''
      : saved.lastActiveDate;

  return upgradeAllEmptyLessonsInState(
    ensureDec18ProtectedAndUnlocked({
      ...saved,
      version: 4,
      settings: {
        ...saved.settings,
        introDayMinutes: 0,
        intensiveDayMinutes: saved.settings.intensiveDayMinutes || 480,
        driveFolderId: saved.settings.driveFolderId ?? AUTHORIZED_DRIVE_FOLDER_ID,
        // Always keep Drive sync & Drive cloud cache enabled by default
        driveAutoSyncOnOpen: true,
        driveCloudCacheEnabled: saved.settings.driveCloudCacheEnabled ?? true,
        offlineMode: saved.settings.offlineMode ?? false,
        freeLessonAccess: saved.settings.freeLessonAccess ?? true,
        aiEnabled: (saved.version ?? 0) < 4 ? true : (saved.settings.aiEnabled ?? true),
        aiTokensEstimatedToday: saved.settings.aiTokensEstimatedToday ?? 0,
      },
      flashcards: migratedFlashcards,
      mistakes: migratedMistakes,
      achievements: migratedAchievements,
      scheduleOverrides: nextOverrides,
      streakDays: migratedStreakDays,
      longestStreak: migratedLongestStreak,
      lastActiveDate: migratedLastActiveDate,
      driveSyncHistory: saved.driveSyncHistory ?? [],
      processingQueue: saved.processingQueue ?? [],
      pdfAnnotations: saved.pdfAnnotations ?? [],
      pdfBookmarks: saved.pdfBookmarks ?? [],
      commitment: saved.commitment
        ? {
            ...createInitialCommitmentState(),
            ...saved.commitment,
            config: {
              ...DEFAULT_COMMITMENT_CONFIG,
              ...(saved.commitment.config ?? {}),
            },
          }
        : createInitialCommitmentState(),
      inauguralLesson: saved.inauguralLesson
        ? {
            ...createInitialInauguralLessonState(),
            ...saved.inauguralLesson,
          }
        : createInitialInauguralLessonState(),
      offlineSubjectPacks: saved.offlineSubjectPacks ?? {},
      pomodoro: pomo,
    })
  );
}

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StudyAppState>(hydrateInitialState);
  const [activeSection, setActiveSectionRaw] = useState<NavSection>('jornada');
  const [isLessonReaderOpen, setIsLessonReaderOpen] = useState<boolean>(false);
  const [activeLessonStage, setActiveLessonStage] = useState<LessonStageId>('panorama');
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const toastCounter = useRef(0);

  // Phase 2: Google Drive Auth state (in-memory token only, restricted to authorized personal account)
  const [driveAuthChecking, setDriveAuthChecking] = useState<boolean>(true);
  const [isSessionAuthorized, setIsSessionAuthorized] = useState<boolean>(false);
  const [driveUser, setDriveUser] = useState<DriveAuthUser | null>(null);
  const [driveRememberedEmail, setDriveRememberedEmail] = useState<string | null>(null);
  const [driveConnected, setDriveConnected] = useState<boolean>(false);
  const [driveAuthLoading, setDriveAuthLoading] = useState<boolean>(false);
  const [driveSyncing, setDriveSyncing] = useState<boolean>(false);
  const [driveAuthError, setDriveAuthError] = useState<string | null>(null);
  const silentAutoSyncedRef = useRef<boolean>(false);
  const batchCancelRef = useRef<boolean>(false);
  const [batchExtractState, setBatchExtractState] = useState({
    running: false,
    currentIndex: 0,
    total: 0,
    currentFileName: '',
    completedCount: 0,
    failedCount: 0,
  });

  // Phase 3: PDF Viewer, Fluctuate Bridge, and Commitment PIN Barrier state
  const [pdfViewerRequest, setPdfViewerRequest] = useState<PdfViewerRequest | null>(null);
  const [returnHighlightAnchorId, setReturnHighlightAnchorId] = useState<string | null>(null);
  const [fluctuatePromptRequest, setFluctuatePromptRequest] = useState<{
    text: string;
    contextLabel?: string;
    timestamp: number;
  } | null>(null);
  const [commitmentPinModalOpen, setCommitmentPinModalOpen] = useState<boolean>(false);
  const pendingLessonAfterPin = useRef<{ lessonId: string; stage: LessonStageId } | null>(null);

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (user, _token) => {
        setDriveUser(user);
        setDriveRememberedEmail(user.email);
        setIsSessionAuthorized(true);
        setDriveConnected(true);
        setDriveAuthError(null);
        setDriveAuthChecking(false);
      },
      (rememberedEmail, unauthorizedEmail) => {
        setDriveUser(null);
        setDriveRememberedEmail(rememberedEmail ?? null);
        setIsSessionAuthorized(false);
        setDriveConnected(false);
        silentAutoSyncedRef.current = false;
        if (unauthorizedEmail) {
          setDriveAuthError(
            `Acesso restrito exclusivamente à conta autorizada (${AUTHORIZED_USER_EMAIL}). A conta ${unauthorizedEmail} foi desconectada.`
          );
        }
        setDriveAuthChecking(false);
      },
      (user) => {
        // Firebase Auth already confirmed the authorized personal account — let user straight in without login wall
        setDriveUser(user);
        setDriveRememberedEmail(user.email);
        setIsSessionAuthorized(true);
        setDriveAuthError(null);
        setDriveAuthChecking(false);
      }
    );
    return unsubscribe;
  }, []);

  const setActiveSection = useCallback((section: NavSection) => {
    setActiveSectionRaw(section);
    setIsLessonReaderOpen(false);
  }, []);

  const todayKey = getSaoPauloDateKey();

  const pushToast = useCallback((toast: Omit<ToastNotice, 'id'>) => {
    const id = `toast-${Date.now()}-${++toastCounter.current}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Evaluate unexcused missed mandatory study days once per day (starting after Dec 18, 2026)
  useEffect(() => {
    setState((prev) => {
      const { nextState, newPenalties } = evaluateMissedCommitmentDays(prev, todayKey);
      if (newPenalties.length > 0) {
        const totalDeducted = newPenalties.reduce((acc, p) => acc + p.deductedXp, 0);
        window.setTimeout(() => {
          pushToast({
            title: `Modo compromisso: ${newPenalties.length} dia(s) sem atividade registrada`,
            description:
              totalDeducted > 0
                ? `Dedução de ${totalDeducted} XP aplicada conforme a regra de 20%. Seu histórico de aulas e anotações está preservado.`
                : 'Registro atualizado no livro de compromisso. Uma Missão de Recuperação foi preparada para ajudar você a retomar.',
            tone: 'gold',
          });
        }, 250);
      }
      return nextState;
    });
  }, [todayKey, pushToast]);

  // Sync DOM attributes for dark mode, font scale, and reduced motion
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-font-scale', state.settings.fontScale);
    root.setAttribute('data-reduced-motion', String(state.settings.reducedMotion));
  }, [state.settings.theme, state.settings.fontScale, state.settings.reducedMotion]);

  // Phase 4: Cloud cache sync, offline mode, and per-subject offline download state
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'offline' | 'disconnected' | 'syncing' | 'synced' | 'error'
  >('disconnected');
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<string | null>(null);
  const [driveCloudCacheStats, setDriveCloudCacheStats] =
    useState<DriveCloudCacheStatus | null>(null);
  const [localPcCacheStats, setLocalPcCacheStats] = useState<LocalPcCacheStats>({
    pdfCount: 0,
    extractedCount: 0,
    totalBytes: 0,
  });
  const [downloadingSubjectId, setDownloadingSubjectId] = useState<string | null>(null);
  const [downloadProgressLabel, setDownloadProgressLabel] = useState<string | null>(null);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const skipNextCloudPushRef = useRef<boolean>(false);
  const latestStateRef = useRef<StudyAppState>(state);
  latestStateRef.current = state;
  const hasPendingCloudDirtyRef = useRef<boolean>(false);
  const folderScannedThisSessionRef = useRef<boolean>(false);
  const isFirstCloudRenderRef = useRef<boolean>(true);
  // Anti-wipe gate: NEVER push local state to cloud until initial remote pull+merge completes!
  const cloudHydratedRef = useRef<boolean>(false);
  const firestoreHydratedUidRef = useRef<string | null>(null);
  const firestoreHashesRef = useRef<FirestoreSyncHashes>(createEmptyFirestoreSyncHashes());
  const firestoreSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [firestoreLiveReady, setFirestoreLiveReady] = useState<boolean>(false);
  const [rewritingLessonProgress, setRewritingLessonProgress] = useState<{
    lessonId: string;
    completed: number;
    total: number;
    activeChapterId: string | null;
    currentChapterTitle?: string;
  } | null>(null);
  const activeRewriteLessonsRef = useRef<Set<string>>(new Set());

  const offlineMode = Boolean(state.settings.offlineMode);
  const offlineSubjectPacks = state.offlineSubjectPacks ?? {};

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const refreshCacheStats = useCallback(async () => {
    const pcStats = await getLocalPcCacheStats();
    setLocalPcCacheStats(pcStats);
    const token = getDriveAccessToken();
    if (token && !latestStateRef.current.settings.offlineMode) {
      try {
        const cloud = await fetchDriveCloudCacheStatus(token);
        setDriveCloudCacheStats(cloud);
      } catch {
        // silent refresh
      }
    }
  }, []);

  useEffect(() => {
    void getLocalPcCacheStats().then(setLocalPcCacheStats);
  }, []);

  // Persist tiny recovery checkpoint locally; never bloat PC storage when online
  useEffect(() => {
    const hasOfflinePacks = Object.keys(state.offlineSubjectPacks ?? {}).length > 0;
    saveStateToLocalStorage(state, {
      mirrorIndexedDb: Boolean(state.settings.offlineMode) || hasOfflinePacks,
    });
  }, [state]);

  // Helper: serialize incremental writes to Firebase Firestore (writes ONLY changed sections/lessons!)
  const pushStateToFirestoreCloud = useCallback(
    async (
      snapshot: StudyAppState,
      overrideUser?: { uid: string; email?: string | null }
    ): Promise<string | null> => {
      const uid = overrideUser?.uid ?? driveUser?.uid;
      const email = overrideUser?.email ?? driveUser?.email ?? AUTHORIZED_USER_EMAIL;
      if (!uid) return null;

      let resultSavedAt: string | null = null;
      const runSave = async () => {
        const res = await saveStudyStateToFirestore(
          uid,
          email,
          snapshot,
          firestoreHashesRef.current
        );
        firestoreHashesRef.current = res.hashes;
        if (res.hashes.profileExists) {
          setFirestoreLiveReady(true);
        }
        resultSavedAt = res.savedAt;
      };

      const queued = firestoreSaveQueueRef.current.then(runSave, runSave);
      firestoreSaveQueueRef.current = queued.catch(() => undefined);
      await queued;
      return resultSavedAt;
    },
    [driveUser?.uid, driveUser?.email]
  );

  // Instant unified cross-device restore via Firebase Firestore:
  // Runs immediately on ANY device (MacBook, iMac, iPhone 17 Pro Max, iPad) the moment Firebase Auth
  // confirms Carlos — restoring 100% of prepared lessons, Prof. Caio Mendes didactic texts, Biblioteca
  // catalog, Aula Inaugural, highlights, flashcards, XP & calendar WITHOUT re-syncing Drive PDFs!
  useEffect(() => {
    const uid = driveUser?.uid;
    if (!isSessionAuthorized || !uid || offlineMode || firestoreHydratedUidRef.current === uid) {
      return;
    }
    firestoreHydratedUidRef.current = uid;
    let cancelled = false;

    void (async () => {
      setCloudSyncStatus('syncing');
      try {
        const remote = await loadFullStateFromFirestore(uid);
        if (cancelled) return;

        firestoreHashesRef.current = remote.hashes;
        if (remote.hashes.profileExists) {
          setFirestoreLiveReady(true);
        }

        if (remote.found && remote.state) {
          const localSnapshot = latestStateRef.current;
          const { merged: rawMerged, shouldPushMergedBack: localAhead } =
            mergeCloudAndLocalState(localSnapshot, remote.state);
          const merged = ensureDec18ProtectedAndUnlocked(rawMerged);
          const finalMerged: StudyAppState = {
            ...merged,
            settings: {
              ...merged.settings,
              driveAuthorized: true,
              driveAutoSyncOnOpen: true,
              driveCloudCacheEnabled: true,
              offlineMode: false,
              freeLessonAccess: true,
              driveConnectedEmail: driveUser.email ?? merged.settings.driveConnectedEmail,
            },
            offlineSubjectPacks: localSnapshot.offlineSubjectPacks ?? {},
          };

          if (!localAhead) {
            skipNextCloudPushRef.current = true;
          }
          cloudHydratedRef.current = true;
          setState(finalMerged);

          if (localAhead) {
            const savedAt = await pushStateToFirestoreCloud(finalMerged, {
              uid,
              email: driveUser.email,
            });
            if (savedAt && !cancelled) setLastCloudSyncAt(savedAt);
          } else if (!cancelled) {
            setLastCloudSyncAt(remote.savedAt ?? new Date().toISOString());
          }
        } else {
          // Brand-new Firestore database: seed immediately if this device already has real lessons/progress
          cloudHydratedRef.current = true;
          const snap = latestStateRef.current;
          const hasMeaningfulData =
            snap.xp > 0 ||
            snap.lessons.some((l) => l.origin !== 'demonstracao') ||
            snap.libraryDocuments.length > 0 ||
            (snap.inauguralLesson?.completedChapterIds?.length ?? 0) > 0 ||
            (snap.pdfAnnotations?.length ?? 0) > 0;
          if (hasMeaningfulData) {
            const savedAt = await pushStateToFirestoreCloud(snap, {
              uid,
              email: driveUser.email,
            });
            if (savedAt && !cancelled) setLastCloudSyncAt(savedAt);
          }
        }

        if (!cancelled) setCloudSyncStatus('synced');
      } catch (err) {
        console.error('Erro ao hidratar estado unificado do Firestore:', err);
        if (!cancelled) setCloudSyncStatus('error');
      } finally {
        cloudHydratedRef.current = true;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isSessionAuthorized,
    driveUser?.uid,
    driveUser?.email,
    offlineMode,
    pushStateToFirestoreCloud,
  ]);

  // Live real-time cross-device sync via Firestore onSnapshot (MacBook <-> iMac <-> iPhone <-> iPad)
  useEffect(() => {
    const uid = driveUser?.uid;
    if (!isSessionAuthorized || !firestoreLiveReady || !uid || offlineMode) {
      return;
    }

    const unsubscribe = subscribeToFirestoreUpdates(
      uid,
      () => firestoreHashesRef.current,
      (remoteState, updatedHashes, savedAt) => {
        firestoreHashesRef.current = updatedHashes;
        const localSnapshot = latestStateRef.current;
        const { merged: rawMerged } = mergeCloudAndLocalState(localSnapshot, remoteState);
        const merged = ensureDec18ProtectedAndUnlocked(rawMerged);
        const finalMerged: StudyAppState = {
          ...merged,
          settings: {
            ...merged.settings,
            driveAuthorized: true,
            driveAutoSyncOnOpen: true,
            driveCloudCacheEnabled: true,
            offlineMode: false,
            freeLessonAccess: true,
            driveConnectedEmail: driveUser.email ?? merged.settings.driveConnectedEmail,
          },
          offlineSubjectPacks: localSnapshot.offlineSubjectPacks ?? {},
        };
        skipNextCloudPushRef.current = true;
        setState(finalMerged);
        setLastCloudSyncAt(savedAt);
        setCloudSyncStatus('synced');
      }
    );

    return unsubscribe;
  }, [isSessionAuthorized, firestoreLiveReady, driveUser?.uid, driveUser?.email, offlineMode]);

  // Automatic silent incremental cloud save (1.2s debounce) to Firebase Firestore (+ silent Drive mirror when token active) —
  // strictly gated by cloudHydratedRef so a fresh device NEVER overwrites cloud data with an empty state!
  useEffect(() => {
    if (offlineMode) {
      setCloudSyncStatus('offline');
      return;
    }
    if (isFirstCloudRenderRef.current) {
      isFirstCloudRenderRef.current = false;
      return;
    }
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    if (!isSessionAuthorized && !driveConnected) {
      setCloudSyncStatus('disconnected');
      return;
    }
    if (!cloudHydratedRef.current) {
      // Wait until initial pull & merge from Firestore completes before pushing any edits
      return;
    }

    hasPendingCloudDirtyRef.current = true;

    if (cloudSyncTimerRef.current) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }

    cloudSyncTimerRef.current = window.setTimeout(async () => {
      if (latestStateRef.current.settings.offlineMode || !cloudHydratedRef.current) return;
      const snapshot = latestStateRef.current;
      setCloudSyncStatus('syncing');

      let savedAt: string | null = null;

      // 1. Primary unified cloud database: incremental Firebase Firestore write (only changed docs!)
      try {
        const fsSavedAt = await pushStateToFirestoreCloud(snapshot);
        if (fsSavedAt) {
          savedAt = fsSavedAt;
        }
      } catch (err) {
        console.error('Falha ao salvar alterações no Firestore:', err);
      }

      // 2. Optional silent secondary backup to Google Drive if a token is already in memory
      const activeToken = getDriveAccessToken();
      if (activeToken) {
        try {
          const saved = await saveStateToDriveCloud(activeToken, snapshot);
          if (!savedAt) savedAt = saved.modifiedTime;
        } catch (err) {
          console.warn('Falha na cópia silenciosa no Google Drive:', err);
        }
      }

      if (savedAt) {
        hasPendingCloudDirtyRef.current = false;
        setLastCloudSyncAt(savedAt);
        setCloudSyncStatus('synced');
      } else {
        setCloudSyncStatus('error');
      }
    }, 1200);

    return () => {
      if (cloudSyncTimerRef.current) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, [state, isSessionAuthorized, driveConnected, offlineMode, pushStateToFirestoreCloud]);

  // Flush any unsaved changes immediately to Firestore when switching tabs or closing the page
  useEffect(() => {
    const flushCloudImmediately = () => {
      if (!hasPendingCloudDirtyRef.current || !cloudHydratedRef.current) return;
      if (latestStateRef.current.settings.offlineMode) return;
      hasPendingCloudDirtyRef.current = false;
      if (cloudSyncTimerRef.current) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
      void pushStateToFirestoreCloud(latestStateRef.current).catch(() => {
        hasPendingCloudDirtyRef.current = true;
      });
      const activeToken = getDriveAccessToken();
      if (activeToken) {
        void saveStateToDriveCloud(activeToken, latestStateRef.current, {
          keepalive: true,
        }).catch(() => undefined);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushCloudImmediately();
      }
    };

    window.addEventListener('pagehide', flushCloudImmediately);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushCloudImmediately);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pushStateToFirestoreCloud]);

  const randomMotivation = useCallback(() => {
    return MOTIVATIONAL_MESSAGES_PT[
      Math.floor(Math.random() * MOTIVATIONAL_MESSAGES_PT.length)
    ];
  }, []);

  // Helper to apply anti-farming XP & official achievement evaluation inside a state draft
  // Demonstration activity is explicitly excluded from official stats, streak, and achievements.
  const applyXpToDraft = useCallback(
    (
      draft: StudyAppState,
      uniqueKey: string,
      source: RewardEvent['source'],
      xp: number,
      label: string,
      isDemo = false
    ): { awarded: boolean; newAchievements: string[] } => {
      if (xp <= 0) return { awarded: false, newAchievements: [] };
      const alreadyExists = draft.rewardEvents.some((e) => e.uniqueKey === uniqueKey);
      if (alreadyExists) return { awarded: false, newAchievements: [] };

      if (isDemo) {
        // Record demo practice in the event ledger tagged as demo, without inflating official XP, streak or achievements
        const demoEvent: RewardEvent = {
          id: `rew-demo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          uniqueKey,
          source,
          xp: 0,
          label: `[Demonstração] ${label}`,
          timestamp: new Date().toISOString(),
          dateKey: todayKey,
          isDemo: true,
        };
        draft.rewardEvents = [demoEvent, ...draft.rewardEvents].slice(0, 400);
        return { awarded: false, newAchievements: [] };
      }

      const event: RewardEvent = {
        id: `rew-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        uniqueKey,
        source,
        xp,
        label,
        timestamp: new Date().toISOString(),
        dateKey: todayKey,
        isDemo: false,
      };
      draft.rewardEvents = [event, ...draft.rewardEvents].slice(0, 400);
      draft.xp += xp;

      const log = ensureDailyLog(draft.dailyLogs, todayKey);
      log.xpEarned += xp;
      draft.dailyLogs = { ...draft.dailyLogs, [todayKey]: log };

      // Official study streak starts strictly on Dec 18, 2026 (no penalty on Dec 17 or Jan 16 rest day)
      if (todayKey >= STUDY_START_DATE && draft.lastActiveDate !== todayKey) {
        if (!draft.lastActiveDate || draft.lastActiveDate < STUDY_START_DATE) {
          draft.streakDays = 1;
        } else {
          const gap = diffDaysBetweenKeys(draft.lastActiveDate, todayKey);
          const bridgesMandatoryRestDay = gap === 2 && todayKey === EXAM_DATE;
          if (gap === 1 || bridgesMandatoryRestDay) {
            draft.streakDays += 1;
          } else if (gap > 1) {
            // Compassionate streak: never punish, restart gently at 1 or preserve momentum
            draft.streakDays = Math.max(1, draft.streakDays);
          }
        }
        draft.longestStreak = Math.max(draft.longestStreak, draft.streakDays);
        draft.lastActiveDate = todayKey;
      }

      // Check unlockable achievements strictly from official (non-demonstration) activity
      const newAchievements: string[] = [];
      const unlockAch = (achId: string) => {
        const ach = draft.achievements.find((a) => a.id === achId);
        if (ach && !ach.unlockedAt) {
          ach.unlockedAt = new Date().toISOString();
          draft.xp += ach.xpReward;
          log.xpEarned += ach.xpReward;
          draft.rewardEvents.unshift({
            id: `rew-ach-${achId}`,
            uniqueKey: `achievement:${achId}`,
            source: 'conquista',
            xp: ach.xpReward,
            label: `Conquista: ${ach.title}`,
            timestamp: new Date().toISOString(),
            dateKey: todayKey,
            isDemo: false,
          });
          newAchievements.push(ach.title);
        }
      };

      if (todayKey >= STUDY_START_DATE) {
        unlockAch('ach-inicio-oficial');
      }

      const officialLessonIds = new Set(
        draft.lessons.filter((l) => l.origin !== 'demonstracao').map((l) => l.id)
      );
      const totalOfficialCompletedChapters = Object.values(draft.lessonProgress).reduce(
        (acc, lp) =>
          officialLessonIds.has(lp.lessonId) ? acc + lp.completedChapterIds.length : acc,
        0
      );
      if (totalOfficialCompletedChapters >= 1) unlockAch('ach-primeiro-capitulo');

      const totalOfficialCompletedLessons = Object.values(draft.lessonProgress).filter(
        (lp) => officialLessonIds.has(lp.lessonId) && Boolean(lp.completedAt)
      ).length;
      if (totalOfficialCompletedLessons >= 1) unlockAch('ach-primeira-aula');

      const totalOfficialPomos = Object.values(draft.dailyLogs).reduce(
        (acc, d) => (d.dateKey >= STUDY_START_DATE ? acc + d.pomodorosCompleted : acc),
        0
      );
      if (totalOfficialPomos >= 1) unlockAch('ach-foco-pomodoro');

      const officialSessions = draft.examSessions.filter((s) => !s.isPartialDemo);
      if (officialSessions.some((s) => s.netScore > 0)) {
        unlockAch('ach-cebraspe-positivo');
      }
      if (
        officialSessions.some(
          (s) => s.dateKey >= MOCK_PHASE_START && s.dateKey <= MOCK_PHASE_END
        )
      ) {
        unlockAch('ach-semana-simulados');
      }

      if (Object.values(draft.mistakes).some((m) => !m.isDemo && m.recovered)) {
        unlockAch('ach-erro-recuperado');
      }

      const officialPromptIds = new Set(
        draft.writingPrompts.filter((wp) => wp.origin !== 'demonstracao').map((wp) => wp.id)
      );
      const totalOfficialEssays = Object.values(draft.essays).filter(
        (e) => e.completed && (officialPromptIds.has(e.promptId) || e.revisions.length > 0)
      ).length;
      const officialEssayEvents = draft.rewardEvents.filter(
        (ev) => !ev.isDemo && ev.source === 'discursiva'
      ).length;
      if (totalOfficialEssays >= 1 && officialEssayEvents >= 1) {
        unlockAch('ach-discursiva-ativa');
      }

      const officialActiveDays = Object.values(draft.dailyLogs).filter(
        (d) => d.dateKey >= STUDY_START_DATE && (d.xpEarned > 0 || d.studyMinutes > 0)
      ).length;
      if (officialActiveDays >= 3) unlockAch('ach-sequencia-3');

      const totalOfficialFlashReviews = draft.flashcards
        .filter((fc) => fc.origin !== 'demonstracao')
        .reduce((acc, fc) => acc + fc.reviewHistory.length, 0);
      if (totalOfficialFlashReviews >= 10) unlockAch('ach-flashcards-10');

      return { awarded: true, newAchievements };
    },
    [todayKey]
  );

  // Schedule phase flags for today (America/Sao_Paulo)
  const isPrepDay = todayKey <= PREP_DAY_DATE;
  const isRestDay = todayKey === REST_DAY_DATE;
  const isExamDay = todayKey === EXAM_DATE;

  // Derived today log and missions
  const todayLog = useMemo(
    () => ensureDailyLog(state.dailyLogs, todayKey),
    [state.dailyLogs, todayKey]
  );

  // Official Syllabus Coverage per subject (strictly excludes demonstration audit items)
  const subjectCoverageMap = useMemo(() => {
    const weights: Record<AuditStatus, number> = {
      Pendente: 0,
      'Material identificado': 15,
      'Em processamento': 35,
      'Cobertura parcial': 60,
      'Aguardando auditoria': 80,
      Auditado: 100,
    };
    const map: Record<string, number> = {};
    for (const subject of state.subjects) {
      const items = state.auditItems.filter(
        (item) => item.subjectId === subject.id && item.origin !== 'demonstracao'
      );
      if (items.length === 0) {
        map[subject.id] = 0;
      } else {
        const sum = items.reduce((acc, item) => acc + (weights[item.coverageStatus] ?? 0), 0);
        map[subject.id] = Math.round(sum / items.length);
      }
    }
    return map;
  }, [state.subjects, state.auditItems]);

  // Official Exam Sessions (excludes demonstration sessions)
  const officialExamSessions = useMemo(
    () => state.examSessions.filter((s) => !s.isPartialDemo),
    [state.examSessions]
  );

  const demoExamSessionsCount = state.examSessions.length - officialExamSessions.length;

  // Official Subject Mastery (excludes demonstration lessons & demonstration exam sessions)
  const subjectMasteryMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const subject of state.subjects) {
      const officialLessons = state.lessons.filter(
        (l) => l.subjectId === subject.id && l.origin !== 'demonstracao'
      );
      const lessonScoreSum = officialLessons.reduce((acc, l) => {
        const prog = state.lessonProgress[l.id];
        if (!prog) return acc;
        const stageRatio = prog.completedStages.length / REQUIRED_UNLOCK_STAGES.length;
        const accScore = prog.practiceAttempts > 0 ? prog.practiceAccuracy : stageRatio * 100;
        return acc + (stageRatio * 50 + accScore * 0.5);
      }, 0);

      const sessionAnswers = officialExamSessions.flatMap((s) =>
        s.answers.filter((a) => a.subjectId === subject.id)
      );
      let examAccuracy = 0;
      if (sessionAnswers.length > 0) {
        const correct = sessionAnswers.filter((a) => a.isCorrect === true).length;
        examAccuracy = Math.round((correct / sessionAnswers.length) * 100);
      }

      const lessonAvg =
        officialLessons.length > 0 ? lessonScoreSum / officialLessons.length : 0;

      map[subject.id] = Math.round(
        sessionAnswers.length > 0 ? lessonAvg * 0.5 + examAccuracy * 0.5 : lessonAvg
      );
    }
    return map;
  }, [state.subjects, state.lessons, state.lessonProgress, officialExamSessions]);

  const adaptiveSchedule = useMemo(
    () =>
      buildAdaptiveSchedule(
        state.subjects,
        state.settings,
        subjectMasteryMap,
        state.scheduleOverrides,
        subjectCoverageMap
      ),
    [
      state.subjects,
      state.settings,
      subjectMasteryMap,
      state.scheduleOverrides,
      subjectCoverageMap,
    ]
  );

  const scheduleFeasibility = useMemo(
    () =>
      computeScheduleFeasibility(
        adaptiveSchedule,
        state.subjects,
        subjectMasteryMap,
        subjectCoverageMap,
        todayKey
      ),
    [adaptiveSchedule, state.subjects, subjectMasteryMap, subjectCoverageMap, todayKey]
  );

  const lessonScheduleMap = useMemo(
    () =>
      buildLessonScheduleMap(
        state.lessons,
        state.subjects,
        adaptiveSchedule,
        state.lessonProgress
      ),
    [state.lessons, state.subjects, adaptiveSchedule, state.lessonProgress]
  );

  // Optional preparation checklist for Dec 17 (zero mandatory missions, zero penalty)
  const optionalPrepChecklist: DailyMission[] = useMemo(() => {
    const hasRealDocs = state.libraryDocuments.some(
      (d) => d.sourceType === 'google_drive' || d.sourceType === 'upload_local'
    );
    const hasCustomBudget = state.settings.intensiveDayMinutes > 0;
    const hasRealAudit = state.auditItems.some((i) => i.origin !== 'demonstracao');
    return [
      {
        id: 'prep-biblioteca',
        title: 'Conectar Google Drive ou importar PDFs na Biblioteca',
        description:
          'Sincronize sua pasta autorizada ou suba seus PDFs para iniciar amanhã com material real.',
        target: 1,
        progress: hasRealDocs ? 1 : 0,
        unit: 'etapa',
        completed: hasRealDocs,
        targetSection: 'biblioteca',
        isOptional: true,
      },
      {
        id: 'prep-trilha',
        title: 'Revisar ordem de prioridade das 12 disciplinas',
        description:
          'Confirme a prioridade preliminar e veja a previsão de cobertura até 10 de janeiro.',
        target: 1,
        progress: 1,
        unit: 'etapa',
        completed: true,
        targetSection: 'trilha',
        isOptional: true,
      },
      {
        id: 'prep-calendario',
        title: 'Validar orçamento diário intensivo (até 8h/dia a partir de 18 dez)',
        description:
          'Ajuste o tempo disponível por dia no Calendário para o motor adaptar a carga realista.',
        target: 1,
        progress: hasCustomBudget ? 1 : 0,
        unit: 'etapa',
        completed: hasCustomBudget,
        targetSection: 'calendario',
        isOptional: true,
      },
      {
        id: 'prep-auditoria',
        title: 'Conferir mapa de auditoria do edital',
        description:
          'Opcional: registre ou revise itens oficiais do edital antes da largada de amanhã.',
        target: 1,
        progress: hasRealAudit ? 1 : 0,
        unit: 'etapa',
        completed: hasRealAudit,
        targetSection: 'auditoria',
        isOptional: true,
      },
    ];
  }, [
    state.libraryDocuments,
    state.settings.intensiveDayMinutes,
    state.auditItems,
  ]);

  const todayMissions: DailyMission[] = useMemo(() => {
    // Dec 17 (Prep day), Jan 16 (Mandatory Rest day), and Jan 17 (Exam day) have NO mandatory study missions
    if (isPrepDay || isRestDay || isExamDay) {
      return [];
    }

    const todayPlan = adaptiveSchedule.find((d) => d.dateKey === todayKey);
    const budgetMinutes = todayPlan?.totalBudgetMinutes ?? state.settings.intensiveDayMinutes;
    const isMockPhaseToday = Boolean(todayPlan?.isMockPhase);

    const chaptersDoneToday = state.rewardEvents.filter(
      (e) => !e.isDemo && e.dateKey === todayKey && e.source === 'capitulo'
    ).length;
    const questionsAnsweredToday =
      todayLog.correctAnswers + todayLog.wrongAnswers + todayLog.blankAnswers;
    const mistakeRecoveriesToday = Object.values(state.mistakes).filter(
      (m) => !m.isDemo && m.lastAttemptAt === todayKey && m.attempts.some((a) => a.date === todayKey)
    ).length;

    if (isMockPhaseToday) {
      const mockDoneToday = officialExamSessions.some(
        (s) => s.dateKey === todayKey && (s.mode === 'completo' || s.mode === 'diario')
      );
      return [
        {
          id: 'mission-simulado-reta-final',
          title: 'Concluir 1 simulado geral integrado Cebraspe',
          description: 'Fase de simulados (11–15 jan): treine ritmo real de prova e gestão de risco.',
          target: 1,
          progress: mockDoneToday ? 1 : 0,
          unit: 'simulado',
          completed: mockDoneToday,
          targetSection: 'simulados',
        },
        {
          id: 'mission-correcao-erros',
          title: 'Revisar erros e corrigir bateria do dia',
          description: 'Registre a causa-raiz no Caderno de Erros e avance na recuperação 4/4.',
          target: 3,
          progress: Math.min(3, mistakeRecoveriesToday + (questionsAnsweredToday >= 10 ? 3 : 0)),
          unit: 'itens',
          completed: mistakeRecoveriesToday >= 3 || questionsAnsweredToday >= 10,
          targetSection: 'erros',
        },
        {
          id: 'mission-flashcards',
          title: 'Revisar 10 flashcards estratégicos',
          description: 'Consolide exceções regimentais e constitucionais antes do descanso de 16 jan.',
          target: 10,
          progress: Math.min(10, todayLog.flashcardsReviewed),
          unit: 'cartões',
          completed: todayLog.flashcardsReviewed >= 10,
          targetSection: 'flashcards',
        },
        {
          id: 'mission-discursiva',
          title: 'Concluir 1 prática discursiva cronometrada',
          description: 'Mantenha fluidez de redação técnica e jornalística na reta final.',
          target: 1,
          progress: Math.min(1, todayLog.writtenExercisesCompleted),
          unit: 'texto',
          completed: todayLog.writtenExercisesCompleted >= 1,
          targetSection: 'discursiva',
        },
      ];
    }

    // Intensive schedule (Dec 18, 2026 – Jan 10, 2027) scaled to today's available budget
    const chapterTarget = budgetMinutes >= 360 ? 2 : 1;
    const questionTarget = budgetMinutes >= 360 ? 20 : budgetMinutes >= 240 ? 12 : 6;
    const flashcardTarget = budgetMinutes >= 360 ? 15 : budgetMinutes >= 240 ? 10 : 5;

    return [
      {
        id: 'mission-teoria',
        title: `Concluir ${chapterTarget} capítulo(s) de teoria oficial`,
        description: 'Avance nos blocos teóricos das até 3 disciplinas priorizadas hoje.',
        target: chapterTarget,
        progress: Math.min(chapterTarget, chaptersDoneToday),
        unit: chapterTarget > 1 ? 'capítulos' : 'capítulo',
        completed: chaptersDoneToday >= chapterTarget,
        targetSection: 'trilha',
      },
      {
        id: 'mission-questoes',
        title: `Resolver ${questionTarget} itens Cebraspe`,
        description: 'Treine pontuação líquida (+1 / −1 / 0) nas disciplinas do plano de hoje.',
        target: questionTarget,
        progress: Math.min(questionTarget, questionsAnsweredToday),
        unit: 'itens',
        completed: questionsAnsweredToday >= questionTarget,
        targetSection: 'simulados',
      },
      {
        id: 'mission-correcoes',
        title: 'Executar bloco de correções e Caderno de Erros',
        description: 'Analise justificativas e trabalhe a fila obrigatória 4/4.',
        target: 1,
        progress: Math.min(
          1,
          mistakeRecoveriesToday > 0 || questionsAnsweredToday >= Math.min(5, questionTarget) ? 1 : 0
        ),
        unit: 'bloco',
        completed:
          mistakeRecoveriesToday > 0 || questionsAnsweredToday >= Math.min(5, questionTarget),
        targetSection: 'erros',
      },
      {
        id: 'mission-flashcards',
        title: `Revisar ${flashcardTarget} flashcards da fila espaçada`,
        description: 'Mantenha a retenção ativa sincronizada até 15 de janeiro.',
        target: flashcardTarget,
        progress: Math.min(flashcardTarget, todayLog.flashcardsReviewed),
        unit: 'cartões',
        completed: todayLog.flashcardsReviewed >= flashcardTarget,
        targetSection: 'flashcards',
      },
      {
        id: 'mission-discursiva',
        title: 'Concluir 1 prática discursiva diária',
        description: 'Treine estrutura, clareza jornalística e precisão técnica diariamente.',
        target: 1,
        progress: Math.min(1, todayLog.writtenExercisesCompleted),
        unit: 'prática',
        completed: todayLog.writtenExercisesCompleted >= 1,
        targetSection: 'discursiva',
      },
    ];
  }, [
    isPrepDay,
    isRestDay,
    isExamDay,
    adaptiveSchedule,
    todayKey,
    state.settings.intensiveDayMinutes,
    state.rewardEvents,
    state.mistakes,
    todayLog,
    officialExamSessions,
  ]);

  // Check if all mandatory daily missions are complete and credit 150 XP once per official study day
  useEffect(() => {
    if (todayMissions.length === 0) return;
    const completedCount = todayMissions.filter((m) => m.completed).length;
    const allDone = completedCount === todayMissions.length;
    const missionRewardKey = `daily_missions:${todayKey}`;
    const alreadyRewarded = state.rewardEvents.some((e) => e.uniqueKey === missionRewardKey);

    if (
      todayLog.missionsCompletedCount !== completedCount ||
      todayLog.totalMissionsCount !== todayMissions.length ||
      (allDone && !alreadyRewarded)
    ) {
      setState((prev) => {
        const draft: StudyAppState = {
          ...prev,
          dailyLogs: { ...prev.dailyLogs },
          rewardEvents: [...prev.rewardEvents],
          achievements: prev.achievements.map((a) => ({ ...a })),
        };
        const log = ensureDailyLog(draft.dailyLogs, todayKey);
        log.missionsCompletedCount = completedCount;
        log.totalMissionsCount = todayMissions.length;
        draft.dailyLogs[todayKey] = log;

        if (allDone && !draft.rewardEvents.some((e) => e.uniqueKey === missionRewardKey)) {
          applyXpToDraft(
            draft,
            missionRewardKey,
            'missoes_diarias',
            XP_VALUES.missoes_diarias,
            'Todas as missões diárias concluídas',
            false
          );
        }
        return draft;
      });

      if (allDone && !alreadyRewarded) {
        playFeedbackSound('milestone', state.settings.soundEffects);
        launchSubtleConfetti(
          state.settings.celebrationsEnabled,
          state.settings.reducedMotion
        );
        pushToast({
          title: 'Todas as missões de hoje concluídas · +150 XP',
          description: randomMotivation(),
          tone: 'mint',
        });
      }
    }
  }, [
    todayMissions,
    todayKey,
    todayLog.missionsCompletedCount,
    todayLog.totalMissionsCount,
    state.rewardEvents,
    state.settings.soundEffects,
    state.settings.celebrationsEnabled,
    state.settings.reducedMotion,
    applyXpToDraft,
    pushToast,
    randomMotivation,
  ]);

  // Global persistent Pomodoro timer loop
  useEffect(() => {
    if (!state.pomodoro.isRunning) return;

    const interval = window.setInterval(() => {
      setState((prev) => {
        if (!prev.pomodoro.isRunning) return prev;
        const nextRemaining = prev.pomodoro.remainingSec - 1;
        if (nextRemaining > 0) {
          return {
            ...prev,
            pomodoro: {
              ...prev.pomodoro,
              remainingSec: nextRemaining,
              lastTickTimestamp: Date.now(),
            },
          };
        }

        // Phase finished!
        const draft: StudyAppState = {
          ...prev,
          dailyLogs: { ...prev.dailyLogs },
          rewardEvents: [...prev.rewardEvents],
          achievements: prev.achievements.map((a) => ({ ...a })),
        };

        if (prev.pomodoro.phase === 'foco') {
          const cycleNum = prev.pomodoro.completedCyclesToday + 1;
          const log = ensureDailyLog(draft.dailyLogs, todayKey);
          if (todayKey >= STUDY_START_DATE) {
            log.studyMinutes += prev.pomodoro.focusMinutes;
            log.pomodorosCompleted += 1;
          } else {
            log.demoStudyMinutes = (log.demoStudyMinutes ?? 0) + prev.pomodoro.focusMinutes;
          }
          draft.dailyLogs[todayKey] = log;

          applyXpToDraft(
            draft,
            `pomodoro:${todayKey}:${cycleNum}`,
            'pomodoro',
            XP_VALUES.pomodoro,
            `Sessão Pomodoro #${cycleNum} (${prev.pomodoro.focusMinutes} min)`,
            todayKey < STUDY_START_DATE
          );

          draft.pomodoro = {
            ...prev.pomodoro,
            phase: 'foco',
            remainingSec: prev.pomodoro.focusMinutes * 60,
            isRunning: false,
            completedCyclesToday: cycleNum,
            lastTickTimestamp: undefined,
          };

          playFeedbackSound('pomodoro', prev.settings.soundEffects);
          pushToast({
            title:
              todayKey >= STUDY_START_DATE
                ? `Bonsai de romã colhido! +${XP_VALUES.pomodoro} XP`
                : 'Bonsai de romã concluído',
            description:
              todayKey >= STUDY_START_DATE
                ? `Ciclo #${cycleNum} registrado no seu histórico oculto. O bonsai foi reiniciado para o próximo foco.`
                : 'Sessão de ambientação registrada (a contagem oficial inicia em 18 dez).',
            tone: 'mint',
          });
        } else {
          draft.pomodoro = {
            ...prev.pomodoro,
            phase: 'foco',
            remainingSec: prev.pomodoro.focusMinutes * 60,
            isRunning: false,
            lastTickTimestamp: undefined,
          };
          playFeedbackSound('pomodoro', prev.settings.soundEffects);
          pushToast({
            title: 'Pausa concluída',
            description: 'Quando estiver pronto, inicie o próximo bloco de foco.',
            tone: 'mint',
          });
        }

        return draft;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [state.pomodoro.isRunning, todayKey, applyXpToDraft, pushToast]);

  // Derived collections & official analytics (strictly excluding demo activity)
  const levelInfo = useMemo(() => getLevelInfo(state.xp), [state.xp]);

  const dueFlashcards = useMemo(
    () => state.flashcards.filter((fc) => fc.nextReviewDate <= todayKey),
    [state.flashcards, todayKey]
  );

  const officialDueFlashcards = useMemo(
    () =>
      state.flashcards.filter(
        (fc) => fc.origin !== 'demonstracao' && fc.nextReviewDate <= todayKey
      ),
    [state.flashcards, todayKey]
  );

  const demoQuestionIds = useMemo(
    () =>
      new Set(
        state.questions.filter((q) => q.origin === 'demonstracao').map((q) => q.id)
      ),
    [state.questions]
  );

  const activeMistakesList = useMemo(
    () =>
      Object.values(state.mistakes)
        .filter((m) => !m.recovered)
        .sort((a, b) => a.consecutiveCorrect - b.consecutiveCorrect),
    [state.mistakes]
  );

  const recoveredMistakesList = useMemo(
    () => Object.values(state.mistakes).filter((m) => m.recovered),
    [state.mistakes]
  );

  const officialActiveMistakesList = useMemo(
    () =>
      activeMistakesList.filter(
        (m) => !m.isDemo && !demoQuestionIds.has(m.questionId)
      ),
    [activeMistakesList, demoQuestionIds]
  );

  const officialRecoveredMistakesList = useMemo(
    () =>
      recoveredMistakesList.filter(
        (m) => !m.isDemo && !demoQuestionIds.has(m.questionId)
      ),
    [recoveredMistakesList, demoQuestionIds]
  );

  // Official study time counts strictly official days (>= Dec 18, 2026) and excludes demo minutes
  const totalStudyMinutes = useMemo(
    () =>
      Object.values(state.dailyLogs).reduce(
        (acc, log) => (log.dateKey >= STUDY_START_DATE ? acc + log.studyMinutes : acc),
        0
      ),
    [state.dailyLogs]
  );

  // Official net score excludes partial demonstration exam sessions
  const overallNetScore = useMemo(
    () => officialExamSessions.reduce((acc, s) => acc + s.netScore, 0),
    [officialExamSessions]
  );

  // Official syllabus coverage excludes demonstration audit items
  const syllabusCoveragePct = useMemo(() => {
    const officialItems = state.auditItems.filter((i) => i.origin !== 'demonstracao');
    if (officialItems.length === 0) return 0;
    const weights: Record<AuditStatus, number> = {
      Pendente: 0,
      'Material identificado': 15,
      'Em processamento': 35,
      'Cobertura parcial': 60,
      'Aguardando auditoria': 80,
      Auditado: 100,
    };
    const sum = officialItems.reduce(
      (acc, item) => acc + (weights[item.coverageStatus] ?? 0),
      0
    );
    return Math.round(sum / officialItems.length);
  }, [state.auditItems]);

  const demoActivityExcludedCount = useMemo(() => {
    const demoEvents = state.rewardEvents.filter((e) => e.isDemo).length;
    const demoMistakes = Object.values(state.mistakes).filter(
      (m) => m.isDemo || demoQuestionIds.has(m.questionId)
    ).length;
    return demoEvents + demoExamSessionsCount + demoMistakes;
  }, [state.rewardEvents, state.mistakes, demoQuestionIds, demoExamSessionsCount]);

  const getLessonUnlockChecklist = useCallback(
    (lesson: Lesson) => {
      const prog: LessonProgress | undefined = state.lessonProgress[lesson.id];
      const threshold = state.settings.masteryThreshold;
      const chaptersDone =
        lesson.chapters.length > 0
          ? (prog?.completedChapterIds.length ?? 0) >= lesson.chapters.length
          : true;
      const recallDone = prog?.completedStages.includes('recuperacao') ?? false;
      const practiceDone =
        (prog?.practiceAttempts ?? 0) > 0 &&
        (prog?.practiceAccuracy ?? 0) >= threshold;
      const flashcardsDone = prog?.completedStages.includes('flashcards') ?? false;
      const turboDone = prog?.completedStages.includes('turbo') ?? false;
      const simuladoDone = prog?.completedStages.includes('simulado') ?? false;

      const items = [
        {
          label: `Concluir teoria (${prog?.completedChapterIds.length ?? 0}/${lesson.chapters.length} capítulos)`,
          done: chaptersDone,
        },
        { label: 'Completar Recuperação ativa', done: recallDone },
        {
          label: `Atingir ${threshold}% nos Exercícios de fixação (atual: ${prog?.practiceAccuracy ?? 0}%)`,
          done: practiceDone,
        },
        { label: 'Praticar Flashcards da aula', done: flashcardsDone },
        { label: 'Revisar Revisão turbo', done: turboDone },
        { label: 'Concluir Simulado da aula', done: simuladoDone },
      ];

      return {
        ready: items.every((i) => i.done),
        items,
      };
    },
    [state.lessonProgress, state.settings.masteryThreshold]
  );

  const getLessonStatus = useCallback(
    (lesson: Lesson): LessonNodeStatus => {
      const prog = state.lessonProgress[lesson.id];
      if (prog?.completedAt) {
        return prog.needsReview ? 'revisao' : 'concluida';
      }
      // When freeLessonAccess is enabled (default true), all lessons remain unlocked for flexible study
      const enforceSequentialLock = state.settings.freeLessonAccess === false;
      if (enforceSequentialLock && lesson.prerequisiteLessonId) {
        const prereq = state.lessons.find((l) => l.id === lesson.prerequisiteLessonId);
        if (prereq) {
          const prereqProg = state.lessonProgress[prereq.id];
          const prereqUnlocked =
            Boolean(prereqProg?.completedAt) &&
            (prereqProg?.practiceAccuracy ?? 0) >= state.settings.masteryThreshold;
          if (!prereqUnlocked) return 'bloqueada';
        }
      }
      if (!lesson.hasContent) return 'pendente';
      if (prog?.needsRecovery) return 'revisao';
      return 'disponivel';
    },
    [
      state.lessonProgress,
      state.lessons,
      state.settings.masteryThreshold,
      state.settings.freeLessonAccess,
    ]
  );

  // Action handlers
  const openLesson = useCallback(
    (lessonId: string, stage: LessonStageId = 'panorama') => {
      const commitmentState = state.commitment ?? createInitialCommitmentState();
      if (
        commitmentState.config.enabled &&
        commitmentState.config.pinEnabled &&
        commitmentState.pendingPinViolationId
      ) {
        pendingLessonAfterPin.current = { lessonId, stage };
        setCommitmentPinModalOpen(true);
        return;
      }
      setState((prev) => ({ ...prev, activeLessonId: lessonId }));
      setActiveLessonStage(stage);
      setActiveSectionRaw('trilha');
      setIsLessonReaderOpen(true);
    },
    [state.commitment]
  );

  const closeLessonReader = useCallback(() => {
    setIsLessonReaderOpen(false);
  }, []);

  const updateSettings = useCallback((partial: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const moveSubjectPriority = useCallback(
    (subjectId: string, direction: 'up' | 'down') => {
      setState((prev) => {
        const ordered = [...prev.subjects].sort((a, b) => a.priority - b.priority);
        const idx = ordered.findIndex((s) => s.id === subjectId);
        if (idx === -1) return prev;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= ordered.length) return prev;
        [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
        const updated = ordered.map((s, i) => ({
          ...s,
          priority: i + 1,
          code: String(i + 1).padStart(2, '0'),
        }));
        return { ...prev, subjects: updated };
      });
    },
    []
  );

  const setDayBudgetOverride = useCallback((dateKey: string, minutes: number) => {
    setState((prev) => ({
      ...prev,
      scheduleOverrides: {
        ...prev.scheduleOverrides,
        [dateKey]: Math.max(30, Math.min(480, minutes)),
      },
    }));
  }, []);

  const markStageComplete = useCallback(
    (lessonId: string, stage: LessonStageId) => {
      let lessonJustCompleted = false;
      setState((prev) => {
        const lesson = prev.lessons.find((l) => l.id === lessonId);
        if (!lesson) return prev;
        const draft: StudyAppState = {
          ...prev,
          lessonProgress: { ...prev.lessonProgress },
          dailyLogs: { ...prev.dailyLogs },
          rewardEvents: [...prev.rewardEvents],
          achievements: prev.achievements.map((a) => ({ ...a })),
        };
        const current: LessonProgress = draft.lessonProgress[lessonId]
          ? {
              ...draft.lessonProgress[lessonId],
              completedStages: [...draft.lessonProgress[lessonId].completedStages],
              completedChapterIds: [...draft.lessonProgress[lessonId].completedChapterIds],
              completedRecallIds: [...draft.lessonProgress[lessonId].completedRecallIds],
              missedQuestionIds: [...draft.lessonProgress[lessonId].missedQuestionIds],
            }
          : {
              lessonId,
              completedStages: [],
              completedChapterIds: [],
              completedRecallIds: [],
              practiceAccuracy: 0,
              practiceAttempts: 0,
              missedQuestionIds: [],
              needsRecovery: false,
              needsReview: false,
            };

        if (!current.completedStages.includes(stage)) {
          current.completedStages.push(stage);
        }
        current.lastAccessedAt = new Date().toISOString();

        // Check if entire lesson can now be marked complete
        const allStages = REQUIRED_UNLOCK_STAGES.every((st) =>
          current.completedStages.includes(st)
        );
        const meetsThreshold =
          current.practiceAttempts > 0 &&
          current.practiceAccuracy >= prev.settings.masteryThreshold;

        if (allStages && meetsThreshold && !current.completedAt) {
          current.completedAt = new Date().toISOString();
          current.needsRecovery = false;
          lessonJustCompleted = true;

          const isDemoLesson = lesson.origin === 'demonstracao';
          const log = ensureDailyLog(draft.dailyLogs, todayKey);
          if (!isDemoLesson && !log.completedLessons.includes(lessonId)) {
            log.completedLessons = [...log.completedLessons, lessonId];
          }
          draft.dailyLogs[todayKey] = log;

          applyXpToDraft(
            draft,
            `lesson:${lessonId}`,
            'aula_completa',
            XP_VALUES.aula_completa,
            `Aula completa: ${lesson.title}`,
            isDemoLesson
          );
        }

        draft.lessonProgress[lessonId] = current;
        return draft;
      });

      if (lessonJustCompleted) {
        const lesson = state.lessons.find((l) => l.id === lessonId);
        const isDemoLesson = lesson?.origin === 'demonstracao';
        playFeedbackSound('milestone', state.settings.soundEffects);
        launchSubtleConfetti(
          state.settings.celebrationsEnabled,
          state.settings.reducedMotion
        );
        pushToast({
          title: isDemoLesson
            ? 'Aula demonstrativa concluída (não entra nas métricas oficiais)'
            : 'Aula concluída com domínio · +100 XP',
          description: 'A próxima aula da trilha foi desbloqueada!',
          tone: 'mint',
        });
      }
    },
    [
      todayKey,
      applyXpToDraft,
      pushToast,
      state.settings.soundEffects,
      state.settings.celebrationsEnabled,
      state.settings.reducedMotion,
    ]
  );

  const completeChapter = useCallback(
    (lessonId: string, chapterId: string) => {
      let earnedXp = false;
      let chapterTitle = '';
      setState((prev) => {
        const lesson = prev.lessons.find((l) => l.id === lessonId);
        const chapter = lesson?.chapters.find((c) => c.id === chapterId);
        if (!lesson || !chapter) return prev;
        chapterTitle = chapter.title;

        const draft: StudyAppState = {
          ...prev,
          lessonProgress: { ...prev.lessonProgress },
          dailyLogs: { ...prev.dailyLogs },
          rewardEvents: [...prev.rewardEvents],
          achievements: prev.achievements.map((a) => ({ ...a })),
        };

        const current: LessonProgress = draft.lessonProgress[lessonId]
          ? {
              ...draft.lessonProgress[lessonId],
              completedStages: [...draft.lessonProgress[lessonId].completedStages],
              completedChapterIds: [...draft.lessonProgress[lessonId].completedChapterIds],
              completedRecallIds: [...draft.lessonProgress[lessonId].completedRecallIds],
              missedQuestionIds: [...draft.lessonProgress[lessonId].missedQuestionIds],
            }
          : {
              lessonId,
              completedStages: [],
              completedChapterIds: [],
              completedRecallIds: [],
              practiceAccuracy: 0,
              practiceAttempts: 0,
              missedQuestionIds: [],
              needsRecovery: false,
              needsReview: false,
            };

        const isDemoLesson = lesson.origin === 'demonstracao';
        if (!current.completedChapterIds.includes(chapterId)) {
          current.completedChapterIds.push(chapterId);
          const log = ensureDailyLog(draft.dailyLogs, todayKey);
          if (isDemoLesson || todayKey < STUDY_START_DATE) {
            log.demoStudyMinutes = (log.demoStudyMinutes ?? 0) + chapter.estimatedMinutes;
          } else {
            log.studyMinutes += chapter.estimatedMinutes;
          }
          draft.dailyLogs[todayKey] = log;
        }

        if (
          current.completedChapterIds.length >= lesson.chapters.length &&
          !current.completedStages.includes('teoria')
        ) {
          current.completedStages.push('teoria');
        }

        const res = applyXpToDraft(
          draft,
          `chapter:${lessonId}:${chapterId}`,
          'capitulo',
          XP_VALUES.capitulo,
          `Capítulo concluído: ${chapter.title}`,
          isDemoLesson
        );
        earnedXp = res.awarded;

        draft.lessonProgress[lessonId] = current;
        return draft;
      });

      if (earnedXp) {
        playFeedbackSound('correct', state.settings.soundEffects);
        pushToast({
          title: `Capítulo concluído · +${XP_VALUES.capitulo} XP`,
          description: chapterTitle,
          tone: 'lavender',
        });
      } else if (chapterTitle) {
        playFeedbackSound('correct', state.settings.soundEffects);
        pushToast({
          title: 'Capítulo demonstrativo concluído',
          description: `${chapterTitle} · Atividade de demonstração excluída das estatísticas oficiais.`,
          tone: 'lavender',
        });
      }
    },
    [todayKey, applyXpToDraft, pushToast, state.settings.soundEffects]
  );

  const completeRecallPrompt = useCallback((lessonId: string, promptId: string) => {
    setState((prev) => {
      const lesson = prev.lessons.find((l) => l.id === lessonId);
      if (!lesson) return prev;
      const current = prev.lessonProgress[lessonId] ?? {
        lessonId,
        completedStages: [],
        completedChapterIds: [],
        completedRecallIds: [],
        practiceAccuracy: 0,
        practiceAttempts: 0,
        missedQuestionIds: [],
        needsRecovery: false,
        needsReview: false,
      };
      const updatedRecall = current.completedRecallIds.includes(promptId)
        ? current.completedRecallIds
        : [...current.completedRecallIds, promptId];
      const updatedStages =
        updatedRecall.length >= lesson.activeRecall.length &&
        !current.completedStages.includes('recuperacao')
          ? [...current.completedStages, 'recuperacao' as LessonStageId]
          : current.completedStages;

      return {
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [lessonId]: {
            ...current,
            completedRecallIds: updatedRecall,
            completedStages: updatedStages,
          },
        },
      };
    });
  }, []);

  const applyAnswersToMistakesAndLogs = useCallback(
    (
      draft: StudyAppState,
      answers: ExamAnswerRecord[],
      mode: ExamSession['mode']
    ) => {
      const log = ensureDailyLog(draft.dailyLogs, todayKey);
      let newlyRecovered = 0;
      let officialSeconds = 0;
      let demoSeconds = 0;
      let hasOfficialAnswer = false;
      const questionOriginMap = new Map(draft.questions.map((q) => [q.id, q.origin]));

      for (const ans of answers) {
        const isDemoQuestion = questionOriginMap.get(ans.questionId) === 'demonstracao';
        if (isDemoQuestion) {
          demoSeconds += ans.responseTimeSec;
        } else {
          officialSeconds += ans.responseTimeSec;
          hasOfficialAnswer = true;
        }

        if (ans.answer === 'EM_BRANCO') {
          if (!isDemoQuestion) {
            log.blankAnswers += 1;
          }
          continue;
        }
        if (ans.isCorrect) {
          if (!isDemoQuestion) {
            log.correctAnswers += 1;
            log.netScore += ans.scoreDelta;
            // Award 10 XP once per unique official question per day (anti-farming)
            applyXpToDraft(
              draft,
              `question_correct:${todayKey}:${ans.questionId}`,
              'exercicio',
              XP_VALUES.exercicio,
              'Acerto em questão Cebraspe',
              false
            );
          }

          const existing = draft.mistakes[ans.questionId];
          if (existing && !existing.recovered) {
            const nextStreak = existing.consecutiveCorrect + 1;
            const nowRecovered = nextStreak >= 4;
            if (nowRecovered) newlyRecovered += 1;
            draft.mistakes[ans.questionId] = {
              ...existing,
              isDemo: existing.isDemo ?? isDemoQuestion,
              consecutiveCorrect: Math.min(4, nextStreak),
              recovered: nowRecovered,
              lastAttemptAt: todayKey,
              attempts: [
                ...existing.attempts,
                {
                  date: todayKey,
                  answer: ans.answer,
                  correct: true,
                  responseTimeSec: ans.responseTimeSec,
                },
              ],
            };
          }
        } else {
          if (!isDemoQuestion) {
            log.wrongAnswers += 1;
            log.netScore += ans.scoreDelta;
          }
          const existing = draft.mistakes[ans.questionId];
          draft.mistakes[ans.questionId] = {
            questionId: ans.questionId,
            subjectId: ans.subjectId,
            category: existing?.category ?? 'Confusão conceitual',
            notes: existing?.notes ?? '',
            consecutiveCorrect: 0, // Reset on miss
            recovered: false,
            isDemo: existing?.isDemo ?? isDemoQuestion,
            createdAt: existing?.createdAt ?? todayKey,
            lastAttemptAt: todayKey,
            attempts: [
              ...(existing?.attempts ?? []),
              {
                date: todayKey,
                answer: ans.answer,
                correct: false,
                responseTimeSec: ans.responseTimeSec,
              },
            ],
          };
        }
      }

      if (officialSeconds > 0 && todayKey >= STUDY_START_DATE) {
        log.studyMinutes += Math.max(1, Math.round(officialSeconds / 60));
      } else if (officialSeconds > 0) {
        log.demoStudyMinutes =
          (log.demoStudyMinutes ?? 0) + Math.max(1, Math.round(officialSeconds / 60));
      }
      if (demoSeconds > 0) {
        log.demoStudyMinutes =
          (log.demoStudyMinutes ?? 0) + Math.max(1, Math.round(demoSeconds / 60));
      }
      draft.dailyLogs[todayKey] = log;

      // Update weekly challenge strictly for official simulations
      if (hasOfficialAnswer && (mode === 'diario' || mode === 'completo')) {
        draft.weeklyChallenges = draft.weeklyChallenges.map((wc) => {
          if (wc.id !== 'wc-01') return wc;
          const next = Math.min(wc.target, wc.progress + 1);
          return { ...wc, progress: next, completed: next >= wc.target };
        });
      }

      return { newlyRecovered };
    },
    [todayKey, applyXpToDraft]
  );

  const recordLessonPracticeResult = useCallback(
    (
      lessonId: string,
      answers: ExamAnswerRecord[],
      isSimuladoStage = false
    ) => {
      const answeredCount = answers.length;
      const correctCount = answers.filter((a) => a.isCorrect === true).length;
      const accuracy =
        answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
      const threshold = state.settings.masteryThreshold;
      const passed = accuracy >= threshold;
      const missedIds = answers
        .filter((a) => a.isCorrect !== true)
        .map((a) => a.questionId);

      setState((prev) => {
        const lesson = prev.lessons.find((l) => l.id === lessonId);
        if (!lesson) return prev;

        const draft: StudyAppState = {
          ...prev,
          lessonProgress: { ...prev.lessonProgress },
          mistakes: { ...prev.mistakes },
          dailyLogs: { ...prev.dailyLogs },
          rewardEvents: [...prev.rewardEvents],
          achievements: prev.achievements.map((a) => ({ ...a })),
          weeklyChallenges: [...prev.weeklyChallenges],
        };

        applyAnswersToMistakesAndLogs(draft, answers, 'aula');

        const current: LessonProgress = draft.lessonProgress[lessonId]
          ? {
              ...draft.lessonProgress[lessonId],
              completedStages: [...draft.lessonProgress[lessonId].completedStages],
              completedChapterIds: [...draft.lessonProgress[lessonId].completedChapterIds],
              completedRecallIds: [...draft.lessonProgress[lessonId].completedRecallIds],
              missedQuestionIds: [...draft.lessonProgress[lessonId].missedQuestionIds],
            }
          : {
              lessonId,
              completedStages: [],
              completedChapterIds: [],
              completedRecallIds: [],
              practiceAccuracy: 0,
              practiceAttempts: 0,
              missedQuestionIds: [],
              needsRecovery: false,
              needsReview: false,
            };

        current.practiceAttempts += 1;
        current.practiceAccuracy = Math.max(current.practiceAccuracy, accuracy);
        current.missedQuestionIds = missedIds;
        current.needsRecovery = !passed;

        const targetStage: LessonStageId = isSimuladoStage ? 'simulado' : 'exercicios';
        if (passed && !current.completedStages.includes(targetStage)) {
          current.completedStages.push(targetStage);
        }
        if (isSimuladoStage) {
          current.simuladoScore = answers.reduce((acc, a) => acc + a.scoreDelta, 0);
        }

        // Check full lesson completion
        const allStages = REQUIRED_UNLOCK_STAGES.every((st) =>
          current.completedStages.includes(st)
        );
        if (
          allStages &&
          current.practiceAccuracy >= prev.settings.masteryThreshold &&
          !current.completedAt
        ) {
          current.completedAt = new Date().toISOString();
          const isDemoLesson = lesson.origin === 'demonstracao';
          const log = ensureDailyLog(draft.dailyLogs, todayKey);
          if (!isDemoLesson && !log.completedLessons.includes(lessonId)) {
            log.completedLessons = [...log.completedLessons, lessonId];
          }
          draft.dailyLogs[todayKey] = log;
          applyXpToDraft(
            draft,
            `lesson:${lessonId}`,
            'aula_completa',
            XP_VALUES.aula_completa,
            `Aula completa: ${lesson.title}`,
            isDemoLesson
          );
        }

        draft.lessonProgress[lessonId] = current;
        return draft;
      });

      if (passed) {
        playFeedbackSound('milestone', state.settings.soundEffects);
        pushToast({
          title: `Domínio atingido: ${accuracy}%`,
          description: `Você superou o limiar de ${threshold}% neste bloco.`,
          tone: 'mint',
        });
      } else {
        playFeedbackSound('wrong', state.settings.soundEffects);
        pushToast({
          title: `Aproveitamento de ${accuracy}% (meta: ${threshold}%)`,
          description:
            'Uma trilha de recuperação focada nos seus erros foi liberada abaixo.',
          tone: 'gold',
        });
      }

      return { accuracy, passed, missedIds };
    },
    [
      state.settings.masteryThreshold,
      state.settings.soundEffects,
      todayKey,
      applyAnswersToMistakesAndLogs,
      applyXpToDraft,
      pushToast,
    ]
  );

  const submitExamSession = useCallback(
    (params: {
      mode: ExamSession['mode'];
      answers: ExamAnswerRecord[];
      subjectFilter?: string;
      lessonId?: string;
      isPartialDemo: boolean;
    }): ExamSession => {
      const correctCount = params.answers.filter((a) => a.isCorrect === true).length;
      const wrongCount = params.answers.filter((a) => a.isCorrect === false).length;
      const blankCount = params.answers.filter((a) => a.answer === 'EM_BRANCO').length;
      const netScore = params.answers.reduce((acc, a) => acc + a.scoreDelta, 0);
      const avgTimeSec =
        params.answers.length > 0
          ? Math.round(
              params.answers.reduce((acc, a) => acc + a.responseTimeSec, 0) /
                params.answers.length
            )
          : 0;

      const session: ExamSession = {
        id: `exam-${Date.now()}`,
        mode: params.mode,
        dateKey: todayKey,
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        subjectFilter: params.subjectFilter,
        lessonId: params.lessonId,
        answers: params.answers,
        correctCount,
        wrongCount,
        blankCount,
        netScore,
        avgTimeSec,
        isPartialDemo: params.isPartialDemo,
      };

      let recoveredCount = 0;

      setState((prev) => {
        const draft: StudyAppState = {
          ...prev,
          examSessions: [session, ...prev.examSessions],
          mistakes: { ...prev.mistakes },
          dailyLogs: { ...prev.dailyLogs },
          rewardEvents: [...prev.rewardEvents],
          achievements: prev.achievements.map((a) => ({ ...a })),
          weeklyChallenges: [...prev.weeklyChallenges],
        };

        const { newlyRecovered } = applyAnswersToMistakesAndLogs(
          draft,
          params.answers,
          params.mode
        );
        recoveredCount = newlyRecovered;

        if (params.mode === 'diario' || params.mode === 'completo') {
          applyXpToDraft(
            draft,
            `mock:${todayKey}:${params.mode}`,
            'simulado_diario',
            XP_VALUES.simulado_diario,
            params.mode === 'completo'
              ? 'Simulado completo concluído'
              : 'Simulado diário concluído',
            params.isPartialDemo
          );
        }

        return draft;
      });

      if (netScore > 0) {
        playFeedbackSound('milestone', state.settings.soundEffects);
        launchSubtleConfetti(
          state.settings.celebrationsEnabled,
          state.settings.reducedMotion
        );
      } else {
        playFeedbackSound('correct', state.settings.soundEffects);
      }

      pushToast({
        title: params.isPartialDemo
          ? `Simulado demonstrativo · Saldo: ${netScore >= 0 ? `+${netScore}` : netScore}`
          : `Simulado finalizado · Saldo líquido: ${netScore >= 0 ? `+${netScore}` : netScore}`,
        description: params.isPartialDemo
          ? 'Sessão de demonstração concluída — excluída das estatísticas oficiais.'
          : recoveredCount > 0
          ? `${recoveredCount} erro(s) recuperado(s) do Caderno de Erros (4/4)!`
          : `${correctCount} certas · ${wrongCount} erradas · ${blankCount} em branco`,
        tone: netScore > 0 ? 'mint' : 'lavender',
      });

      return session;
    },
    [
      todayKey,
      applyAnswersToMistakesAndLogs,
      applyXpToDraft,
      pushToast,
      state.settings.soundEffects,
      state.settings.celebrationsEnabled,
      state.settings.reducedMotion,
    ]
  );

  const updateMistakeMetadata = useCallback(
    (questionId: string, updates: { category?: MistakeCategory; notes?: string }) => {
      setState((prev) => {
        const existing = prev.mistakes[questionId];
        if (!existing) return prev;
        return {
          ...prev,
          mistakes: {
            ...prev.mistakes,
            [questionId]: { ...existing, ...updates },
          },
        };
      });
    },
    []
  );

  const reviewFlashcard = useCallback(
    (cardId: string, rating: FlashcardRating) => {
      const baseIntervals = [1, 3, 7, 14];

      setState((prev) => {
        const card = prev.flashcards.find((f) => f.id === cardId);
        if (!card) return prev;

        const isDemoCard = card.origin === 'demonstracao';
        const draft: StudyAppState = {
          ...prev,
          dailyLogs: { ...prev.dailyLogs },
          rewardEvents: [...prev.rewardEvents],
          achievements: prev.achievements.map((a) => ({ ...a })),
          weeklyChallenges: [...prev.weeklyChallenges],
        };

        let nextStep = card.intervalStep;
        if (rating === 'errei') nextStep = 0;
        else if (rating === 'dificil') nextStep = Math.max(0, card.intervalStep);
        else if (rating === 'bom') nextStep = Math.min(3, card.intervalStep + 1);
        else if (rating === 'facil') nextStep = Math.min(3, card.intervalStep + 2);

        const { nextReviewDate, effectiveIntervalDays } = computeSpacedRepetitionNextDate(
          todayKey,
          baseIntervals[nextStep]
        );

        draft.flashcards = prev.flashcards.map((f) =>
          f.id === cardId
            ? {
                ...f,
                intervalStep: nextStep,
                nextReviewDate,
                reviewHistory: [
                  ...f.reviewHistory,
                  { date: todayKey, rating, intervalDays: effectiveIntervalDays },
                ],
              }
            : f
        );

        const log = ensureDailyLog(draft.dailyLogs, todayKey);
        if (isDemoCard || todayKey < STUDY_START_DATE) {
          log.demoStudyMinutes = (log.demoStudyMinutes ?? 0) + 1;
        } else {
          log.flashcardsReviewed += 1;
          log.studyMinutes += 1;
        }
        draft.dailyLogs[todayKey] = log;

        if (!isDemoCard) {
          draft.weeklyChallenges = draft.weeklyChallenges.map((wc) => {
            if (wc.id !== 'wc-02') return wc;
            const next = Math.min(wc.target, wc.progress + 1);
            return { ...wc, progress: next, completed: next >= wc.target };
          });
        }

        applyXpToDraft(
          draft,
          `flashcard:${todayKey}:${cardId}`,
          'flashcard',
          XP_VALUES.flashcard,
          'Revisão de flashcard',
          isDemoCard
        );

        return draft;
      });

      playFeedbackSound(rating === 'errei' ? 'wrong' : 'correct', state.settings.soundEffects);
    },
    [todayKey, applyXpToDraft, state.settings.soundEffects]
  );

  const addFlashcard = useCallback(
    (card: {
      subjectId: string;
      lessonId?: string;
      type: FlashcardType;
      front: string;
      back: string;
      hint?: string;
      tags: string[];
    }) => {
      const initialDueDate =
        todayKey < STUDY_START_DATE ? STUDY_START_DATE : todayKey;
      const newCard: Flashcard = {
        id: `fc-usr-${Date.now()}`,
        subjectId: card.subjectId,
        lessonId: card.lessonId,
        type: card.type,
        front: card.front,
        back: card.back,
        hint: card.hint,
        tags: card.tags.length > 0 ? card.tags : ['Personalizado'],
        origin: 'usuario',
        intervalStep: 0,
        nextReviewDate: initialDueDate,
        easeFactor: 2.5,
        reviewHistory: [],
      };

      setState((prev) => ({
        ...prev,
        flashcards: [newCard, ...prev.flashcards],
      }));

      pushToast({
        title: 'Flashcard oficial adicionado',
        description:
          todayKey < STUDY_START_DATE
            ? 'Agendado automaticamente para a largada oficial em 18 dez.'
            : 'Disponível na fila de repetição espaçada de hoje.',
        tone: 'lavender',
      });
    },
    [todayKey, pushToast]
  );

  const saveEssayDraft = useCallback(
    (
      promptId: string,
      text: string,
      elapsedSec: number,
      selfScores: Record<string, number>
    ) => {
      setState((prev) => {
        const existing = prev.essays[promptId];
        return {
          ...prev,
          essays: {
            ...prev.essays,
            [promptId]: {
              promptId,
              currentText: text,
              elapsedSec,
              lastSavedAt: new Date().toISOString(),
              selfScores,
              revisions: existing?.revisions ?? [],
              completed: existing?.completed ?? false,
            },
          },
        };
      });
    },
    []
  );

  const submitEssayRevision = useCallback(
    (
      promptId: string,
      text: string,
      elapsedSec: number,
      selfScores: Record<string, number>,
      aiFeedback?: { text: string; disclaimer: string }
    ) => {
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const chars = text.length;

      setState((prev) => {
        const draft: StudyAppState = {
          ...prev,
          essays: { ...prev.essays },
          dailyLogs: { ...prev.dailyLogs },
          rewardEvents: [...prev.rewardEvents],
          achievements: prev.achievements.map((a) => ({ ...a })),
          weeklyChallenges: [...prev.weeklyChallenges],
        };

        const existing = prev.essays[promptId];
        const newRevision = {
          id: `rev-${Date.now()}`,
          savedAt: new Date().toISOString(),
          text,
          wordCount: words,
          charCount: chars,
          durationSec: elapsedSec,
          selfScores,
          aiFeedback: aiFeedback?.text,
          aiDisclaimer: aiFeedback?.disclaimer,
        };

        draft.essays[promptId] = {
          promptId,
          currentText: text,
          elapsedSec,
          lastSavedAt: newRevision.savedAt,
          selfScores,
          revisions: [newRevision, ...(existing?.revisions ?? [])],
          completed: true,
        };

        const promptObj = prev.writingPrompts.find((p) => p.id === promptId);
        const isDemoPrompt = promptObj?.origin === 'demonstracao';
        const log = ensureDailyLog(draft.dailyLogs, todayKey);
        const durationMin = Math.max(5, Math.round(elapsedSec / 60));

        if (isDemoPrompt || todayKey < STUDY_START_DATE) {
          log.demoStudyMinutes = (log.demoStudyMinutes ?? 0) + durationMin;
        } else {
          log.writtenExercisesCompleted += 1;
          log.studyMinutes += durationMin;
        }
        draft.dailyLogs[todayKey] = log;

        if (!isDemoPrompt) {
          draft.weeklyChallenges = draft.weeklyChallenges.map((wc) => {
            if (wc.id !== 'wc-03') return wc;
            const next = Math.min(wc.target, wc.progress + 1);
            return { ...wc, progress: next, completed: next >= wc.target };
          });
        }

        applyXpToDraft(
          draft,
          `essay:${todayKey}:${promptId}`,
          'discursiva',
          XP_VALUES.discursiva,
          'Exercício discursivo concluído',
          isDemoPrompt
        );

        return draft;
      });

      const promptObj = state.writingPrompts.find((p) => p.id === promptId);
      const isDemoPrompt = promptObj?.origin === 'demonstracao';
      playFeedbackSound('milestone', state.settings.soundEffects);
      launchSubtleConfetti(
        state.settings.celebrationsEnabled,
        state.settings.reducedMotion
      );
      pushToast({
        title: isDemoPrompt
          ? 'Discursiva demonstrativa salva'
          : `Discursiva registrada · +${XP_VALUES.discursiva} XP`,
        description: isDemoPrompt
          ? `${words} palavras salvas (atividade demonstrativa excluída das métricas oficiais).`
          : `${words} palavras salvas no histórico de revisões.`,
        tone: 'mint',
      });
    },
    [
      todayKey,
      applyXpToDraft,
      pushToast,
      state.settings.soundEffects,
      state.settings.celebrationsEnabled,
      state.settings.reducedMotion,
    ]
  );

  const uploadLocalPdf = useCallback(
    async (params: {
      file: File;
      subjectId: string;
      title: string;
      pageReference: string;
      notes: string;
      documentCategory?: DocumentCategory;
    }): Promise<string> => {
      const id = `doc-local-${Date.now()}`;
      await savePdfBlob(id, params.file);
      const doc: LibraryDocument = {
        id,
        title: params.title.trim() || params.file.name,
        fileName: params.file.name,
        subjectId: params.subjectId,
        sourceType: 'upload_local',
        importStatus: 'local_salvo',
        processingStatus: 'enviado_local',
        pipelineStage: 'documento_identificado',
        pageReference: params.pageReference.trim() || 'Páginas a verificar na extração',
        fileSizeBytes: params.file.size,
        uploadedAt: todayKey,
        notes: params.notes.trim(),
        hasLocalBlob: true,
        origin: 'usuario',
        documentCategory: params.documentCategory ?? 'material_curso',
        syncState: 'local',
        folderPath: 'Upload Local (Offline)',
        generatedLessonIds: [],
      };

      setState((prev) => ({
        ...prev,
        libraryDocuments: [doc, ...prev.libraryDocuments],
      }));

      pushToast({
        title: 'PDF salvo na Biblioteca local',
        description: `${doc.title} armazenado em IndexedDB. Pronto para extração de páginas.`,
        tone: 'mint',
      });
      return id;
    },
    [todayKey, pushToast]
  );

  const updateLibraryDocument = useCallback(
    (id: string, updates: Partial<LibraryDocument>) => {
      setState((prev) => ({
        ...prev,
        libraryDocuments: prev.libraryDocuments.map((d) =>
          d.id === id ? { ...d, ...updates } : d
        ),
      }));
    },
    []
  );

  const removeLibraryDocument = useCallback(
    async (id: string) => {
      await deletePdfBlob(id);
      await deleteExtractedDocument(id);
      const token = getDriveAccessToken();
      if (token && !state.settings.offlineMode) {
        await deleteExtractedFromDriveCloud(token, id);
      }
      setState((prev) => ({
        ...prev,
        libraryDocuments: prev.libraryDocuments.filter((d) => d.id !== id),
        processingQueue: (prev.processingQueue ?? []).filter((j) => j.documentId !== id),
      }));
      void refreshCacheStats();
      pushToast({
        title: 'Documento removido da Biblioteca',
        tone: 'lavender',
      });
    },
    [pushToast, refreshCacheStats, state.settings.offlineMode]
  );

  // =========================================================================
  // PHASE 2: GOOGLE DRIVE SYNC & 10-STAGE PROCESSING QUEUE ACTIONS
  // =========================================================================

  const upsertProcessingJob = useCallback(
    (job: DocumentProcessingJob) => {
      setState((prev) => {
        const list = prev.processingQueue ?? [];
        const exists = list.some((j) => j.id === job.id);
        return {
          ...prev,
          processingQueue: exists
            ? list.map((j) => (j.id === job.id ? job : j))
            : [job, ...list].slice(0, 60),
        };
      });
    },
    []
  );

  const syncGoogleDriveFolder = useCallback(
    async (overrideToken?: string, overrideEmail?: string) => {
      let token = overrideToken ?? getDriveAccessToken();
      if (!token) {
        token = await trySilentDriveTokenRefresh();
      }
      if (!token) {
        setDriveConnected(false);
        setDriveAuthError(
          'Clique em "Sincronizar Drive" para renovar o acesso à pasta autorizada.'
        );
        return;
      }

      setDriveSyncing(true);
      setDriveAuthError(null);
      const accountEmail =
        overrideEmail ?? driveUser?.email ?? state.settings.driveConnectedEmail ?? 'Conta conectada';

      try {
        const payload = await scanAuthorizedDriveFolderDirect(
          token,
          AUTHORIZED_DRIVE_FOLDER_ID
        );

        const scannedFiles = Array.isArray(payload.files) ? payload.files : [];
        const scannedAt = payload.scannedAt || new Date().toISOString();
        const incomingById = new Map(scannedFiles.map((f) => [f.driveFileId, f]));

        let addedCount = 0;
        let modifiedCount = 0;
        let removedCount = 0;
        let unchangedCount = 0;
        let affectedLessonsCount = 0;

        setState((prev) => {
          // Preserve all local uploads & previously synced Drive items; retire placeholder ref if Drive files found
          const existingDocs = prev.libraryDocuments.filter(
            (d) =>
              !(
                scannedFiles.length > 0 &&
                d.sourceType === 'google_drive_referencia'
              )
          );

          const existingDriveById = new Map(
            existingDocs
              .filter((d) => d.sourceType === 'google_drive' && d.driveFileId)
              .map((d) => [d.driveFileId!, d])
          );

          const changedOrRemovedDocIds = new Set<string>();
          const updatedDocs: LibraryDocument[] = [];

          // 1. Keep local uploads untouched
          for (const doc of existingDocs) {
            if (doc.sourceType !== 'google_drive') {
              updatedDocs.push(doc);
            }
          }

          // 2. Process incoming Drive files (new, modified, unchanged)
          for (const remote of scannedFiles) {
            const existing = existingDriveById.get(remote.driveFileId);
            if (!existing) {
              addedCount += 1;
              updatedDocs.push({
                id: `doc-drive-${remote.driveFileId}`,
                title: remote.title,
                fileName: remote.fileName,
                subjectId: remote.subjectId,
                sourceType: 'google_drive',
                importStatus: 'drive_sincronizado',
                processingStatus: 'indexado_metadados',
                pipelineStage: 'documento_identificado',
                pageReference: 'Páginas verificadas após extração',
                fileSizeBytes: remote.fileSizeBytes,
                uploadedAt: todayKey,
                notes: `Sincronizado somente leitura de: ${remote.folderPath}`,
                hasLocalBlob: false,
                origin: 'usuario',
                driveFileId: remote.driveFileId,
                driveModifiedTime: remote.driveModifiedTime,
                driveMd5Checksum: remote.driveMd5Checksum,
                driveWebViewLink: remote.driveWebViewLink,
                mimeType: remote.mimeType,
                folderPath: remote.folderPath,
                folderPriorityNumber: remote.folderPriorityNumber,
                documentCategory: remote.documentCategory,
                syncState: 'novo',
                lastSyncedAt: scannedAt,
                generatedLessonIds: [],
              });
            } else {
              const checksumChanged =
                Boolean(remote.driveMd5Checksum && existing.driveMd5Checksum) &&
                remote.driveMd5Checksum !== existing.driveMd5Checksum;
              const modifiedTimeChanged =
                Boolean(remote.driveModifiedTime && existing.driveModifiedTime) &&
                remote.driveModifiedTime !== existing.driveModifiedTime;

              if (checksumChanged || modifiedTimeChanged) {
                modifiedCount += 1;
                changedOrRemovedDocIds.add(existing.id);
                updatedDocs.push({
                  ...existing,
                  title: remote.title,
                  fileName: remote.fileName,
                  subjectId: existing.subjectId || remote.subjectId,
                  fileSizeBytes: remote.fileSizeBytes,
                  driveModifiedTime: remote.driveModifiedTime,
                  driveMd5Checksum: remote.driveMd5Checksum,
                  driveWebViewLink: remote.driveWebViewLink,
                  folderPath: remote.folderPath,
                  folderPriorityNumber: remote.folderPriorityNumber,
                  documentCategory: remote.documentCategory,
                  importStatus: 'drive_modificado',
                  syncState: 'modificado',
                  lastSyncedAt: scannedAt,
                  needsReaudit: true,
                });
              } else {
                unchangedCount += 1;
                updatedDocs.push({
                  ...existing,
                  folderPath: remote.folderPath,
                  driveWebViewLink: remote.driveWebViewLink,
                  documentCategory: existing.documentCategory ?? remote.documentCategory,
                  importStatus: 'drive_sincronizado',
                  syncState: 'sincronizado',
                  lastSyncedAt: scannedAt,
                });
              }
            }
          }

          // 3. Detect removed Drive files (soft flag only — never delete generated lessons/progress!)
          for (const existing of existingDocs) {
            if (
              existing.sourceType === 'google_drive' &&
              existing.driveFileId &&
              !incomingById.has(existing.driveFileId)
            ) {
              removedCount += 1;
              changedOrRemovedDocIds.add(existing.id);
              updatedDocs.push({
                ...existing,
                importStatus: 'drive_removido',
                syncState: 'removido_origem',
                lastSyncedAt: scannedAt,
                needsReaudit: true,
              });
            }
          }

          // 4. Flag affected lessons & audit items for renewed auditing while preserving all study progress
          const nextLessons = prev.lessons.map((lesson) => {
            if (lesson.sourceDocumentId && changedOrRemovedDocIds.has(lesson.sourceDocumentId)) {
              affectedLessonsCount += 1;
              return {
                ...lesson,
                needsReaudit: true,
                reauditReason:
                  'O documento-fonte no Google Drive foi modificado ou removido na última sincronização. Seu progresso foi preservado — revise e reaudite esta aula.',
              };
            }
            return lesson;
          });

          const nextLessonProgress = { ...prev.lessonProgress };
          for (const lesson of nextLessons) {
            if (lesson.needsReaudit && nextLessonProgress[lesson.id]) {
              nextLessonProgress[lesson.id] = {
                ...nextLessonProgress[lesson.id],
                needsReview: true,
              };
            }
          }

          const nextAuditItems = prev.auditItems.map((item) => {
            if (item.sourceDocumentId && changedOrRemovedDocIds.has(item.sourceDocumentId)) {
              return {
                ...item,
                coverageStatus: 'Aguardando auditoria' as AuditStatus,
                needsReaudit: true,
                notes: `${item.notes ? `${item.notes} · ` : ''}Fonte alterada no Drive em ${todayKey} — nova auditoria necessária.`,
              };
            }
            return item;
          });

          const syncLog: DriveSyncLogEntry = {
            id: `sync-${Date.now()}`,
            timestamp: scannedAt,
            accountEmail,
            folderId: AUTHORIZED_DRIVE_FOLDER_ID,
            totalScanned: scannedFiles.length,
            addedCount,
            modifiedCount,
            removedCount,
            unchangedCount,
            status: 'sucesso',
            message:
              scannedFiles.length === 0
                ? 'Pasta acessada com sucesso, mas nenhum PDF ou documento de estudo foi encontrado.'
                : `${scannedFiles.length} documento(s) verificado(s): ${addedCount} novo(s), ${modifiedCount} modificado(s), ${removedCount} removido(s).`,
          };

          return {
            ...prev,
            settings: {
              ...prev.settings,
              driveAuthorized: true,
              driveConnectedEmail: accountEmail,
            },
            libraryDocuments: updatedDocs,
            lessons: nextLessons,
            lessonProgress: nextLessonProgress,
            auditItems: nextAuditItems,
            driveSyncHistory: [syncLog, ...(prev.driveSyncHistory ?? [])].slice(0, 25),
          };
        });

        pushToast({
          title: 'Sincronização Google Drive concluída',
          description:
            affectedLessonsCount > 0
              ? `${scannedFiles.length} arquivo(s) lido(s) · ${affectedLessonsCount} aula(s) marcada(s) para nova auditoria.`
              : `${scannedFiles.length} arquivo(s) lido(s) · ${addedCount} novo(s), ${modifiedCount} alterado(s).`,
          tone: 'mint',
        });
      } catch (err) {
        console.error('Erro na sincronização Google Drive:', err);
        if (err instanceof DriveApiError && err.status === 401) {
          clearCachedDriveToken();
          setDriveConnected(false);
          setDriveAuthError(err.message);
        } else {
          const errMsg =
            err instanceof Error
              ? err.message
              : 'Erro de conexão ao sincronizar a pasta do Google Drive.';
          setDriveAuthError(errMsg);
          const failLog: DriveSyncLogEntry = {
            id: `sync-${Date.now()}`,
            timestamp: new Date().toISOString(),
            accountEmail,
            folderId: AUTHORIZED_DRIVE_FOLDER_ID,
            totalScanned: 0,
            addedCount: 0,
            modifiedCount: 0,
            removedCount: 0,
            unchangedCount: 0,
            status: 'erro',
            message: errMsg,
          };
          setState((prev) => ({
            ...prev,
            driveSyncHistory: [failLog, ...(prev.driveSyncHistory ?? [])].slice(0, 25),
          }));
        }
      } finally {
        setDriveSyncing(false);
      }
    },
    [driveUser?.email, state.settings.driveConnectedEmail, todayKey, pushToast]
  );

  const connectDriveAccount = useCallback(async () => {
    setDriveAuthLoading(true);
    setDriveAuthError(null);
    try {
      const { user, accessToken } = await connectGoogleDrive();
      silentAutoSyncedRef.current = true;
      firestoreHydratedUidRef.current = user.uid;
      setDriveUser(user);
      setDriveRememberedEmail(user.email);
      setIsSessionAuthorized(true);
      setDriveConnected(Boolean(accessToken));
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          driveAuthorized: true,
          driveAutoSyncOnOpen: true,
          driveCloudCacheEnabled: true,
          offlineMode: false,
          driveConnectedEmail: user.email ?? undefined,
        },
      }));

      // 1. Primary restore from unified Firebase Firestore database (instant across Mac, iMac, iPhone & iPad!)
      setCloudSyncStatus('syncing');
      let hasPreparedLessonsFromFirestore = false;
      let mergedSnapshot = latestStateRef.current;

      try {
        const fsResult = await loadFullStateFromFirestore(user.uid);
        firestoreHashesRef.current = fsResult.hashes;
        if (fsResult.hashes.profileExists) {
          setFirestoreLiveReady(true);
        }

        if (fsResult.found && fsResult.state) {
          const { merged: rawMerged, shouldPushMergedBack: localAhead } =
            mergeCloudAndLocalState(mergedSnapshot, fsResult.state);
          const merged = ensureDec18ProtectedAndUnlocked(rawMerged);
          mergedSnapshot = {
            ...merged,
            settings: {
              ...merged.settings,
              driveAuthorized: true,
              driveAutoSyncOnOpen: true,
              driveCloudCacheEnabled: true,
              offlineMode: false,
              freeLessonAccess: true,
              driveConnectedEmail: user.email ?? merged.settings.driveConnectedEmail,
            },
            offlineSubjectPacks: mergedSnapshot.offlineSubjectPacks ?? {},
          };
          hasPreparedLessonsFromFirestore = mergedSnapshot.lessons.some(
            (l) => l.origin !== 'demonstracao'
          );
          if (!localAhead) {
            skipNextCloudPushRef.current = true;
          }
          cloudHydratedRef.current = true;
          setState(mergedSnapshot);
          if (localAhead) {
            const savedAt = await pushStateToFirestoreCloud(mergedSnapshot, {
              uid: user.uid,
              email: user.email,
            });
            if (savedAt) setLastCloudSyncAt(savedAt);
          } else {
            setLastCloudSyncAt(fsResult.savedAt ?? new Date().toISOString());
          }
        }

        // 2. If Drive token was also granted, seamlessly merge any legacy Drive backup into Firestore
        if (accessToken) {
          const driveResult = await loadStateFromDriveCloud(accessToken).catch(() => ({
            found: false,
            state: null,
            modifiedTime: undefined,
          }));

          if (driveResult.found && driveResult.state) {
            const { merged: rawMerged, shouldPushMergedBack: localOrFsAhead } =
              mergeCloudAndLocalState(mergedSnapshot, driveResult.state);
            const merged = ensureDec18ProtectedAndUnlocked(rawMerged);
            mergedSnapshot = {
              ...merged,
              settings: {
                ...merged.settings,
                driveAuthorized: true,
                driveAutoSyncOnOpen: true,
                driveCloudCacheEnabled: true,
                offlineMode: false,
                freeLessonAccess: true,
                driveConnectedEmail: user.email ?? merged.settings.driveConnectedEmail,
              },
              offlineSubjectPacks: mergedSnapshot.offlineSubjectPacks ?? {},
            };
            cloudHydratedRef.current = true;
            setState(mergedSnapshot);
            // Always persist merged legacy Drive lessons & progress into Firestore so iPhone/iPad have them immediately!
            const fsSavedAt = await pushStateToFirestoreCloud(mergedSnapshot, {
              uid: user.uid,
              email: user.email,
            });
            if (fsSavedAt) setLastCloudSyncAt(fsSavedAt);
            if (localOrFsAhead) {
              void saveStateToDriveCloud(accessToken, mergedSnapshot).catch(() => undefined);
            }
            hasPreparedLessonsFromFirestore = mergedSnapshot.lessons.some(
              (l) => l.origin !== 'demonstracao'
            );
          } else if (!fsResult.found) {
            cloudHydratedRef.current = true;
            const fsSavedAt = await pushStateToFirestoreCloud(mergedSnapshot, {
              uid: user.uid,
              email: user.email,
            });
            void saveStateToDriveCloud(accessToken, mergedSnapshot).catch(() => undefined);
            if (fsSavedAt) setLastCloudSyncAt(fsSavedAt);
          }

          const status = await fetchDriveCloudCacheStatus(accessToken).catch(() => null);
          if (status) setDriveCloudCacheStats(status);
        } else if (!fsResult.found) {
          cloudHydratedRef.current = true;
          const hasMeaningfulData =
            mergedSnapshot.xp > 0 ||
            mergedSnapshot.lessons.some((l) => l.origin !== 'demonstracao') ||
            mergedSnapshot.libraryDocuments.length > 0;
          if (hasMeaningfulData) {
            const fsSavedAt = await pushStateToFirestoreCloud(mergedSnapshot, {
              uid: user.uid,
              email: user.email,
            });
            if (fsSavedAt) setLastCloudSyncAt(fsSavedAt);
          }
        }

        cloudHydratedRef.current = true;
        hasPendingCloudDirtyRef.current = false;
        setCloudSyncStatus('synced');

        pushToast({
          title: 'Conta conectada · Estudos sincronizados',
          description: hasPreparedLessonsFromFirestore
            ? 'Todas as suas aulas prontas, textos do Prof. Caio, grifos e progresso já estão carregados.'
            : 'Sessão conectada na nuvem unificada. Qualquer progresso será sincronizado em tempo real em todos os aparelhos.',
          tone: 'mint',
        });
      } catch (syncErr) {
        cloudHydratedRef.current = true;
        console.error('Erro na sincronização inicial da nuvem:', syncErr);
        setCloudSyncStatus('error');
      }

      // 3. Only scan Drive folder silently if Drive token is present AND not yet scanned this session
      if (accessToken && !folderScannedThisSessionRef.current && !hasPreparedLessonsFromFirestore) {
        folderScannedThisSessionRef.current = true;
        await syncGoogleDriveFolder(accessToken, user.email ?? undefined);
      } else if (accessToken && !folderScannedThisSessionRef.current) {
        // Already loaded all prepared lessons from Firestore — check Drive silently in background without blocking!
        folderScannedThisSessionRef.current = true;
        void syncGoogleDriveFolder(accessToken, user.email ?? undefined);
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Autorização cancelada ou bloqueada pelo navegador. Permita pop-ups e tente novamente.';
      setDriveAuthError(message);
      pushToast({
        title: 'Conexão Google não concluída',
        description: 'Verifique se os pop-ups estão liberados e tente novamente.',
        tone: 'gold',
      });
    } finally {
      setDriveAuthLoading(false);
    }
  }, [pushToast, syncGoogleDriveFolder, pushStateToFirestoreCloud]);

  // Automatic silent background sync once per session when GIS renews the Drive token:
  // Migrates any legacy Drive backup into Firestore and checks for new Drive PDFs quietly.
  useEffect(() => {
    if (!driveConnected || offlineMode || silentAutoSyncedRef.current) {
      return;
    }
    const token = getDriveAccessToken();
    if (!token) return;

    silentAutoSyncedRef.current = true;
    let cancelled = false;

    void (async () => {
      try {
        const cloudResult = await loadStateFromDriveCloud(token);
        if (!cancelled && cloudResult.found && cloudResult.state) {
          const remoteState = cloudResult.state;
          const localSnapshot = latestStateRef.current;
          const { merged: rawMerged, shouldPushMergedBack: localAhead } =
            mergeCloudAndLocalState(localSnapshot, remoteState);
          const merged = ensureDec18ProtectedAndUnlocked(rawMerged);
          const finalMerged: StudyAppState = {
            ...merged,
            settings: {
              ...merged.settings,
              driveAuthorized: true,
              driveAutoSyncOnOpen: true,
              driveCloudCacheEnabled: true,
              offlineMode: false,
              freeLessonAccess: true,
              driveConnectedEmail: driveUser?.email ?? merged.settings.driveConnectedEmail,
            },
            offlineSubjectPacks: localSnapshot.offlineSubjectPacks ?? {},
          };

          cloudHydratedRef.current = true;
          setState(finalMerged);
          const fsSavedAt = await pushStateToFirestoreCloud(finalMerged);
          if (fsSavedAt && !cancelled) setLastCloudSyncAt(fsSavedAt);

          if (localAhead) {
            void saveStateToDriveCloud(token, finalMerged).catch(() => undefined);
          }
        }

        const status = await fetchDriveCloudCacheStatus(token).catch(() => null);
        if (!cancelled && status) {
          setDriveCloudCacheStats(status);
        }
      } catch {
        // Non-fatal: Firestore remains the primary live sync source
      }

      if (
        !cancelled &&
        !folderScannedThisSessionRef.current &&
        latestStateRef.current.settings.driveAutoSyncOnOpen !== false
      ) {
        folderScannedThisSessionRef.current = true;
        await syncGoogleDriveFolder(token, driveUser?.email ?? undefined);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [driveConnected, driveUser?.email, offlineMode, syncGoogleDriveFolder, pushStateToFirestoreCloud]);

  const disconnectDriveAccount = useCallback(async () => {
    await disconnectGoogleDrive();
    clearDriveCloudCacheIds();
    setDriveUser(null);
    setDriveRememberedEmail(null);
    setIsSessionAuthorized(false);
    setDriveConnected(false);
    setFirestoreLiveReady(false);
    firestoreHydratedUidRef.current = null;
    firestoreHashesRef.current = createEmptyFirestoreSyncHashes();
    cloudHydratedRef.current = false;
    silentAutoSyncedRef.current = false;
    folderScannedThisSessionRef.current = false;
    setDriveAuthError(null);
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        driveAuthorized: false,
      },
    }));
    pushToast({
      title: 'Conta desconectada',
      description:
        'Sessão encerrada neste aparelho. Todos os seus dados seguem salvos no banco de dados na nuvem.',
      tone: 'lavender',
    });
  }, [pushToast]);

  const loadExtractedDocumentSmart = useCallback(
    async (documentId: string): Promise<ExtractedDocumentPayload | null> => {
      // 1. Check local IndexedDB first (instant for explicitly downloaded offline subjects or local uploads)
      const localPayload = await getExtractedDocument<ExtractedDocumentPayload>(documentId);
      if (localPayload) return localPayload;

      // 2. Otherwise fetch from Google Drive cloud cache folder (zero PC disk space used)
      if (!state.settings.offlineMode) {
        const token = getDriveAccessToken();
        if (token) {
          const cloudPayload = await loadExtractedFromDriveCloud<ExtractedDocumentPayload>(
            token,
            documentId
          );
          if (cloudPayload) return cloudPayload;
        }
      }
      return null;
    },
    [state.settings.offlineMode]
  );

  const extractDocumentContent = useCallback(
    async (documentId: string): Promise<ExtractedDocumentPayload | null> => {
      const doc = state.libraryDocuments.find((d) => d.id === documentId);
      if (!doc) return null;

      const jobId = `job-${documentId}`;
      const nowIso = new Date().toISOString();

      const updateJobStage = (
        stage: ProcessingPipelineStage,
        status: DocumentProcessingJob['status'],
        extra: Partial<DocumentProcessingJob> = {}
      ) => {
        upsertProcessingJob({
          id: jobId,
          documentId: doc.id,
          documentTitle: doc.title,
          subjectId: doc.subjectId,
          stage,
          status,
          selectionMode: extra.selectionMode ?? 'paginas',
          selectedChapterIds: extra.selectedChapterIds ?? [],
          pageStart: extra.pageStart ?? 1,
          pageEnd: extra.pageEnd ?? doc.pageCount ?? 1,
          estimatedInputTokens: extra.estimatedInputTokens ?? 0,
          actualTokensUsed: extra.actualTokensUsed ?? 0,
          aiRequestsConsumed: extra.aiRequestsConsumed ?? 0,
          warnings: extra.warnings ?? [],
          errorMessage: extra.errorMessage,
          createdAt: nowIso,
          updatedAt: new Date().toISOString(),
        });
      };

      updateJobStage('extracao_conteudo', 'em_andamento');
      updateLibraryDocument(doc.id, {
        pipelineStage: 'extracao_conteudo',
        processingStatus: 'indexado_metadados',
      });

      try {
        let pdfBuffer: ArrayBuffer | null = null;

        if (doc.sourceType === 'google_drive' && doc.driveFileId) {
          // Check offline downloaded buffer first, otherwise stream directly from Google Drive API v3
          pdfBuffer = await getPdfArrayBuffer(doc.id);
          if (!pdfBuffer) {
            let token = getDriveAccessToken();
            if (!token) {
              token = await trySilentDriveTokenRefresh();
            }
            if (!token) {
              setDriveConnected(false);
              throw new Error(
                'Clique em "Sincronizar Drive" no cabeçalho para baixar e extrair o conteúdo deste PDF.'
              );
            }
            try {
              pdfBuffer = await fetchDrivePdfArrayBufferDirect(
                token,
                doc.driveFileId,
                doc.mimeType ?? 'application/pdf'
              );
            } catch (err) {
              if (err instanceof DriveApiError && err.status === 401) {
                clearCachedDriveToken();
                setDriveConnected(false);
              }
              throw err;
            }
          }
        } else if (doc.sourceType === 'upload_local') {
          pdfBuffer = await getPdfArrayBuffer(doc.id);
          if (!pdfBuffer) {
            throw new Error(
              'O arquivo PDF local não foi encontrado no armazenamento deste navegador.'
            );
          }
        } else {
          throw new Error(
            'Conecte o Google Drive ou envie um PDF local para extrair o conteúdo real.'
          );
        }

        // Extract text, SHA-256 fingerprint, scanned warnings, and chapters directly in the browser via PDF.js
        const extractedPayload = await extractPdfInBrowser(
          pdfBuffer,
          doc.id,
          doc.fileName
        );

        // Save extracted pages directly into Google Drive cloud cache when online (keeping PC clean!)
        // Only save locally in IndexedDB if offline or if Google Drive is not connected yet.
        const activeDriveToken = getDriveAccessToken();
        if (
          activeDriveToken &&
          !state.settings.offlineMode &&
          state.settings.driveCloudCacheEnabled !== false
        ) {
          try {
            await saveExtractedToDriveCloud(activeDriveToken, doc.id, extractedPayload);
            // If this subject is already downloaded offline, also mirror locally for offline study
            if (state.offlineSubjectPacks?.[doc.subjectId]) {
              await saveExtractedDocument(extractedPayload);
            }
          } catch {
            // Safe fallback if Drive write scope was not yet re-authorized in current session
            await saveExtractedDocument(extractedPayload);
          }
        } else {
          await saveExtractedDocument(extractedPayload);
        }
        void refreshCacheStats();

        updateJobStage('mapeamento_capitulos', 'em_andamento', {
          pageStart: 1,
          pageEnd: extractedPayload.totalPages,
          warnings: extractedPayload.extractionWarnings,
        });

        // Advance cleanly to syllabus mapping stage (no Gemini spent yet!)
        updateLibraryDocument(doc.id, {
          pageCount: extractedPayload.totalPages,
          pageReference: `pp. 1–${extractedPayload.totalPages} (${extractedPayload.totalPages} págs. verificadas)`,
          fingerprintSha256: extractedPayload.sha256Fingerprint,
          scannedPages: extractedPayload.scannedPages,
          extractionWarnings: extractedPayload.extractionWarnings,
          detectedChapters: extractedPayload.chapters,
          pipelineStage: 'mapeamento_edital',
          processingStatus: 'processado_parcial',
        });

        // Register traceable syllabus audit entry if none exists yet for this document
        setState((prev) => {
          const alreadyAudited = prev.auditItems.some((a) => a.sourceDocumentId === doc.id);
          if (alreadyAudited) return prev;
          const newAudit: SyllabusAuditItem = {
            id: `aud-doc-${doc.id}`,
            syllabusCode: `DOC-${String(prev.auditItems.length + 1).padStart(2, '0')}`,
            syllabusItem: doc.title,
            subjectId: doc.subjectId,
            sourceDocumentId: doc.id,
            sourceDocumentName: doc.fileName,
            sourcePageRange: `pp. 1–${extractedPayload.totalPages}`,
            lessonLabel: 'Aguardando seleção de capítulos/páginas para geração de aula',
            relatedQuestionCount: 0,
            reviewStatus: 'Não revisado',
            coverageStatus: 'Material identificado',
            origin: 'usuario',
            notes:
              extractedPayload.scannedPages.length > 0
                ? `${extractedPayload.chapters.length} capítulo(s)/bloco(s) mapeado(s). Atenção: ${extractedPayload.scannedPages.length} página(s) parecem digitalizadas.`
                : `${extractedPayload.chapters.length} capítulo(s)/bloco(s) mapeado(s) sem truncamento.`,
          };
          return {
            ...prev,
            auditItems: [newAudit, ...prev.auditItems],
          };
        });

        updateJobStage('mapeamento_edital', 'pausado', {
          pageStart: 1,
          pageEnd: Math.min(extractedPayload.totalPages, 15),
          warnings: extractedPayload.extractionWarnings,
        });

        pushToast({
          title: `Extração concluída · ${extractedPayload.totalPages} página(s)`,
          description:
            extractedPayload.scannedPages.length > 0
              ? `${extractedPayload.chapters.length} bloco(s) mapeado(s). ${extractedPayload.scannedPages.length} pág(s) sinalizada(s) para OCR.`
              : `${extractedPayload.chapters.length} capítulo(s)/bloco(s) mapeado(s) com 0 chamadas ao Gemini.`,
          tone: extractedPayload.scannedPages.length > 0 ? 'gold' : 'mint',
        });

        return extractedPayload;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Falha desconhecida ao extrair documento.';
        updateJobStage('extracao_conteudo', 'erro', {
          errorMessage: message,
        });
        pushToast({
          title: 'Falha na extração do PDF',
          description: message,
          tone: 'pink',
        });
        return null;
      }
    },
    [state.libraryDocuments, upsertProcessingJob, updateLibraryDocument, pushToast]
  );

  const generateLessonFromDocument = useCallback(
    async (params: {
      documentId: string;
      selectionMode: 'completo' | 'capitulos' | 'paginas';
      selectedChapterIds: string[];
      pageStart: number;
      pageEnd: number;
      preferLocal?: boolean;
      extractedOverride?: ExtractedDocumentPayload;
      silentToast?: boolean;
    }): Promise<{ lessonId: string; cached: boolean } | null> => {
      const doc = state.libraryDocuments.find((d) => d.id === params.documentId);
      if (!doc) return null;

      const extracted = params.extractedOverride ?? (await loadExtractedDocumentSmart(doc.id));
      if (!extracted) {
        if (!params.silentToast) {
          pushToast({
            title: 'Extraia o PDF antes de gerar a aula',
            description: 'Execute primeiro a etapa de extração de conteúdo para mapear as páginas.',
            tone: 'gold',
          });
        }
        return null;
      }

      let selectedPages = extracted.pages;
      let effectiveStart = 1;
      let effectiveEnd = extracted.totalPages;

      if (params.selectionMode === 'capitulos' && params.selectedChapterIds.length > 0) {
        const chosenChapters = extracted.chapters.filter((c) =>
          params.selectedChapterIds.includes(c.id)
        );
        const pageSet = new Set<number>();
        for (const ch of chosenChapters) {
          for (let p = ch.startPage; p <= ch.endPage; p++) pageSet.add(p);
        }
        selectedPages = extracted.pages.filter((p) => pageSet.has(p.pageNumber));
        if (selectedPages.length > 0) {
          effectiveStart = selectedPages[0].pageNumber;
          effectiveEnd = selectedPages[selectedPages.length - 1].pageNumber;
        }
      } else if (params.selectionMode === 'paginas') {
        effectiveStart = Math.max(1, Math.min(extracted.totalPages, params.pageStart));
        effectiveEnd = Math.max(effectiveStart, Math.min(extracted.totalPages, params.pageEnd));
        selectedPages = extracted.pages.filter(
          (p) => p.pageNumber >= effectiveStart && p.pageNumber <= effectiveEnd
        );
      }

      const totalChars = selectedPages.reduce((acc, p) => acc + p.charCount, 0);
      const estimatedInputTokens = Math.ceil(totalChars / 4);
      const jobId = `job-${doc.id}`;
      const nowIso = new Date().toISOString();

      const setJobState = (
        stage: ProcessingPipelineStage,
        status: DocumentProcessingJob['status'],
        extra: Partial<DocumentProcessingJob> = {}
      ) => {
        upsertProcessingJob({
          id: jobId,
          documentId: doc.id,
          documentTitle: doc.title,
          subjectId: doc.subjectId,
          stage,
          status,
          selectionMode: params.selectionMode,
          selectedChapterIds: params.selectedChapterIds,
          pageStart: effectiveStart,
          pageEnd: effectiveEnd,
          estimatedInputTokens,
          actualTokensUsed: extra.actualTokensUsed ?? 0,
          aiRequestsConsumed: extra.aiRequestsConsumed ?? 0,
          generatedLessonId: extra.generatedLessonId,
          warnings: extra.warnings ?? extracted.extractionWarnings,
          errorMessage: extra.errorMessage,
          createdAt: nowIso,
          updatedAt: new Date().toISOString(),
        });
      };

      setJobState('geracao_aula', 'em_andamento');
      updateLibraryDocument(doc.id, { pipelineStage: 'geracao_aula' });

      const subject = state.subjects.find((s) => s.id === doc.subjectId);

      try {
        const usedToday =
          state.settings.aiLastUsageDate === todayKey ? state.settings.aiRequestsUsedToday : 0;
        const canTryAiServer =
          !params.preferLocal &&
          state.settings.aiEnabled &&
          !state.settings.offlineMode &&
          usedToday < state.settings.aiDailyRequestLimit &&
          totalChars <= 58000;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let payload: any = {};
        if (canTryAiServer) {
          try {
            const resp = await fetch('/api/ai/process-lesson', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                documentId: doc.id,
                fileName: doc.fileName,
                subjectId: doc.subjectId,
                subjectName: subject?.name ?? doc.subjectId,
                documentCategory: doc.documentCategory ?? 'material_curso',
                fingerprintSha256: extracted.sha256Fingerprint,
                pageStart: effectiveStart,
                pageEnd: effectiveEnd,
                selectedPages: selectedPages.map((p) => ({
                  pageNumber: p.pageNumber,
                  text: p.text,
                })),
                aiEnabledByUser: state.settings.aiEnabled,
                dailyRequestLimit: state.settings.aiDailyRequestLimit,
              }),
            });

            const contentType = resp.headers.get('content-type') || '';
            if (resp.ok && contentType.includes('application/json')) {
              payload = await resp.json().catch(() => ({}));
            }
          } catch {
            // Static host (e.g. GitHub Pages) or offline — transparently fall back to browser-native builder
            payload = {};
          }
        }

        let builtLocally = false;
        if (!payload.generated) {
          builtLocally = true;
          payload = {
            generated: buildLessonFromExtractedPdfLocally({
              doc,
              extracted,
              selectedPages,
              subjectName: subject?.name ?? doc.subjectId,
              subjectShortName: subject?.shortName ?? 'PDF',
              subjectCode: subject?.code ?? '00',
              effectiveStart,
              effectiveEnd,
            }),
            cached: false,
            estimatedInputTokens: 0,
            estimatedOutputTokens: 0,
            aiRequestsConsumed: 0,
          };
        }

        const gen = payload.generated;
        const ts = Date.now();
        const lessonId = `lesson-real-${doc.subjectId}-${ts}`;
        const pageRangeLabel =
          effectiveStart === effectiveEnd
            ? `p. ${effectiveStart}`
            : `pp. ${effectiveStart}–${effectiveEnd}`;
        const sourceProvenance: ContentProvenance =
          doc.documentCategory === 'legislacao_oficial'
            ? 'legislacao_oficial'
            : 'conteudo_curso_original';

        setJobState('geracao_exercicios', 'em_andamento');

        // Build traceable Cebraspe questions (strictly tagged as practice AI questions, never audited)
        const newQuestions: Question[] = (Array.isArray(gen.questions) ? gen.questions : []).map(
          (
            q: {
              statement: string;
              correctAnswer: 'CERTO' | 'ERRADO';
              explanation: string;
              legalBasis?: string;
              topic: string;
              difficulty?: 'basico' | 'intermediario' | 'avancado';
              pageReference?: string;
            },
            idx: number
          ) => ({
            id: `q-real-${ts}-${idx + 1}`,
            subjectId: doc.subjectId,
            lessonId,
            statement: q.statement,
            correctAnswer: q.correctAnswer === 'ERRADO' ? 'ERRADO' : 'CERTO',
            explanation: q.explanation,
            legalBasis: q.legalBasis || `${doc.fileName} (${q.pageReference || pageRangeLabel})`,
            topic: q.topic || gen.title,
            difficulty: q.difficulty ?? 'intermediario',
            origin: 'ia_aguardando_auditoria',
            provenanceType: 'questao_pratica_ia',
            sourceDocumentId: doc.id,
            sourceFileName: doc.fileName,
            sourcePageRange: q.pageReference || pageRangeLabel,
          })
        );

        setJobState('geracao_flashcards', 'em_andamento');

        const newFlashcards: Flashcard[] = (
          Array.isArray(gen.flashcards) ? gen.flashcards : []
        ).map(
          (
            fc: {
              type?: FlashcardType;
              front: string;
              back: string;
              hint?: string;
              tags?: string[];
              pageReference?: string;
            },
            idx: number
          ) => ({
            id: `fc-real-${ts}-${idx + 1}`,
            subjectId: doc.subjectId,
            lessonId,
            type:
              fc.type === 'lacuna' || fc.type === 'aberta' ? fc.type : 'certo_errado',
            front: fc.front,
            back: fc.back,
            hint: fc.hint,
            tags: Array.isArray(fc.tags) && fc.tags.length > 0 ? fc.tags : [subject?.shortName ?? 'PDF'],
            origin: 'ia_aguardando_auditoria',
            provenanceType: sourceProvenance,
            sourceDocumentId: doc.id,
            sourceFileName: doc.fileName,
            sourcePageRange: fc.pageReference || pageRangeLabel,
            intervalStep: 0,
            nextReviewDate: todayKey < STUDY_START_DATE ? STUDY_START_DATE : todayKey,
            easeFactor: 2.5,
            reviewHistory: [],
          })
        );

        const clampPageToExtractedRange = (candidate?: number): number => {
          if (typeof candidate === 'number' && Number.isFinite(candidate)) {
            const rounded = Math.round(candidate);
            if (rounded >= effectiveStart && rounded <= effectiveEnd) {
              return rounded;
            }
          }
          return effectiveStart;
        };

        const chapters: LessonChapter[] = (
          Array.isArray(gen.chapters) ? gen.chapters : []
        ).map(
          (
            ch: {
              number?: string;
              title: string;
              estimatedMinutes?: number;
              paragraphs?: string[];
              strategicHighlights?: string[];
              sourceReferences?: Array<{
                pdfPageNumber?: number;
                printedPageNumber?: string;
                chapterOrSection?: string;
                legalCitation?: string;
              }>;
              pedagogicalBlocks?: Array<{
                type: PedagogicalBlock['type'];
                title: string;
                content: string;
                reference?: string;
                pdfPageNumber?: number;
                printedPageNumber?: string;
                legalCitation?: string;
              }>;
              comparativeTable?: LessonChapter['comparativeTable'] & { pdfPageNumber?: number };
              expandableExamples?: Array<{
                title: string;
                scenario: string;
                analysis: string;
                pdfPageNumber?: number;
              }>;
              legalReferences?: string[];
            },
            cIdx: number
          ) => {
            const chapterSourceRefs: SourceReference[] =
              Array.isArray(ch.sourceReferences) && ch.sourceReferences.length > 0
                ? ch.sourceReferences.map((sr, sIdx) => ({
                    id: `sref-${ts}-${cIdx}-${sIdx}`,
                    fileName: doc.fileName,
                    documentId: doc.id,
                    driveFileId: doc.driveFileId,
                    pdfPageNumber: clampPageToExtractedRange(sr.pdfPageNumber),
                    printedPageNumber: sr.printedPageNumber,
                    chapterOrSection: sr.chapterOrSection || ch.title,
                    legalCitation: sr.legalCitation,
                    sourceKind: 'pdf_curso',
                  }))
                : [
                    {
                      id: `sref-${ts}-${cIdx}-default`,
                      fileName: doc.fileName,
                      documentId: doc.id,
                      driveFileId: doc.driveFileId,
                      pdfPageNumber: effectiveStart,
                      chapterOrSection: ch.title,
                      sourceKind: 'pdf_curso',
                    },
                  ];

            return {
              id: `ch-real-${ts}-${cIdx + 1}`,
              number: ch.number || `${cIdx + 1}`,
              title: ch.title,
              estimatedMinutes: ch.estimatedMinutes || 15,
              paragraphs: Array.isArray(ch.paragraphs) ? ch.paragraphs : [],
              sourceReferences: chapterSourceRefs,
              strategicHighlights: Array.isArray(ch.strategicHighlights)
                ? ch.strategicHighlights
                : [],
              pedagogicalBlocks: (Array.isArray(ch.pedagogicalBlocks)
                ? ch.pedagogicalBlocks
                : []
              ).map((pb, pIdx) => ({
                id: `pb-real-${ts}-${cIdx}-${pIdx}`,
                type: pb.type,
                title: pb.title,
                content: pb.content,
                reference: pb.reference || `${doc.fileName} · ${pageRangeLabel}`,
                sourceReferences: [
                  {
                    id: `pbref-${ts}-${cIdx}-${pIdx}`,
                    fileName: doc.fileName,
                    documentId: doc.id,
                    driveFileId: doc.driveFileId,
                    pdfPageNumber: clampPageToExtractedRange(pb.pdfPageNumber),
                    printedPageNumber: pb.printedPageNumber,
                    chapterOrSection: ch.title,
                    legalCitation: pb.legalCitation,
                    sourceKind: 'pdf_curso',
                  },
                ],
              })),
              comparativeTable: ch.comparativeTable
                ? {
                    title: ch.comparativeTable.title,
                    headers: ch.comparativeTable.headers,
                    rows: ch.comparativeTable.rows,
                    sourceReferences: [
                      {
                        id: `tblref-${ts}-${cIdx}`,
                        fileName: doc.fileName,
                        documentId: doc.id,
                        driveFileId: doc.driveFileId,
                        pdfPageNumber: clampPageToExtractedRange(
                          ch.comparativeTable.pdfPageNumber
                        ),
                        chapterOrSection: ch.comparativeTable.title || ch.title,
                        sourceKind: 'pdf_curso',
                      },
                    ],
                  }
                : undefined,
              expandableExamples: (Array.isArray(ch.expandableExamples)
                ? ch.expandableExamples
                : []
              ).map((ex, eIdx) => ({
                id: `ex-real-${ts}-${cIdx}-${eIdx}`,
                title: ex.title,
                scenario: ex.scenario,
                analysis: ex.analysis,
                sourceReferences: [
                  {
                    id: `exref-${ts}-${cIdx}-${eIdx}`,
                    fileName: doc.fileName,
                    documentId: doc.id,
                    driveFileId: doc.driveFileId,
                    pdfPageNumber: clampPageToExtractedRange(ex.pdfPageNumber),
                    chapterOrSection: ex.title || ch.title,
                    sourceKind: 'pdf_curso',
                  },
                ],
              })),
              legalReferences:
                Array.isArray(ch.legalReferences) && ch.legalReferences.length > 0
                  ? ch.legalReferences
                  : [`Fonte direta: ${doc.fileName} (${pageRangeLabel})`],
            };
          }
        );

        const realLessonsInSubject = state.lessons.filter(
          (l) => l.subjectId === doc.subjectId && l.origin !== 'demonstracao'
        );

        const newLesson: Lesson = {
          id: lessonId,
          subjectId: doc.subjectId,
          moduleTitle: gen.moduleTitle || `Estudo Real · ${doc.title}`,
          order: realLessonsInSubject.length + 1,
          title: gen.title || `${doc.title} (${pageRangeLabel})`,
          subtitle:
            gen.subtitle ||
            `Aula gerada a partir do PDF real ${doc.fileName} (${pageRangeLabel}) · Aguardando auditoria independente.`,
          origin: 'ia_aguardando_auditoria',
          provenanceType: sourceProvenance,
          hasContent: true,
          sourceDocumentId: doc.id,
          sourceFileName: doc.fileName,
          sourcePageRange: pageRangeLabel,
          sourceReference: `${doc.fileName} · ${pageRangeLabel} (Aguardando auditoria)`,
          estimatedMinutes: gen.estimatedMinutes || 45,
          panorama: gen.panorama,
          chapters,
          glossary: Array.isArray(gen.glossary) ? gen.glossary : [],
          mindMap: gen.mindMap
            ? {
                centralTopic: gen.mindMap.centralTopic,
                branches: (Array.isArray(gen.mindMap.branches) ? gen.mindMap.branches : []).map(
                  (b: { label: string; children: string[] }, bIdx: number) => ({
                    id: `mm-${ts}-${bIdx}`,
                    label: b.label,
                    children: Array.isArray(b.children) ? b.children : [],
                  })
                ),
              }
            : undefined,
          activeRecall: (Array.isArray(gen.activeRecall) ? gen.activeRecall : []).map(
            (ar: { prompt: string; expectedKeyPoints: string[] }, rIdx: number) => ({
              id: `ar-real-${ts}-${rIdx}`,
              prompt: ar.prompt,
              expectedKeyPoints: Array.isArray(ar.expectedKeyPoints)
                ? ar.expectedKeyPoints
                : [],
            })
          ),
          turboReview: Array.isArray(gen.turboReview) ? gen.turboReview : [],
          questionIds: newQuestions.map((q) => q.id),
          flashcardIds: newFlashcards.map((fc) => fc.id),
          generatedAt: new Date().toISOString(),
          textFormatVersion: 3,
        };

        const newAuditItems: SyllabusAuditItem[] = (
          Array.isArray(gen.syllabusTopics) ? gen.syllabusTopics : []
        ).map(
          (
            t: { syllabusCode?: string; syllabusItem: string; sourcePageRange?: string },
            tIdx: number
          ) => ({
            id: `aud-gen-${ts}-${tIdx}`,
            syllabusCode: t.syllabusCode || `${subject?.code ?? '00'}.${tIdx + 1}`,
            syllabusItem: t.syllabusItem,
            subjectId: doc.subjectId,
            sourceDocumentId: doc.id,
            sourceDocumentName: doc.fileName,
            sourcePageRange: t.sourcePageRange || pageRangeLabel,
            lessonId,
            lessonLabel: newLesson.title,
            relatedQuestionCount: newQuestions.length,
            reviewStatus: 'Não revisado',
            // STRICT INTEGRITY: AI-generated content is NEVER classified as 'Auditado'
            coverageStatus: 'Aguardando auditoria',
            origin: 'ia_aguardando_auditoria',
            notes: `Gerado por IA com base em ${doc.fileName} (${pageRangeLabel}). Aguardando conferência independente do estudante.`,
          })
        );

        const actualTokens =
          (Number(payload.estimatedInputTokens) || estimatedInputTokens) +
          (Number(payload.estimatedOutputTokens) || 0);
        const aiRequestsConsumed = Number(payload.aiRequestsConsumed) || 0;

        setState((prev) => {
          const sameDay = prev.settings.aiLastUsageDate === todayKey;
          const prevUsed = sameDay ? prev.settings.aiRequestsUsedToday : 0;
          const prevTokens = sameDay ? prev.settings.aiTokensEstimatedToday ?? 0 : 0;

          return {
            ...prev,
            settings: {
              ...prev.settings,
              aiLastUsageDate: todayKey,
              aiRequestsUsedToday: prevUsed + aiRequestsConsumed,
              aiTokensEstimatedToday: prevTokens + (payload.cached ? 0 : actualTokens),
            },
            lessons: [newLesson, ...prev.lessons],
            lessonProgress: {
              ...prev.lessonProgress,
              [lessonId]: {
                lessonId,
                completedStages: [],
                completedChapterIds: [],
                completedRecallIds: [],
                practiceAccuracy: 0,
                practiceAttempts: 0,
                missedQuestionIds: [],
                needsRecovery: false,
                needsReview: false,
              },
            },
            questions: [...newQuestions, ...prev.questions],
            flashcards: [...newFlashcards, ...prev.flashcards],
            auditItems: [...newAuditItems, ...prev.auditItems],
            libraryDocuments: prev.libraryDocuments.map((d) =>
              d.id === doc.id
                ? {
                    ...d,
                    processingStatus: 'pronto_para_estudo',
                    pipelineStage: 'disponivel_estudo',
                    needsReaudit: false,
                    generatedLessonIds: Array.from(
                      new Set([...(d.generatedLessonIds ?? []), lessonId])
                    ),
                  }
                : d
            ),
          };
        });

        setJobState('disponivel_estudo', 'concluido', {
          actualTokensUsed: actualTokens,
          aiRequestsConsumed,
          generatedLessonId: lessonId,
        });

        if (!params.silentToast) {
          playFeedbackSound('milestone', state.settings.soundEffects);
          pushToast({
            title: builtLocally
              ? 'Aula integral estruturada no navegador (0 custo de API)'
              : payload.cached
              ? 'Aula real carregada do cache (0 novas chamadas IA)'
              : 'Aula real em 7 estágios criada com sucesso!',
            description: `${newLesson.title} · ${chapters.length} bloco(s) · ${newQuestions.length} questões · ${newFlashcards.length} flashcards.`,
            tone: 'mint',
          });
        }

        return { lessonId, cached: Boolean(payload.cached) };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Erro ao processar aula a partir do PDF.';
        setJobState('geracao_aula', 'erro', {
          errorMessage: message,
        });
        if (!params.silentToast) {
          pushToast({
            title: 'Processamento interrompido',
            description: message,
            tone: 'pink',
          });
        }
        return null;
      }
    },
    [
      state.libraryDocuments,
      state.settings.aiEnabled,
      state.settings.offlineMode,
      state.settings.aiLastUsageDate,
      state.settings.aiRequestsUsedToday,
      state.settings.aiDailyRequestLimit,
      state.settings.soundEffects,
      state.subjects,
      state.lessons,
      todayKey,
      loadExtractedDocumentSmart,
      upsertProcessingJob,
      updateLibraryDocument,
      pushToast,
    ]
  );

  const rebuildLessonTextFromPdf = useCallback(
    async (
      lessonId: string,
      options?: { forceReextractPdf?: boolean; silent?: boolean }
    ): Promise<boolean> => {
      const lesson = state.lessons.find((l) => l.id === lessonId);
      if (!lesson || !lesson.sourceDocumentId) return false;

      const doc = state.libraryDocuments.find((d) => d.id === lesson.sourceDocumentId);
      if (!doc) return false;

      try {
        let extracted: ExtractedDocumentPayload | null = null;

        // Re-extract directly from the real PDF binary using the geometric lossless extractor
        // so words dropped by older splitters ("art. 58", short phrases, footers) are 100% restored!
        if (options?.forceReextractPdf !== false) {
          let pdfBuffer = await getPdfArrayBuffer(doc.id);
          if (!pdfBuffer && doc.sourceType === 'google_drive' && doc.driveFileId) {
            let token = getDriveAccessToken();
            if (!token) {
              token = await trySilentDriveTokenRefresh();
            }
            if (token) {
              try {
                pdfBuffer = await fetchDrivePdfArrayBufferDirect(
                  token,
                  doc.driveFileId,
                  doc.mimeType ?? 'application/pdf'
                );
              } catch {
                pdfBuffer = null;
              }
            }
          }

          if (pdfBuffer) {
            extracted = await extractPdfInBrowser(pdfBuffer, doc.id, doc.fileName);
            const activeDriveToken = getDriveAccessToken();
            if (
              activeDriveToken &&
              !state.settings.offlineMode &&
              state.settings.driveCloudCacheEnabled !== false
            ) {
              void saveExtractedToDriveCloud(activeDriveToken, doc.id, extracted).catch(
                () => undefined
              );
            }
            if (state.offlineSubjectPacks?.[doc.subjectId]) {
              void saveExtractedDocument(extracted).catch(() => undefined);
            }
          }
        }

        if (!extracted) {
          extracted = await loadExtractedDocumentSmart(doc.id);
        }
        if (!extracted || extracted.pages.length === 0) return false;

        // Respect the lesson's original page range (e.g. "pp. 1–45" or "p. 5") if present
        let effectiveStart = 1;
        let effectiveEnd = extracted.totalPages;
        if (lesson.sourcePageRange) {
          const rangeMatch = lesson.sourcePageRange.match(/(\d+)\s*[–-]\s*(\d+)/);
          const singleMatch = lesson.sourcePageRange.match(/p\.\s*(\d+)/i);
          if (rangeMatch) {
            effectiveStart = Math.max(1, Math.min(extracted.totalPages, Number(rangeMatch[1])));
            effectiveEnd = Math.max(
              effectiveStart,
              Math.min(extracted.totalPages, Number(rangeMatch[2]))
            );
          } else if (singleMatch) {
            effectiveStart = Math.max(1, Math.min(extracted.totalPages, Number(singleMatch[1])));
            effectiveEnd = effectiveStart;
          }
        }

        const selectedPages = extracted.pages.filter(
          (p) => p.pageNumber >= effectiveStart && p.pageNumber <= effectiveEnd
        );
        if (selectedPages.length === 0) return false;

        const subject = state.subjects.find((s) => s.id === doc.subjectId);
        const rebuilt = buildLessonFromExtractedPdfLocally({
          doc,
          extracted,
          selectedPages,
          subjectName: subject?.name ?? doc.subjectId,
          subjectShortName: subject?.shortName ?? 'PDF',
          subjectCode: subject?.code ?? '00',
          effectiveStart,
          effectiveEnd,
        });

        const ts = Date.now();
        const pageRangeLabel =
          effectiveStart === effectiveEnd
            ? `p. ${effectiveStart}`
            : `pp. ${effectiveStart}–${effectiveEnd}`;

        setState((prev) => {
          const target = prev.lessons.find((l) => l.id === lessonId);
          if (!target) return prev;

          const oldChapters = target.chapters;
          const oldIdByIndex = oldChapters.map((c) => c.id);

          const rebuiltChapters: LessonChapter[] = rebuilt.chapters.map((ch, cIdx) => {
            const preservedId = oldIdByIndex[cIdx] ?? `ch-rebuilt-${ts}-${cIdx + 1}`;
            const chapterSourceRefs: SourceReference[] =
              ch.sourceReferences.length > 0
                ? ch.sourceReferences.map((sr, sIdx) => ({
                    id: `sref-rb-${ts}-${cIdx}-${sIdx}`,
                    fileName: doc.fileName,
                    documentId: doc.id,
                    driveFileId: doc.driveFileId,
                    pdfPageNumber: sr.pdfPageNumber,
                    chapterOrSection: sr.chapterOrSection || ch.title,
                    legalCitation: sr.legalCitation,
                    sourceKind: 'pdf_curso',
                  }))
                : [
                    {
                      id: `sref-rb-${ts}-${cIdx}-default`,
                      fileName: doc.fileName,
                      documentId: doc.id,
                      driveFileId: doc.driveFileId,
                      pdfPageNumber: effectiveStart,
                      chapterOrSection: ch.title,
                      sourceKind: 'pdf_curso',
                    },
                  ];

            return {
              id: preservedId,
              number: ch.number || String(cIdx + 1),
              title: ch.title,
              estimatedMinutes: ch.estimatedMinutes || 15,
              paragraphs: ch.paragraphs,
              sourceReferences: chapterSourceRefs,
              strategicHighlights: ch.strategicHighlights,
              pedagogicalBlocks: ch.pedagogicalBlocks.map((pb, pIdx) => ({
                id: `pb-rb-${ts}-${cIdx}-${pIdx}`,
                type: pb.type,
                title: pb.title,
                content: pb.content,
                reference: pb.reference || `${doc.fileName} · ${pageRangeLabel}`,
                sourceReferences: [
                  {
                    id: `pbref-rb-${ts}-${cIdx}-${pIdx}`,
                    fileName: doc.fileName,
                    documentId: doc.id,
                    driveFileId: doc.driveFileId,
                    pdfPageNumber: pb.pdfPageNumber,
                    chapterOrSection: ch.title,
                    legalCitation: pb.legalCitation,
                    sourceKind: 'pdf_curso',
                  },
                ],
              })),
              comparativeTable: oldChapters[cIdx]?.comparativeTable,
              expandableExamples: oldChapters[cIdx]?.expandableExamples,
              legalReferences:
                ch.legalReferences.length > 0
                  ? ch.legalReferences
                  : [`Fonte direta: ${doc.fileName} (${pageRangeLabel})`],
            };
          });

          const validChapterIds = new Set(rebuiltChapters.map((c) => c.id));
          const existingProg = prev.lessonProgress[lessonId];
          const updatedProgress = existingProg
            ? {
                ...prev.lessonProgress,
                [lessonId]: {
                  ...existingProg,
                  completedChapterIds: existingProg.completedChapterIds.filter((cid) =>
                    validChapterIds.has(cid)
                  ),
                },
              }
            : prev.lessonProgress;

          return {
            ...prev,
            lessons: prev.lessons.map((l) =>
              l.id === lessonId
                ? {
                    ...l,
                    chapters: rebuiltChapters,
                    textFormatVersion: 3,
                  }
                : l
            ),
            lessonProgress: updatedProgress,
          };
        });

        if (!options?.silent) {
          pushToast({
            title: 'Texto completo restaurado do PDF original',
            description:
              'Parágrafos costurados sem cortes, rodapés removidos e progresso/grifos preservados.',
            tone: 'mint',
          });
        }
        return true;
      } catch {
        return false;
      }
    },
    [
      state.lessons,
      state.libraryDocuments,
      state.subjects,
      state.settings.offlineMode,
      state.settings.driveCloudCacheEnabled,
      state.offlineSubjectPacks,
      loadExtractedDocumentSmart,
      pushToast,
    ]
  );

  // Rewrite a single chapter with Gemini into fresh, engaging, practical TDAH-friendly prose
  const rewriteChapterWithGemini = useCallback(
    async (
      lessonId: string,
      chapterId: string,
      options?: { silent?: boolean; force?: boolean }
    ): Promise<boolean> => {
      const currentSnapshot = latestStateRef.current;
      const lesson = currentSnapshot.lessons.find((l) => l.id === lessonId);
      if (!lesson) return false;
      const chapter = lesson.chapters.find((c) => c.id === chapterId);
      if (!chapter) return false;

      if (!options?.force && (chapter.didacticRewriteVersion ?? 0) >= 2) {
        return true;
      }

      const sourceParagraphs =
        chapter.rawSourceParagraphs && chapter.rawSourceParagraphs.length > 0
          ? chapter.rawSourceParagraphs
          : chapter.paragraphs;
      const rawText = sourceParagraphs.join('\n\n').trim();
      if (rawText.length < 25) {
        return false;
      }

      const subject = currentSnapshot.subjects.find((s) => s.id === lesson.subjectId);
      const pageNums = (chapter.sourceReferences ?? [])
        .map((r) => r.pdfPageNumber)
        .filter((n): n is number => typeof n === 'number' && n > 0);
      const pageRange =
        pageNums.length > 0
          ? `p. ${Math.min(...pageNums)}–${Math.max(...pageNums)}`
          : lesson.sourcePageRange ?? 'Material original';

      try {
        const res = await fetch('/api/ai/rewrite-chapter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subjectName: subject?.name ?? 'Concurso Câmara dos Deputados',
            lessonTitle: lesson.title,
            chapterTitle: chapter.title,
            rawText,
            pageRange,
          }),
        });
        if (!res.ok) {
          if (!options?.silent) {
            const errBody = await res.json().catch(() => ({}));
            pushToast({
              title: 'Não foi possível reescrever o capítulo agora',
              description:
                (errBody as { error?: string }).error ||
                'Verifique sua conexão e tente novamente em alguns segundos.',
              tone: 'gold',
            });
          }
          return false;
        }

        const data = (await res.json()) as {
          rewritten?: {
            cleanTitle?: string;
            summaryLead?: string;
            sections?: Array<{
              heading?: string;
              paragraphs?: string[];
              bulletPoints?: string[];
              practicalExample?: string;
            }>;
            cebraspeWatchout?: string;
            quickTakeaways?: string[];
            comparativeTable?: {
              title?: string;
              headers?: string[];
              rows?: string[][];
            };
          };
        };

        const rw = data.rewritten;
        if (!rw || !Array.isArray(rw.sections) || rw.sections.length === 0) {
          return false;
        }

        const rebuiltParagraphs: string[] = [];
        for (const sec of rw.sections) {
          const heading = sec.heading?.trim();
          if (heading) {
            rebuiltParagraphs.push(`### ${heading.replace(/^#+\s*/, '')}`);
          }
          if (Array.isArray(sec.paragraphs)) {
            for (const p of sec.paragraphs) {
              const cleaned = typeof p === 'string' ? p.trim() : '';
              if (cleaned.length > 0) rebuiltParagraphs.push(cleaned);
            }
          }
          if (Array.isArray(sec.bulletPoints)) {
            for (const bp of sec.bulletPoints) {
              const cleaned = typeof bp === 'string' ? bp.replace(/^[-•*]\s*/, '').trim() : '';
              if (cleaned.length > 0) rebuiltParagraphs.push(`• ${cleaned}`);
            }
          }
          if (typeof sec.practicalExample === 'string' && sec.practicalExample.trim().length > 10) {
            rebuiltParagraphs.push(`**Na prática:** ${sec.practicalExample.trim()}`);
          }
        }

        if (rebuiltParagraphs.length === 0) {
          return false;
        }

        const validComparativeTable =
          !chapter.comparativeTable &&
          rw.comparativeTable &&
          typeof rw.comparativeTable.title === 'string' &&
          Array.isArray(rw.comparativeTable.headers) &&
          rw.comparativeTable.headers.length >= 2 &&
          Array.isArray(rw.comparativeTable.rows) &&
          rw.comparativeTable.rows.length >= 2
            ? {
                title: rw.comparativeTable.title.trim(),
                headers: rw.comparativeTable.headers.map((h) => String(h).trim()),
                rows: rw.comparativeTable.rows.map((r) =>
                  Array.isArray(r) ? r.map((cell) => String(cell).trim()) : []
                ),
              }
            : undefined;

        const cleanTakeaways = Array.isArray(rw.quickTakeaways)
          ? rw.quickTakeaways.map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
          : [];

        setState((prev) => ({
          ...prev,
          lessons: prev.lessons.map((l) => {
            if (l.id !== lessonId) return l;
            return {
              ...l,
              chapters: l.chapters.map((c) => {
                if (c.id !== chapterId) return c;
                return {
                  ...c,
                  title: rw.cleanTitle?.trim() || c.title,
                  rawSourceParagraphs:
                    c.rawSourceParagraphs && c.rawSourceParagraphs.length > 0
                      ? c.rawSourceParagraphs
                      : c.paragraphs,
                  paragraphs: rebuiltParagraphs,
                  didacticRewriteVersion: 2,
                  didacticSummaryLead: rw.summaryLead?.trim() || c.didacticSummaryLead,
                  didacticWatchout: rw.cebraspeWatchout?.trim() || c.didacticWatchout,
                  didacticTakeaways:
                    cleanTakeaways.length > 0 ? cleanTakeaways : c.didacticTakeaways,
                  comparativeTable: c.comparativeTable ?? validComparativeTable,
                };
              }),
            };
          }),
        }));

        if (!options?.silent) {
          pushToast({
            title: 'Capítulo reescrito em linguagem didática',
            description: 'Texto novo, prático e salvo automaticamente na nuvem.',
            tone: 'mint',
          });
        }
        return true;
      } catch {
        return false;
      }
    },
    [pushToast]
  );

  // Rewrite all pending chapters of a lesson sequentially (Chapter 1 immediately, then batches of 2)
  const rewriteLessonWithGemini = useCallback(
    async (
      lessonId: string,
      options?: { silent?: boolean; forceAll?: boolean }
    ): Promise<number> => {
      if (activeRewriteLessonsRef.current.has(lessonId)) {
        return 0;
      }
      const lesson = latestStateRef.current.lessons.find((l) => l.id === lessonId);
      if (!lesson || lesson.chapters.length === 0) return 0;

      const targetChapters = options?.forceAll
        ? lesson.chapters
        : lesson.chapters.filter((ch) => (ch.didacticRewriteVersion ?? 0) < 2);

      if (targetChapters.length === 0) {
        return 0;
      }

      activeRewriteLessonsRef.current.add(lessonId);
      let completedCount = 0;
      const total = targetChapters.length;

      setRewritingLessonProgress({
        lessonId,
        completed: 0,
        total,
        activeChapterId: targetChapters[0].id,
        currentChapterTitle: targetChapters[0].title,
      });

      try {
        // Rewrite Chapter 1 first alone so Carlos can start reading Prof. Caio's prose in ~2 seconds
        const firstChapter = targetChapters[0];
        const firstOk = await rewriteChapterWithGemini(lessonId, firstChapter.id, {
          silent: true,
          force: options?.forceAll,
        });
        if (firstOk) completedCount += 1;
        setRewritingLessonProgress({
          lessonId,
          completed: completedCount,
          total,
          activeChapterId: targetChapters[1]?.id ?? null,
          currentChapterTitle: targetChapters[1]?.title ?? firstChapter.title,
        });

        // Remaining chapters in calm batches of 2
        for (let i = 1; i < targetChapters.length; i += 2) {
          const batch = targetChapters.slice(i, i + 2);
          setRewritingLessonProgress({
            lessonId,
            completed: completedCount,
            total,
            activeChapterId: batch[0].id,
            currentChapterTitle: batch[0].title,
          });
          const results = await Promise.all(
            batch.map((ch) =>
              rewriteChapterWithGemini(lessonId, ch.id, {
                silent: true,
                force: options?.forceAll,
              })
            )
          );
          completedCount += results.filter(Boolean).length;
          setRewritingLessonProgress({
            lessonId,
            completed: completedCount,
            total,
            activeChapterId: targetChapters[i + 2]?.id ?? null,
            currentChapterTitle: targetChapters[i + 2]?.title ?? batch[batch.length - 1].title,
          });
        }

        return completedCount;
      } finally {
        activeRewriteLessonsRef.current.delete(lessonId);
        setRewritingLessonProgress((prev) =>
          prev?.lessonId === lessonId ? null : prev
        );
      }
    },
    [rewriteChapterWithGemini]
  );

  // Automatic silent global queue: rewrites ALL lessons into Prof. Caio Mendes didactic prose
  // automatically (prioritizing the currently open lesson first, then every remaining lesson).
  const globalRewriteQueueRunningRef = useRef<boolean>(false);
  const attemptedAutoLessonsRef = useRef<Set<string>>(new Set());
  const mountedForRewriteRef = useRef<boolean>(true);

  useEffect(() => {
    mountedForRewriteRef.current = true;
    return () => {
      mountedForRewriteRef.current = false;
    };
  }, []);

  const pendingAutoRewriteLessonIdsKey = state.lessons
    .filter(
      (l) =>
        l.hasContent &&
        l.chapters.length > 0 &&
        l.chapters.some((ch) => (ch.didacticRewriteVersion ?? 0) < 2)
    )
    .map((l) => l.id)
    .join(',');

  useEffect(() => {
    if (!isSessionAuthorized || offlineMode) return;
    if (globalRewriteQueueRunningRef.current) return;
    if (!pendingAutoRewriteLessonIdsKey) return;

    const candidateLessons = latestStateRef.current.lessons.filter(
      (l) =>
        l.hasContent &&
        l.chapters.length > 0 &&
        !attemptedAutoLessonsRef.current.has(l.id) &&
        l.chapters.some((ch) => (ch.didacticRewriteVersion ?? 0) < 2)
    );
    if (candidateLessons.length === 0) return;

    // Prioritize the active lesson first so Carlos reads Prof. Caio's version right away
    const activeId = latestStateRef.current.activeLessonId;
    candidateLessons.sort((a, b) => {
      if (a.id === activeId) return -1;
      if (b.id === activeId) return 1;
      return 0;
    });

    globalRewriteQueueRunningRef.current = true;

    void (async () => {
      try {
        for (const lesson of candidateLessons) {
          if (!mountedForRewriteRef.current || latestStateRef.current.settings.offlineMode) break;
          attemptedAutoLessonsRef.current.add(lesson.id);
          await rewriteLessonWithGemini(lesson.id, { silent: true });
        }
      } finally {
        globalRewriteQueueRunningRef.current = false;
      }
    })();
  }, [
    isSessionAuthorized,
    offlineMode,
    state.activeLessonId,
    pendingAutoRewriteLessonIdsKey,
    rewriteLessonWithGemini,
  ]);

  const cancelBatchExtractAll = useCallback(() => {
    batchCancelRef.current = true;
  }, []);

  const extractAndPrepareAllDriveDocuments = useCallback(async () => {
    if (batchExtractState.running) return;

    const pendingPdfs = state.libraryDocuments.filter(
      (d) =>
        d.sourceType !== 'google_drive_referencia' &&
        d.syncState !== 'removido_origem' &&
        (d.mimeType === 'application/pdf' || d.fileName.toLowerCase().endsWith('.pdf')) &&
        !(d.generatedLessonIds && d.generatedLessonIds.length > 0)
    );

    if (pendingPdfs.length === 0) {
      pushToast({
        title: 'Todos os PDFs sincronizados já estão prontos!',
        description:
          'Nenhum PDF pendente na Biblioteca. Se houver arquivos novos no Drive, clique em "Sincronizar Drive" primeiro.',
        tone: 'mint',
      });
      return;
    }

    batchCancelRef.current = false;
    let completed = 0;
    let failed = 0;

    setBatchExtractState({
      running: true,
      currentIndex: 0,
      total: pendingPdfs.length,
      currentFileName: pendingPdfs[0].fileName,
      completedCount: 0,
      failedCount: 0,
    });

    for (let i = 0; i < pendingPdfs.length; i++) {
      if (batchCancelRef.current) break;
      const doc = pendingPdfs[i];
      setBatchExtractState({
        running: true,
        currentIndex: i + 1,
        total: pendingPdfs.length,
        currentFileName: doc.fileName,
        completedCount: completed,
        failedCount: failed,
      });

      try {
        let extracted = await loadExtractedDocumentSmart(doc.id);
        if (!extracted) {
          extracted = await extractDocumentContent(doc.id);
        }
        if (!extracted) {
          failed++;
          continue;
        }
        const generated = await generateLessonFromDocument({
          documentId: doc.id,
          selectionMode: 'completo',
          selectedChapterIds: [],
          pageStart: 1,
          pageEnd: extracted.totalPages,
          preferLocal: true,
          extractedOverride: extracted,
          silentToast: true,
        });
        if (generated) {
          completed++;
        } else {
          failed++;
        }
      } catch {
        failed++;
      }
    }

    const wasCancelled = batchCancelRef.current;
    setBatchExtractState({
      running: false,
      currentIndex: 0,
      total: pendingPdfs.length,
      currentFileName: '',
      completedCount: completed,
      failedCount: failed,
    });

    pushToast({
      title: wasCancelled
        ? `Preparação pausada (${completed}/${pendingPdfs.length} prontos)`
        : `Conteúdo preparado: ${completed} de ${pendingPdfs.length} PDF(s)!`,
      description:
        failed > 0
          ? `${failed} arquivo(s) não puderam ser lidos agora (verifique a conexão com o Google Drive). Todo o restante já está na Trilha e salvo no Drive.`
          : 'Todas as páginas foram extraídas sem cortes, transformadas em aulas completas e salvas no cache do seu Google Drive.',
      tone: failed > 0 ? 'gold' : 'mint',
    });
  }, [
    batchExtractState.running,
    state.libraryDocuments,
    loadExtractedDocumentSmart,
    extractDocumentContent,
    generateLessonFromDocument,
    pushToast,
  ]);

  const pauseProcessingJob = useCallback((jobId: string) => {
    setState((prev) => ({
      ...prev,
      processingQueue: (prev.processingQueue ?? []).map((j) =>
        j.id === jobId
          ? { ...j, status: 'pausado', updatedAt: new Date().toISOString() }
          : j
      ),
    }));
  }, []);

  const removeProcessingJob = useCallback((jobId: string) => {
    setState((prev) => ({
      ...prev,
      processingQueue: (prev.processingQueue ?? []).filter((j) => j.id !== jobId),
    }));
  }, []);

  const clearLessonReauditFlag = useCallback(
    (lessonId: string) => {
      setState((prev) => ({
        ...prev,
        lessons: prev.lessons.map((l) =>
          l.id === lessonId
            ? { ...l, needsReaudit: false, reauditReason: undefined }
            : l
        ),
        lessonProgress: prev.lessonProgress[lessonId]
          ? {
              ...prev.lessonProgress,
              [lessonId]: {
                ...prev.lessonProgress[lessonId],
                needsReview: false,
              },
            }
          : prev.lessonProgress,
      }));
      pushToast({
        title: 'Reauditoria registrada',
        description: 'A aula foi confirmada como revisada após alteração na fonte.',
        tone: 'mint',
      });
    },
    [pushToast]
  );

  const updateAuditItem = useCallback(
    (id: string, updates: Partial<SyllabusAuditItem>) => {
      setState((prev) => ({
        ...prev,
        auditItems: prev.auditItems.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        ),
      }));
    },
    []
  );

  const addAuditItem = useCallback(
    (item: Omit<SyllabusAuditItem, 'id'>) => {
      const created: SyllabusAuditItem = {
        ...item,
        id: `aud-${Date.now()}`,
      };
      setState((prev) => ({
        ...prev,
        auditItems: [created, ...prev.auditItems],
      }));
      pushToast({
        title: 'Item adicionado à Auditoria do Edital',
        tone: 'lavender',
      });
    },
    [pushToast]
  );

  // Pomodoro handlers
  const togglePomodoro = useCallback(() => {
    setState((prev) => ({
      ...prev,
      pomodoro: {
        ...prev.pomodoro,
        isRunning: !prev.pomodoro.isRunning,
        isEmergencyPaused: false,
        lastTickTimestamp: !prev.pomodoro.isRunning ? Date.now() : undefined,
      },
    }));
  }, []);

  const resetPomodoro = useCallback(() => {
    setState((prev) => ({
      ...prev,
      pomodoro: {
        ...prev.pomodoro,
        isRunning: false,
        isEmergencyPaused: false,
        emergencyPauseReason: undefined,
        remainingSec:
          (prev.pomodoro.phase === 'foco'
            ? prev.pomodoro.focusMinutes
            : prev.pomodoro.breakMinutes) * 60,
        lastTickTimestamp: undefined,
      },
    }));
  }, []);

  const switchPomodoroPhase = useCallback((phase: 'foco' | 'pausa') => {
    setState((prev) => ({
      ...prev,
      pomodoro: {
        ...prev.pomodoro,
        phase,
        isRunning: false,
        isEmergencyPaused: false,
        remainingSec:
          (phase === 'foco' ? prev.pomodoro.focusMinutes : prev.pomodoro.breakMinutes) *
          60,
        lastTickTimestamp: undefined,
      },
    }));
  }, []);

  const emergencyPausePomodoro = useCallback(
    (reason = 'Pausa necessária para cuidado e descanso') => {
      setState((prev) => ({
        ...prev,
        pomodoro: {
          ...prev.pomodoro,
          isRunning: false,
          isEmergencyPaused: true,
          emergencyPauseReason: reason,
          lastTickTimestamp: undefined,
        },
      }));
      pushToast({
        title: 'Pausa de emergência ativada',
        description: 'Seu tempo e sua sequência estão preservados. Retome no seu ritmo.',
        tone: 'lavender',
      });
    },
    [pushToast]
  );

  const setPomodoroFullscreen = useCallback((open: boolean) => {
    setState((prev) => ({
      ...prev,
      pomodoro: { ...prev.pomodoro, fullscreenOpen: open },
    }));
  }, []);

  const setDistractionFree = useCallback((enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      pomodoro: { ...prev.pomodoro, distractionFree: enabled },
    }));
  }, []);

  const setPomodoroDurations = useCallback((focusMinutes: number, breakMinutes: number) => {
    setState((prev) => {
      const f = Math.max(5, Math.min(90, focusMinutes));
      const b = Math.max(0, Math.min(30, breakMinutes));
      return {
        ...prev,
        pomodoro: {
          ...prev.pomodoro,
          focusMinutes: f,
          breakMinutes: b,
          phase: b === 0 ? 'foco' : prev.pomodoro.phase,
          isRunning: false,
          remainingSec: (b === 0 || prev.pomodoro.phase === 'foco' ? f : b) * 60,
          lastTickTimestamp: undefined,
        },
      };
    });
  }, []);

  const recordAiUsage = useCallback(
    (estimatedTokens = 0) => {
      setState((prev) => {
        const sameDay = prev.settings.aiLastUsageDate === todayKey;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            aiLastUsageDate: todayKey,
            aiRequestsUsedToday: sameDay ? prev.settings.aiRequestsUsedToday + 1 : 1,
            aiTokensEstimatedToday:
              (sameDay ? prev.settings.aiTokensEstimatedToday ?? 0 : 0) + estimatedTokens,
          },
        };
      });
    },
    [todayKey]
  );

  // =========================================================================
  // PHASE 3: INTERACTIVE SOURCE PDF VIEWER & FLUCTUATE BRIDGE
  // =========================================================================

  const openSourceReference = useCallback(
    (
      ref: SourceReference,
      context?: {
        subjectId?: string;
        lessonId?: string;
        chapterId?: string;
        chapterLabel?: string;
        returnAnchorId?: string;
      }
    ) => {
      // Try matching a real library document by exact ID/filename OR normalized keywords (Edital, CF/88, RICD, RCCN)
      const realDocs = state.libraryDocuments.filter(
        (d) => d.sourceType === 'upload_local' || Boolean(d.driveFileId)
      );
      let matchedDoc = realDocs.find(
        (d) =>
          d.id === ref.documentId ||
          (ref.driveFileId && d.driveFileId === ref.driveFileId) ||
          d.fileName.toLowerCase() === ref.fileName.toLowerCase()
      );

      if (!matchedDoc) {
        const norm = (v: string) =>
          v
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
        const refHay = norm(`${ref.fileName} ${ref.chapterOrSection ?? ''} ${ref.legalCitation ?? ''}`);
        const rules: Array<{ reqKeys: string[]; docKeys: string[]; cat?: string }> = [
          { reqKeys: ['edital', 'cebraspe'], docKeys: ['edital', 'retificacao', 'cebraspe'], cat: 'edital' },
          { reqKeys: ['constituicao', 'cf/88', 'cf88'], docKeys: ['constituicao', 'cf88', 'cf 88'] },
          { reqKeys: ['regimento interno', 'ricd', 'resolucao 17'], docKeys: ['regimento interno', 'ricd', 'resolucao 17'] },
          { reqKeys: ['regimento comum', 'rcn', 'rccn'], docKeys: ['regimento comum', 'rcn', 'rccn'] },
        ];
        for (const rule of rules) {
          if (rule.reqKeys.some((k) => refHay.includes(k))) {
            matchedDoc = realDocs.find((d) => {
              const dHay = norm(`${d.title} ${d.fileName} ${d.folderPath ?? ''}`);
              return (
                (rule.cat && d.documentCategory === rule.cat) ||
                rule.docKeys.some((dk) => dHay.includes(dk))
              );
            });
            if (matchedDoc) break;
          }
        }
      }

      setPdfViewerRequest({
        documentId: matchedDoc?.id ?? ref.documentId,
        driveFileId: matchedDoc?.driveFileId ?? ref.driveFileId,
        fileName: matchedDoc?.fileName ?? ref.fileName,
        pageNumber: ref.pdfPageNumber && ref.pdfPageNumber > 0 ? ref.pdfPageNumber : 1,
        printedPageNumber: ref.printedPageNumber,
        chapterOrSection: ref.chapterOrSection,
        legalCitation: ref.legalCitation,
        sourceKind: matchedDoc ? 'pdf_curso' : ref.sourceKind,
        externalUrl: ref.externalUrl ?? matchedDoc?.driveWebViewLink,
        subjectId: context?.subjectId ?? matchedDoc?.subjectId,
        lessonId: context?.lessonId,
        chapterId: context?.chapterId,
        chapterLabel: context?.chapterLabel,
        returnAnchorId: context?.returnAnchorId,
      });
    },
    [state.libraryDocuments]
  );

  const openPdfDocument = useCallback((req: PdfViewerRequest) => {
    setPdfViewerRequest(req);
  }, []);

  const closePdfViewer = useCallback(() => {
    setPdfViewerRequest(null);
  }, []);

  const jumpBackToLessonExplanation = useCallback((anchorId?: string) => {
    if (!anchorId) return;
    setReturnHighlightAnchorId(anchorId);
    const el = document.getElementById(anchorId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setReturnHighlightAnchorId((prev) => (prev === anchorId ? null : prev));
    }, 2600);
  }, []);

  const askFluctuateFromSelection = useCallback((text: string, contextLabel?: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setFluctuatePromptRequest({
      text: trimmed.slice(0, 1400),
      contextLabel,
      timestamp: Date.now(),
    });
  }, []);

  const clearFluctuatePromptRequest = useCallback(() => {
    setFluctuatePromptRequest(null);
  }, []);

  // =========================================================================
  // PHASE 3: PERSISTENT PDF ANNOTATIONS & BOOKMARKS (SEPARATE FROM SOURCE PDF)
  // =========================================================================

  const pdfAnnotations = useMemo(() => state.pdfAnnotations ?? [], [state.pdfAnnotations]);
  const pdfBookmarks = useMemo(() => state.pdfBookmarks ?? [], [state.pdfBookmarks]);

  const addPdfAnnotation = useCallback(
    (input: {
      documentId: string;
      driveFileId?: string;
      fileName: string;
      subjectId?: string;
      lessonId?: string;
      chapterId?: string;
      chapterLabel?: string;
      pageNumber: number;
      printedPageNumber?: string;
      quoteText: string;
      noteText?: string;
      color: AnnotationColor;
      style: 'highlight' | 'underline';
      rects: PdfHighlightRect[];
      tags?: string[];
    }): PdfAnnotation => {
      const now = new Date().toISOString();
      const annotation: PdfAnnotation = {
        id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        documentId: input.documentId,
        driveFileId: input.driveFileId,
        fileName: input.fileName,
        subjectId: input.subjectId,
        lessonId: input.lessonId,
        chapterId: input.chapterId,
        chapterLabel: input.chapterLabel,
        pageNumber: input.pageNumber,
        printedPageNumber: input.printedPageNumber,
        quoteText: input.quoteText.trim(),
        noteText: (input.noteText ?? '').trim(),
        color: input.color,
        style: input.style,
        rects: input.rects,
        tags: input.tags ?? [],
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        pdfAnnotations: [annotation, ...(prev.pdfAnnotations ?? [])],
      }));
      pushToast({
        title: input.style === 'underline' ? 'Trecho sublinhado salvo' : 'Marcação salva em Minhas anotações',
        description: `${input.fileName} · p. ${input.pageNumber}`,
        tone: 'mint',
      });
      return annotation;
    },
    [pushToast]
  );

  const updatePdfAnnotation = useCallback(
    (
      id: string,
      updates: Partial<
        Pick<
          PdfAnnotation,
          'noteText' | 'color' | 'style' | 'tags' | 'chapterId' | 'chapterLabel' | 'subjectId' | 'lessonId'
        >
      >
    ) => {
      setState((prev) => ({
        ...prev,
        pdfAnnotations: (prev.pdfAnnotations ?? []).map((ann) =>
          ann.id === id ? { ...ann, ...updates, updatedAt: new Date().toISOString() } : ann
        ),
      }));
    },
    []
  );

  const deletePdfAnnotation = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        pdfAnnotations: (prev.pdfAnnotations ?? []).filter((ann) => ann.id !== id),
      }));
      pushToast({
        title: 'Anotação removida',
        tone: 'lavender',
      });
    },
    [pushToast]
  );

  const togglePdfBookmark = useCallback(
    (input: {
      documentId: string;
      driveFileId?: string;
      fileName: string;
      subjectId?: string;
      lessonId?: string;
      pageNumber: number;
      label?: string;
    }): boolean => {
      const exists = (state.pdfBookmarks ?? []).find(
        (bm) => bm.documentId === input.documentId && bm.pageNumber === input.pageNumber
      );
      if (exists) {
        setState((prev) => ({
          ...prev,
          pdfBookmarks: (prev.pdfBookmarks ?? []).filter((bm) => bm.id !== exists.id),
        }));
        pushToast({
          title: `Marcador da página ${input.pageNumber} removido`,
          tone: 'lavender',
        });
        return false;
      }

      const bm: PdfBookmark = {
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        documentId: input.documentId,
        driveFileId: input.driveFileId,
        fileName: input.fileName,
        subjectId: input.subjectId,
        lessonId: input.lessonId,
        pageNumber: input.pageNumber,
        label: input.label?.trim() || `Página ${input.pageNumber} · ${input.fileName}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        pdfBookmarks: [bm, ...(prev.pdfBookmarks ?? [])],
      }));
      pushToast({
        title: `Página ${input.pageNumber} marcada nos favoritos`,
        tone: 'mint',
      });
      return true;
    },
    [state.pdfBookmarks, pushToast]
  );

  const updatePdfBookmark = useCallback((id: string, label: string) => {
    setState((prev) => ({
      ...prev,
      pdfBookmarks: (prev.pdfBookmarks ?? []).map((bm) =>
        bm.id === id ? { ...bm, label: label.trim() || bm.label } : bm
      ),
    }));
  }, []);

  // =========================================================================
  // PHASE 3: SPECIAL INAUGURAL LESSON (AULA 00) — SEPARATE FROM EXAM STATS
  // =========================================================================

  const inauguralLesson = useMemo(
    () => state.inauguralLesson ?? createInitialInauguralLessonState(),
    [state.inauguralLesson]
  );

  const saveInauguralVisit = useCallback((chapterId: string) => {
    setState((prev) => {
      const curr = prev.inauguralLesson ?? createInitialInauguralLessonState();
      if (curr.lastVisitedChapterId === chapterId) return prev;
      return {
        ...prev,
        inauguralLesson: {
          ...curr,
          lastVisitedChapterId: chapterId,
        },
      };
    });
  }, []);

  const saveInauguralChallengeDraft = useCallback((answers: Record<string, string>) => {
    setState((prev) => {
      const curr = prev.inauguralLesson ?? createInitialInauguralLessonState();
      return {
        ...prev,
        inauguralLesson: {
          ...curr,
          challengeAnswers: {
            ...(curr.challengeAnswers ?? {}),
            ...answers,
          },
          lastVisitedChapterId: 'aula00-cap-7',
        },
      };
    });
  }, []);

  const markInauguralChapterDone = useCallback((chapterId: string) => {
    setState((prev) => {
      const curr = prev.inauguralLesson ?? createInitialInauguralLessonState();
      const nextCompleted = curr.completedChapterIds.includes(chapterId)
        ? curr.completedChapterIds
        : [...curr.completedChapterIds, chapterId];
      return {
        ...prev,
        inauguralLesson: {
          ...curr,
          completedChapterIds: nextCompleted,
          lastVisitedChapterId: chapterId,
        },
      };
    });
  }, []);

  const recordInauguralFlashcardReview = useCallback((cardId: string) => {
    setState((prev) => {
      const curr = prev.inauguralLesson ?? createInitialInauguralLessonState();
      if (curr.flashcardsReviewedIds.includes(cardId)) return prev;
      return {
        ...prev,
        inauguralLesson: {
          ...curr,
          flashcardsReviewedIds: [...curr.flashcardsReviewedIds, cardId],
        },
      };
    });
  }, []);

  const submitInauguralChallenge = useCallback(
    (answers: Record<string, string>, score: number, total: number) => {
      const alreadyUnlocked = Boolean(state.inauguralLesson?.achievementUnlockedAt);
      const nowIso = new Date().toISOString();

      setState((prev) => {
        const curr = prev.inauguralLesson ?? createInitialInauguralLessonState();
        const completedChapters = Array.from(
          new Set([...curr.completedChapterIds, 'aula00-cap-7'])
        );

        const nextAchievements = prev.achievements.map((a) =>
          a.id === 'ach-jornada-comecou' && !a.unlockedAt
            ? { ...a, unlockedAt: nowIso }
            : a
        );

        const hasRewardEvent = prev.rewardEvents.some(
          (e) => e.uniqueKey === 'inaugural:ach-jornada-comecou'
        );

        // Award +100 XP one time for the inaugural achievement without inflating official exam readiness stats or streak
        const nextXp = hasRewardEvent ? prev.xp : prev.xp + 100;
        const nextRewardEvents: RewardEvent[] = hasRewardEvent
          ? prev.rewardEvents
          : [
              {
                id: `rew-inaugural-${Date.now()}`,
                uniqueKey: 'inaugural:ach-jornada-comecou',
                source: 'aula_inaugural' as const,
                xp: 100,
                label: 'Conquista Inaugural: Minha jornada começou (Aula 00)',
                timestamp: nowIso,
                dateKey: todayKey,
                isDemo: false,
              },
              ...prev.rewardEvents,
            ].slice(0, 400);

        return {
          ...prev,
          xp: nextXp,
          achievements: nextAchievements,
          rewardEvents: nextRewardEvents,
          inauguralLesson: {
            ...curr,
            completedChapterIds: completedChapters,
            challengeAnswers: answers,
            challengeCompletedAt: nowIso,
            challengeScore: score,
            achievementUnlockedAt: curr.achievementUnlockedAt ?? nowIso,
          },
        };
      });

      if (!alreadyUnlocked) {
        playFeedbackSound('milestone', state.settings.soundEffects);
        launchSubtleConfetti(
          state.settings.celebrationsEnabled,
          state.settings.reducedMotion
        );
        pushToast({
          title: 'Conquista desbloqueada: Minha jornada começou · +100 XP',
          description: `Você concluiu o Primeiro Desafio da Aula 00 (${score}/${total}). Este resultado é inaugural e não altera suas estatísticas oficiais de prontidão.`,
          tone: 'mint',
        });
      } else {
        pushToast({
          title: `Desafio inaugural revisado (${score}/${total})`,
          description: 'Conquista inaugural já desbloqueada anteriormente.',
          tone: 'lavender',
        });
      }
    },
    [
      state.inauguralLesson?.achievementUnlockedAt,
      state.settings.soundEffects,
      state.settings.celebrationsEnabled,
      state.settings.reducedMotion,
      todayKey,
      pushToast,
    ]
  );

  // =========================================================================
  // PHASE 3: COMMITMENT MODE ("MODO COMPROMISSO")
  // =========================================================================

  const commitment = useMemo(
    () => state.commitment ?? createInitialCommitmentState(),
    [state.commitment]
  );

  const proactiveReminderStatus = useMemo(
    () =>
      getProactiveReminderStatus({
        todayKey,
        currentHourSaoPaulo: getSaoPauloHour(),
        todayLog,
        todayMissions,
        commitment,
        scheduleOverrides: state.scheduleOverrides,
      }),
    [todayKey, todayLog, todayMissions, commitment, state.scheduleOverrides]
  );

  const openCommitmentPinModal = useCallback(() => {
    setCommitmentPinModalOpen(true);
  }, []);

  const dismissCommitmentPinModal = useCallback(() => {
    pendingLessonAfterPin.current = null;
    setCommitmentPinModalOpen(false);
  }, []);

  const updateCommitmentConfig = useCallback(
    (partial: Partial<CommitmentConfig>) => {
      setState((prev) => {
        const curr = prev.commitment ?? createInitialCommitmentState();
        const nextConfig: CommitmentConfig = { ...curr.config, ...partial };
        return {
          ...prev,
          commitment: {
            ...curr,
            config: nextConfig,
            // If user disables commitment mode or disables PIN barrier, clear pending modal
            pendingPinViolationId:
              !nextConfig.enabled || !nextConfig.pinEnabled
                ? null
                : curr.pendingPinViolationId,
          },
        };
      });
      pushToast({
        title: 'Configurações do Modo compromisso atualizadas',
        tone: 'lavender',
      });
    },
    [pushToast]
  );

  const acknowledgeCommitmentPin = useCallback(
    (pin: string): { ok: boolean; error?: string } => {
      const result = acknowledgeCommitmentViolationWithPin(state, pin);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      setState(result.nextState);
      setCommitmentPinModalOpen(false);
      pushToast({
        title: 'Compromisso confirmado · Acesso às aulas restaurado',
        description: 'Retome seu plano no seu ritmo e confira a Missão de Recuperação disponível.',
        tone: 'mint',
      });

      const pending = pendingLessonAfterPin.current;
      pendingLessonAfterPin.current = null;
      if (pending) {
        setState((prev) => ({ ...prev, activeLessonId: pending.lessonId }));
        setActiveLessonStage(pending.stage);
        setActiveSectionRaw('trilha');
        setIsLessonReaderOpen(true);
      }
      return { ok: true };
    },
    [state, pushToast]
  );

  const registerCommitmentException = useCallback(
    (params: {
      dateKey: string;
      type: CommitmentExceptionType;
      reason: string;
      rescheduledToDateKey?: string;
    }) => {
      const nowIso = new Date().toISOString();
      const cleanReason = params.reason.trim() || EXCEPTION_TYPE_LABELS[params.type];

      setState((prev) => {
        const curr = prev.commitment ?? createInitialCommitmentState();
        const newException = {
          id: `exc-${params.dateKey}-${Date.now()}`,
          dateKey: params.dateKey,
          type: params.type,
          reason: cleanReason,
          rescheduledToDateKey: params.rescheduledToDateKey,
          createdAt: nowIso,
        };

        // If an active penalty already existed for this date, automatically waive/reverse it and restore XP
        const existingPenalty = curr.penaltyLedger.find(
          (p) => p.dateKey === params.dateKey && p.exceptionStatus === 'ativa'
        );

        let nextXp = prev.xp;
        let nextLedger = curr.penaltyLedger;
        let nextPendingPin = curr.pendingPinViolationId;

        if (existingPenalty) {
          nextXp += existingPenalty.deductedXp;
          nextLedger = curr.penaltyLedger.map((entry) =>
            entry.id === existingPenalty.id
              ? {
                  ...entry,
                  exceptionStatus: 'abonada' as const,
                  reversalReason: `Exceção registrada (${EXCEPTION_TYPE_LABELS[params.type]}): ${cleanReason}`,
                  reversedAt: nowIso,
                }
              : entry
          );
          if (nextPendingPin === existingPenalty.id) {
            nextPendingPin = null;
          }
        }

        // If user marked a protected/rest day without penalty, protect it cleanly
        const nextOverrides = { ...prev.scheduleOverrides };
        if (params.type === 'descanso_programado' || params.type === 'doenca_emergencia') {
          nextOverrides[params.dateKey] = 0;
        }

        return {
          ...prev,
          xp: nextXp,
          scheduleOverrides: nextOverrides,
          commitment: {
            ...curr,
            exceptions: [
              newException,
              ...curr.exceptions.filter((ex) => ex.dateKey !== params.dateKey),
            ],
            penaltyLedger: nextLedger,
            pendingPinViolationId: nextPendingPin,
          },
        };
      });

      setCommitmentPinModalOpen(false);
      pushToast({
        title: `Exceção registrada para ${params.dateKey}`,
        description: `${EXCEPTION_TYPE_LABELS[params.type]} · Dia protegido contra penalidades do Modo compromisso.`,
        tone: 'mint',
      });
    },
    [pushToast]
  );

  const reverseCommitmentPenalty = useCallback(
    (penaltyId: string, reversalReason: string) => {
      let restored = 0;
      setState((prev) => {
        const res = reverseCommitmentPenaltyEntry(prev, penaltyId, reversalReason);
        restored = res.restoredXp;
        return res.nextState;
      });
      pushToast({
        title: `Penalidade revertida · +${restored} XP restaurado`,
        description: 'O registro permanece auditável no livro de compromisso com status "Revertida".',
        tone: 'mint',
      });
    },
    [pushToast]
  );

  const completeRecoveryTask = useCallback(
    (missionId: string) => {
      setState((prev) => {
        const curr = prev.commitment ?? createInitialCommitmentState();
        const target = curr.recoveryMissions.find((m) => m.id === missionId);
        if (!target || target.completed) return prev;

        const nextCount = Math.min(target.targetTasks, target.completedTasks + 1);
        const nowDone = nextCount >= target.targetTasks;
        const nowIso = new Date().toISOString();

        const nextMissions = curr.recoveryMissions.map((m) =>
          m.id === missionId
            ? {
                ...m,
                completedTasks: nextCount,
                completed: nowDone,
                completedAt: nowDone ? nowIso : undefined,
              }
            : m
        );

        let nextXp = prev.xp;
        let nextRewards = prev.rewardEvents;
        if (nowDone) {
          const uniqueKey = `recovery_mission:${missionId}`;
          if (!prev.rewardEvents.some((e) => e.uniqueKey === uniqueKey)) {
            nextXp += target.xpBonus;
            nextRewards = [
              {
                id: `rew-rec-${Date.now()}`,
                uniqueKey,
                source: 'missao_recuperacao' as const,
                xp: target.xpBonus,
                label: `Missão de Recuperação concluída (${target.forMissedDateKey})`,
                timestamp: nowIso,
                dateKey: todayKey,
                isDemo: false,
              },
              ...prev.rewardEvents,
            ].slice(0, 400);
          }
        }

        return {
          ...prev,
          xp: nextXp,
          rewardEvents: nextRewards,
          commitment: {
            ...curr,
            recoveryMissions: nextMissions,
          },
        };
      });

      pushToast({
        title: 'Progresso registrado na Missão de Recuperação',
        description: 'Excelente retomada — consistência gentil reconstrói seu ritmo.',
        tone: 'mint',
      });
    },
    [todayKey, pushToast]
  );

  const importFullState = useCallback(
    (newState: StudyAppState) => {
      setState({
        ...newState,
        version: Math.max(3, newState.version ?? 3),
        pdfAnnotations: newState.pdfAnnotations ?? [],
        pdfBookmarks: newState.pdfBookmarks ?? [],
        commitment: newState.commitment
          ? {
              ...createInitialCommitmentState(),
              ...newState.commitment,
              config: {
                ...DEFAULT_COMMITMENT_CONFIG,
                ...(newState.commitment.config ?? {}),
              },
            }
          : createInitialCommitmentState(),
        inauguralLesson: newState.inauguralLesson
          ? {
              ...createInitialInauguralLessonState(),
              ...newState.inauguralLesson,
            }
          : createInitialInauguralLessonState(),
      });
      pushToast({
        title: 'Backup importado com sucesso',
        description:
          'Seu progresso, anotações em PDF, marcadores, Modo compromisso e histórico foram restaurados.',
        tone: 'mint',
      });
    },
    [pushToast]
  );

  const resetDemoState = useCallback(() => {
    const fresh = createInitialStudyState();
    setState(fresh);
    pushToast({
      title: 'Dados demonstrativos restaurados',
      description: 'O ambiente voltou ao estado inicial de demonstração.',
      tone: 'lavender',
    });
  }, [pushToast]);

  // =========================================================================
  // PHASE 4: CLOUD CACHE HELPERS, OFFLINE MODE TOGGLE & PER-SUBJECT DOWNLOADS
  // =========================================================================

  const syncNowToDriveCloud = useCallback(async () => {
    if (state.settings.offlineMode) {
      pushToast({
        title: 'Modo offline ativo',
        description: 'Desative o Modo offline no cabeçalho para sincronizar com a nuvem.',
        tone: 'gold',
      });
      return;
    }
    setCloudSyncStatus('syncing');
    try {
      const fsSavedAt = await pushStateToFirestoreCloud(state);
      let token = getDriveAccessToken();
      if (!token) {
        token = await trySilentDriveTokenRefresh();
      }
      if (token) {
        const saved = await saveStateToDriveCloud(token, state).catch(() => null);
        setLastCloudSyncAt(fsSavedAt ?? saved?.modifiedTime ?? new Date().toISOString());
        await syncGoogleDriveFolder(token);
        await refreshCacheStats();
      } else if (fsSavedAt) {
        setLastCloudSyncAt(fsSavedAt);
      } else {
        await connectDriveAccount();
        return;
      }
      setCloudSyncStatus('synced');
      pushToast({
        title: 'Sincronizado na nuvem unificada',
        description: 'Aulas, textos do Prof. Caio, grifos e progresso atualizados para todos os aparelhos.',
        tone: 'mint',
      });
    } catch (err) {
      setCloudSyncStatus('error');
      pushToast({
        title: 'Falha ao sincronizar com a nuvem',
        description: err instanceof Error ? err.message : 'Tente sincronizar novamente em instantes.',
        tone: 'pink',
      });
    }
  }, [
    state,
    connectDriveAccount,
    syncGoogleDriveFolder,
    refreshCacheStats,
    pushToast,
    pushStateToFirestoreCloud,
  ]);

  const toggleOfflineMode = useCallback(async () => {
    const turningOn = !state.settings.offlineMode;
    if (turningOn) {
      // Snapshot state locally immediately so all lessons, questions, flashcards & notes work offline
      const nextSnapshot: StudyAppState = {
        ...state,
        settings: { ...state.settings, offlineMode: true },
      };
      saveStateToLocalStorage(nextSnapshot, { mirrorIndexedDb: true });
      setState(nextSnapshot);
      setCloudSyncStatus('offline');
      const packCount = Object.keys(state.offlineSubjectPacks ?? {}).length;
      pushToast({
        title: 'Modo offline ativado',
        description:
          packCount > 0
            ? `Você tem ${packCount} disciplina(s) baixada(s) com PDFs para estudo sem internet.`
            : 'Você pode estudar aulas, questões, flashcards e anotações sem internet. Baixe disciplinas na Trilha ou Biblioteca para incluir os PDFs.',
        tone: 'gold',
      });
    } else {
      const onlineSnapshot: StudyAppState = {
        ...state,
        settings: {
          ...state.settings,
          offlineMode: false,
          driveAutoSyncOnOpen: true,
        },
      };
      setState(onlineSnapshot);
      setCloudSyncStatus('syncing');
      try {
        const fsSavedAt = await pushStateToFirestoreCloud(onlineSnapshot);
        let token = getDriveAccessToken();
        if (!token) {
          token = await trySilentDriveTokenRefresh();
        }
        if (token) {
          await saveStateToDriveCloud(token, onlineSnapshot).catch(() => undefined);
          await syncGoogleDriveFolder(token);
          await refreshCacheStats();
        }
        if (fsSavedAt || token) {
          setLastCloudSyncAt(fsSavedAt ?? new Date().toISOString());
          setCloudSyncStatus('synced');
          pushToast({
            title: 'Modo online retomado · Nuvem sincronizada',
            description: 'Alterações feitas offline foram enviadas para todos os seus aparelhos.',
            tone: 'mint',
          });
        } else {
          setCloudSyncStatus('disconnected');
          pushToast({
            title: 'Modo online retomado',
            description: 'Entre com sua conta Google para sincronizar alterações feitas offline.',
            tone: 'lavender',
          });
        }
      } catch {
        setCloudSyncStatus('error');
        pushToast({
          title: 'Modo online retomado',
          description: 'Não foi possível enviar as alterações agora. Tentaremos novamente automaticamente.',
          tone: 'gold',
        });
      }
    }
  }, [state, syncGoogleDriveFolder, refreshCacheStats, pushToast, pushStateToFirestoreCloud]);

  const clearUnusedPcCaches = useCallback(async () => {
    // Preserve ONLY explicitly downloaded offline subject documents & manual local uploads
    const preserve = new Set<string>();
    for (const pack of Object.values(state.offlineSubjectPacks ?? {})) {
      for (const dId of pack.documentIds) preserve.add(dId);
      for (const eId of pack.extractedIds) preserve.add(eId);
    }
    for (const doc of state.libraryDocuments) {
      if (doc.sourceType === 'upload_local') preserve.add(doc.id);
    }
    await clearLocalPcCaches(preserve);
    await refreshCacheStats();
    pushToast({
      title: 'Caches temporários do computador limpos',
      description: 'Seus caches principais seguem salvos no Google Drive e seus pacotes offline escolhidos foram preservados.',
      tone: 'mint',
    });
  }, [state.offlineSubjectPacks, state.libraryDocuments, refreshCacheStats, pushToast]);

  const downloadSubjectOffline = useCallback(
    async (subjectId: string) => {
      const subject = state.subjects.find((s) => s.id === subjectId);
      if (!subject) return;

      const subjectLessons = state.lessons.filter((l) => l.subjectId === subjectId);
      const subjectDocs = state.libraryDocuments.filter(
        (d) =>
          d.subjectId === subjectId &&
          (d.sourceType === 'google_drive' || d.sourceType === 'upload_local')
      );
      const driveDocs = subjectDocs.filter(
        (d) => d.sourceType === 'google_drive' && d.driveFileId
      );

      const token = getDriveAccessToken();
      if (driveDocs.length > 0 && !token && !state.settings.offlineMode) {
        pushToast({
          title: 'Conecte o Google Drive para baixar os PDFs desta disciplina',
          description:
            'As aulas já ficam disponíveis offline, mas para incluir os PDFs originais do Drive reconecte sua conta primeiro.',
          tone: 'gold',
        });
      }

      setDownloadingSubjectId(subjectId);
      setDownloadProgressLabel('Preparando aulas e exercícios...');

      const downloadedDocIds: string[] = [];
      const downloadedExtractedIds: string[] = [];
      let totalBytes = 0;

      // Estimate lesson JSON footprint
      try {
        totalBytes += JSON.stringify(subjectLessons).length;
      } catch {
        // ignore
      }

      try {
        for (let i = 0; i < subjectDocs.length; i++) {
          const doc = subjectDocs[i];
          setDownloadProgressLabel(
            `Baixando material ${i + 1}/${subjectDocs.length}: ${doc.fileName}`
          );

          // Check if already stored locally
          const existingBuf = await getPdfArrayBuffer(doc.id);
          if (existingBuf) {
            downloadedDocIds.push(doc.id);
            totalBytes += existingBuf.byteLength;
          } else if (doc.sourceType === 'google_drive' && doc.driveFileId && token && !state.settings.offlineMode) {
            try {
              const buf = await fetchDrivePdfArrayBufferDirect(
                token,
                doc.driveFileId,
                doc.mimeType ?? 'application/pdf'
              );
              await savePdfArrayBuffer(doc.id, doc.fileName, buf);
              downloadedDocIds.push(doc.id);
              totalBytes += buf.byteLength;
            } catch {
              // continue downloading remaining documents
            }
          }

          // Also download extracted text cache from Drive into IndexedDB for offline processing/search
          const existingExt = await getExtractedDocument(doc.id);
          if (existingExt) {
            downloadedExtractedIds.push(doc.id);
          } else if (token && !state.settings.offlineMode) {
            const cloudExt = await loadExtractedFromDriveCloud(token, doc.id);
            if (cloudExt) {
              await saveExtractedDocument(cloudExt);
              downloadedExtractedIds.push(doc.id);
              try {
                totalBytes += JSON.stringify(cloudExt).length;
              } catch {
                // ignore
              }
            }
          }
        }

        const pack: OfflineSubjectPack = {
          subjectId,
          downloadedAt: new Date().toISOString(),
          lessonIds: subjectLessons.map((l) => l.id),
          documentIds: downloadedDocIds,
          extractedIds: downloadedExtractedIds,
          totalBytes,
        };

        setState((prev) => {
          const nextState: StudyAppState = {
            ...prev,
            offlineSubjectPacks: {
              ...(prev.offlineSubjectPacks ?? {}),
              [subjectId]: pack,
            },
          };
          saveStateToLocalStorage(nextState, { mirrorIndexedDb: true });
          return nextState;
        });

        await refreshCacheStats();
        const mb = (totalBytes / (1024 * 1024)).toFixed(1);
        pushToast({
          title: `${subject.shortName} pronta para estudo offline`,
          description: `${subjectLessons.length} aula(s) e ${downloadedDocIds.length} PDF(s) salvos para acesso sem internet (${mb} MB).`,
          tone: 'mint',
        });
      } finally {
        setDownloadingSubjectId(null);
        setDownloadProgressLabel(null);
      }
    },
    [
      state.subjects,
      state.lessons,
      state.libraryDocuments,
      state.settings.offlineMode,
      refreshCacheStats,
      pushToast,
    ]
  );

  const removeSubjectOffline = useCallback(
    async (subjectId: string) => {
      const subject = state.subjects.find((s) => s.id === subjectId);
      const pack = state.offlineSubjectPacks?.[subjectId];
      if (!pack) return;

      // Delete only Google Drive downloaded PDFs & extracted caches from local PC (never touch Google Drive or manual local uploads!)
      const localUploadIds = new Set(
        state.libraryDocuments
          .filter((d) => d.sourceType === 'upload_local')
          .map((d) => d.id)
      );
      for (const docId of pack.documentIds) {
        if (!localUploadIds.has(docId)) {
          await deletePdfBlob(docId);
        }
      }
      for (const extId of pack.extractedIds) {
        await deleteExtractedDocument(extId);
      }

      setState((prev) => {
        const nextPacks = { ...(prev.offlineSubjectPacks ?? {}) };
        delete nextPacks[subjectId];
        return {
          ...prev,
          offlineSubjectPacks: nextPacks,
        };
      });

      await refreshCacheStats();
      pushToast({
        title: `Download offline removido · ${subject?.shortName ?? 'Disciplina'}`,
        description: 'Espaço liberado no computador. Todos os seus arquivos continuam seguros no Google Drive.',
        tone: 'lavender',
      });
    },
    [
      state.subjects,
      state.offlineSubjectPacks,
      state.libraryDocuments,
      refreshCacheStats,
      pushToast,
    ]
  );

  const value: StudyContextValue = {
    state,
    activeSection,
    setActiveSection,
    openLesson,
    isLessonReaderOpen,
    closeLessonReader,
    activeLessonStage,
    setActiveLessonStage,
    toasts,
    dismissToast,
    pushToast,
    todayKey,
    isPrepDay,
    isRestDay,
    isExamDay,
    todayLog,
    todayMissions,
    optionalPrepChecklist,
    levelInfo,
    dueFlashcards,
    officialDueFlashcards,
    activeMistakesList,
    recoveredMistakesList,
    officialActiveMistakesList,
    officialRecoveredMistakesList,
    officialExamSessions,
    demoExamSessionsCount,
    demoActivityExcludedCount,
    totalStudyMinutes,
    overallNetScore,
    syllabusCoveragePct,
    subjectCoverageMap,
    subjectMasteryMap,
    adaptiveSchedule,
    scheduleFeasibility,
    lessonScheduleMap,
    getLessonStatus,
    getLessonUnlockChecklist,
    updateSettings,
    moveSubjectPriority,
    setDayBudgetOverride,
    markStageComplete,
    completeChapter,
    completeRecallPrompt,
    recordLessonPracticeResult,
    submitExamSession,
    updateMistakeMetadata,
    reviewFlashcard,
    addFlashcard,
    saveEssayDraft,
    submitEssayRevision,
    uploadLocalPdf,
    updateLibraryDocument,
    removeLibraryDocument,
    driveAuthChecking,
    isSessionAuthorized,
    driveUser,
    driveRememberedEmail,
    driveConnected,
    driveAuthLoading,
    driveSyncing,
    driveAuthError,
    connectDriveAccount,
    disconnectDriveAccount,
    syncGoogleDriveFolder,
    extractDocumentContent,
    generateLessonFromDocument,
    rebuildLessonTextFromPdf,
    rewriteChapterWithGemini,
    rewriteLessonWithGemini,
    rewritingLessonProgress,
    batchExtractState,
    extractAndPrepareAllDriveDocuments,
    cancelBatchExtractAll,
    pauseProcessingJob,
    removeProcessingJob,
    clearLessonReauditFlag,
    updateAuditItem,
    addAuditItem,
    togglePomodoro,
    resetPomodoro,
    switchPomodoroPhase,
    emergencyPausePomodoro,
    setPomodoroFullscreen,
    setDistractionFree,
    setPomodoroDurations,
    recordAiUsage,
    pdfViewerRequest,
    openSourceReference,
    openPdfDocument,
    closePdfViewer,
    returnHighlightAnchorId,
    jumpBackToLessonExplanation,
    fluctuatePromptRequest,
    askFluctuateFromSelection,
    clearFluctuatePromptRequest,
    pdfAnnotations,
    pdfBookmarks,
    addPdfAnnotation,
    updatePdfAnnotation,
    deletePdfAnnotation,
    togglePdfBookmark,
    updatePdfBookmark,
    inauguralLesson,
    saveInauguralVisit,
    saveInauguralChallengeDraft,
    markInauguralChapterDone,
    recordInauguralFlashcardReview,
    submitInauguralChallenge,
    commitment,
    proactiveReminderStatus,
    commitmentPinModalOpen,
    openCommitmentPinModal,
    dismissCommitmentPinModal,
    updateCommitmentConfig,
    acknowledgeCommitmentPin,
    registerCommitmentException,
    reverseCommitmentPenalty,
    completeRecoveryTask,
    offlineMode,
    browserOnline,
    toggleOfflineMode,
    cloudSyncStatus,
    lastCloudSyncAt,
    driveCloudCacheStats,
    localPcCacheStats,
    refreshCacheStats,
    syncNowToDriveCloud,
    clearUnusedPcCaches,
    loadExtractedDocumentSmart,
    offlineSubjectPacks,
    downloadingSubjectId,
    downloadProgressLabel,
    downloadSubjectOffline,
    removeSubjectOffline,
    importFullState,
    resetDemoState,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) {
    throw new Error('useStudy deve ser usado dentro de StudyProvider.');
  }
  return ctx;
}
