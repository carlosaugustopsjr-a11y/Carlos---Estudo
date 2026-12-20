import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { createInitialStudyState } from '../data/demoData';
import type { ContentOrigin, Lesson, StudyAppState } from '../types/study';
import { app, auth, AUTHORIZED_USER_EMAIL } from './googleDriveAuth';

/* CRITICAL: Explicitly pass firestoreDatabaseId from firebase-applet-config.json */
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export const STATE_SECTION_IDS = [
  'profile_settings',
  'progress_logs',
  'inaugural',
  'library_catalog',
  'flashcards',
  'questions',
  'annotations_notes',
  'essays_mistakes',
  'audit_calendar',
] as const;

export type StateSectionId = (typeof STATE_SECTION_IDS)[number];

const VALID_ORIGINS: ReadonlySet<ContentOrigin> = new Set<ContentOrigin>([
  'demonstracao',
  'usuario',
  'ia_aguardando_auditoria',
  'auditado',
]);

export interface FirestoreSyncHashes {
  profileExists: boolean;
  profileHash: string;
  sections: Record<string, string>;
  lessons: Record<string, string>;
  existingSections: Record<string, boolean>;
  existingLessons: Record<string, boolean>;
}

export function createEmptyFirestoreSyncHashes(): FirestoreSyncHashes {
  return {
    profileExists: false,
    profileHash: '',
    sections: {},
    lessons: {},
    existingSections: {},
    existingLessons: {},
  };
}

/** Fast deterministic non-crypto hash producing ^[a-zA-Z0-9_-]+$ <= 32 chars */
function computeFingerprint(input: unknown): string {
  const str = JSON.stringify(input) ?? '';
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const a = (h1 >>> 0).toString(36);
  const b = (h2 >>> 0).toString(36);
  return `h_${a}_${b}_${str.length.toString(36)}`.slice(0, 64);
}

/**
 * Converts any arbitrary lesson or subject ID into a strict blueprint-compliant ID:
 * matches ^[a-zA-Z0-9_\-]+$ and length 1..maxLen.
 */
export function toSafeFirestoreId(rawId: string, maxLen = 128): string {
  const trimmed = (rawId ?? '').trim();
  if (
    trimmed.length >= 1 &&
    trimmed.length <= maxLen &&
    /^[a-zA-Z0-9_-]+$/.test(trimmed)
  ) {
    return trimmed;
  }
  const cleaned = trimmed
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const suffix = computeFingerprint(trimmed).slice(0, 14);
  const base = cleaned.slice(0, Math.max(1, maxLen - suffix.length - 1)) || 'id';
  return `${base}_${suffix}`.slice(0, maxLen);
}

/**
 * Firestore rejects `undefined` values AND direct nested arrays (e.g., ComparativeTable.rows: string[][]).
 * We recursively strip `undefined` and wrap any array element that is itself an array inside a native
 * Firestore Map `{ __fsNestedArray: true, items: [...] }` — keeping 100% native Maps/Lists (NO JSON.stringify).
 */
function encodeForFirestore(value: unknown, insideArray = false): unknown {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    const encodedItems = value
      .filter((item) => item !== undefined)
      .map((item) => encodeForFirestore(item, true));
    if (insideArray) {
      return {
        __fsNestedArray: true,
        items: encodedItems,
      };
    }
    return encodedItems;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      // Preserve empty keys safety
      if (!k) continue;
      out[k] = encodeForFirestore(v, false);
    }
    return out;
  }
  return null;
}

function decodeFromFirestore(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => decodeFromFirestore(item));
  }
  if (typeof value === 'object') {
    const rec = value as Record<string, unknown>;
    if (rec.__fsNestedArray === true && Array.isArray(rec.items)) {
      return rec.items.map((item) => decodeFromFirestore(item));
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rec)) {
      out[k] = decodeFromFirestore(v);
    }
    return out;
  }
  return value;
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  const nonEmpty = s.length > 0 ? s : fallback;
  return nonEmpty.slice(0, maxLen);
}

function clampNumber(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, n));
}

function timestampToIso(ts: unknown): string | null {
  if (!ts) return null;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return null;
}

/**
 * Builds the 9 bounded native-map state sections from a StudyAppState.
 * Excludes device-local offlineSubjectPacks and excludes lessons (stored individually in /lessons).
 */
function splitStateIntoSections(state: StudyAppState): Record<StateSectionId, Record<string, unknown>> {
  const sanitizedSettings = {
    ...state.settings,
    offlineMode: false,
  };

  return {
    profile_settings: {
      version: state.version ?? 4,
      settings: sanitizedSettings,
      subjects: state.subjects ?? [],
      activeLessonId: state.activeLessonId ?? '',
      pomodoro: {
        ...state.pomodoro,
        isRunning: false,
        fullscreenOpen: false,
      },
    },
    progress_logs: {
      xp: state.xp ?? 0,
      streakDays: state.streakDays ?? 0,
      longestStreak: state.longestStreak ?? 0,
      lastActiveDate: state.lastActiveDate ?? '',
      lessonProgress: state.lessonProgress ?? {},
      dailyLogs: state.dailyLogs ?? {},
      rewardEvents: (state.rewardEvents ?? []).slice(0, 400),
      achievements: state.achievements ?? [],
      weeklyChallenges: state.weeklyChallenges ?? [],
    },
    inaugural: {
      inauguralLesson: state.inauguralLesson ?? null,
    },
    library_catalog: {
      libraryDocuments: (state.libraryDocuments ?? []).map((docItem) => ({
        ...docItem,
        // Never sync device-local blob flags as true to other devices
        hasLocalBlob: false,
      })),
      driveSyncHistory: (state.driveSyncHistory ?? []).slice(0, 40),
      processingQueue: (state.processingQueue ?? []).slice(0, 80),
    },
    flashcards: {
      flashcards: state.flashcards ?? [],
    },
    questions: {
      questions: state.questions ?? [],
    },
    annotations_notes: {
      pdfAnnotations: state.pdfAnnotations ?? [],
      pdfBookmarks: state.pdfBookmarks ?? [],
    },
    essays_mistakes: {
      writingPrompts: state.writingPrompts ?? [],
      essays: state.essays ?? {},
      mistakes: state.mistakes ?? {},
      examSessions: (state.examSessions ?? []).slice(0, 250),
    },
    audit_calendar: {
      auditItems: state.auditItems ?? [],
      scheduleOverrides: state.scheduleOverrides ?? {},
      commitment: state.commitment ?? null,
    },
  };
}

/**
 * Defensive 1MB guard for a single Lesson document:
 * Firestore documents max out at 1,048,576 bytes. If a single lesson with rawSourceParagraphs
 * exceeds ~800KB, drop redundant rawSourceParagraphs from the cloud copy while keeping
 * all Prof. Caio Mendes rewritten paragraphs, takeaways, examples, tables & references.
 */
function prepareLessonForFirestore(lesson: Lesson): Record<string, unknown> {
  const encoded = encodeForFirestore(lesson) as Record<string, unknown>;
  const approxBytes = new TextEncoder().encode(JSON.stringify(encoded)).byteLength;
  if (approxBytes <= 820_000) {
    return encoded;
  }
  const trimmedLesson: Lesson = {
    ...lesson,
    chapters: (lesson.chapters ?? []).map((ch) => {
      const { rawSourceParagraphs: _drop, ...rest } = ch;
      return rest;
    }),
  };
  return encodeForFirestore(trimmedLesson) as Record<string, unknown>;
}

function reassembleStateFromDocs(
  profileData: Record<string, unknown> | null,
  sectionPayloads: Partial<Record<StateSectionId, Record<string, unknown>>>,
  lessons: Lesson[]
): StudyAppState {
  const base = createInitialStudyState();

  const profileSettings = sectionPayloads.profile_settings ?? {};
  const progressLogs = sectionPayloads.progress_logs ?? {};
  const inaugural = sectionPayloads.inaugural ?? {};
  const libraryCatalog = sectionPayloads.library_catalog ?? {};
  const flashcardsSec = sectionPayloads.flashcards ?? {};
  const questionsSec = sectionPayloads.questions ?? {};
  const annotationsSec = sectionPayloads.annotations_notes ?? {};
  const essaysMistakes = sectionPayloads.essays_mistakes ?? {};
  const auditCalendar = sectionPayloads.audit_calendar ?? {};

  const mergedLessons = lessons.length > 0 ? lessons : base.lessons;

  return {
    ...base,
    version:
      typeof profileSettings.version === 'number'
        ? profileSettings.version
        : typeof profileData?.schemaVersion === 'number'
        ? profileData.schemaVersion
        : base.version,
    settings: {
      ...base.settings,
      ...((profileSettings.settings as StudyAppState['settings'] | undefined) ?? {}),
      driveAuthorized: true,
      driveAutoSyncOnOpen: true,
      driveCloudCacheEnabled: true,
      offlineMode: false,
      freeLessonAccess: true,
    },
    subjects:
      Array.isArray(profileSettings.subjects) && profileSettings.subjects.length > 0
        ? (profileSettings.subjects as StudyAppState['subjects'])
        : base.subjects,
    activeLessonId:
      typeof profileSettings.activeLessonId === 'string' && profileSettings.activeLessonId
        ? profileSettings.activeLessonId
        : typeof profileData?.activeLessonId === 'string' && profileData.activeLessonId
        ? profileData.activeLessonId
        : base.activeLessonId,
    pomodoro: {
      ...base.pomodoro,
      ...((profileSettings.pomodoro as StudyAppState['pomodoro'] | undefined) ?? {}),
      isRunning: false,
      fullscreenOpen: false,
    },
    xp:
      typeof progressLogs.xp === 'number'
        ? progressLogs.xp
        : typeof profileData?.xp === 'number'
        ? profileData.xp
        : base.xp,
    streakDays:
      typeof progressLogs.streakDays === 'number'
        ? progressLogs.streakDays
        : typeof profileData?.streakDays === 'number'
        ? profileData.streakDays
        : base.streakDays,
    longestStreak:
      typeof progressLogs.longestStreak === 'number'
        ? progressLogs.longestStreak
        : typeof profileData?.longestStreak === 'number'
        ? profileData.longestStreak
        : base.longestStreak,
    lastActiveDate:
      typeof progressLogs.lastActiveDate === 'string'
        ? progressLogs.lastActiveDate
        : typeof profileData?.lastActiveDate === 'string'
        ? profileData.lastActiveDate
        : base.lastActiveDate,
    lessonProgress:
      (progressLogs.lessonProgress as StudyAppState['lessonProgress'] | undefined) ??
      base.lessonProgress,
    dailyLogs:
      (progressLogs.dailyLogs as StudyAppState['dailyLogs'] | undefined) ?? base.dailyLogs,
    rewardEvents:
      Array.isArray(progressLogs.rewardEvents)
        ? (progressLogs.rewardEvents as StudyAppState['rewardEvents'])
        : base.rewardEvents,
    achievements:
      Array.isArray(progressLogs.achievements) && progressLogs.achievements.length > 0
        ? (progressLogs.achievements as StudyAppState['achievements'])
        : base.achievements,
    weeklyChallenges:
      Array.isArray(progressLogs.weeklyChallenges) && progressLogs.weeklyChallenges.length > 0
        ? (progressLogs.weeklyChallenges as StudyAppState['weeklyChallenges'])
        : base.weeklyChallenges,
    inauguralLesson:
      (inaugural.inauguralLesson as StudyAppState['inauguralLesson'] | undefined) ??
      base.inauguralLesson,
    libraryDocuments:
      Array.isArray(libraryCatalog.libraryDocuments)
        ? (libraryCatalog.libraryDocuments as StudyAppState['libraryDocuments'])
        : base.libraryDocuments,
    driveSyncHistory:
      Array.isArray(libraryCatalog.driveSyncHistory)
        ? (libraryCatalog.driveSyncHistory as StudyAppState['driveSyncHistory'])
        : base.driveSyncHistory,
    processingQueue:
      Array.isArray(libraryCatalog.processingQueue)
        ? (libraryCatalog.processingQueue as StudyAppState['processingQueue'])
        : base.processingQueue,
    flashcards:
      Array.isArray(flashcardsSec.flashcards) && flashcardsSec.flashcards.length > 0
        ? (flashcardsSec.flashcards as StudyAppState['flashcards'])
        : base.flashcards,
    questions:
      Array.isArray(questionsSec.questions) && questionsSec.questions.length > 0
        ? (questionsSec.questions as StudyAppState['questions'])
        : base.questions,
    pdfAnnotations:
      Array.isArray(annotationsSec.pdfAnnotations)
        ? (annotationsSec.pdfAnnotations as StudyAppState['pdfAnnotations'])
        : base.pdfAnnotations,
    pdfBookmarks:
      Array.isArray(annotationsSec.pdfBookmarks)
        ? (annotationsSec.pdfBookmarks as StudyAppState['pdfBookmarks'])
        : base.pdfBookmarks,
    writingPrompts:
      Array.isArray(essaysMistakes.writingPrompts) && essaysMistakes.writingPrompts.length > 0
        ? (essaysMistakes.writingPrompts as StudyAppState['writingPrompts'])
        : base.writingPrompts,
    essays:
      (essaysMistakes.essays as StudyAppState['essays'] | undefined) ?? base.essays,
    mistakes:
      (essaysMistakes.mistakes as StudyAppState['mistakes'] | undefined) ?? base.mistakes,
    examSessions:
      Array.isArray(essaysMistakes.examSessions)
        ? (essaysMistakes.examSessions as StudyAppState['examSessions'])
        : base.examSessions,
    auditItems:
      Array.isArray(auditCalendar.auditItems) && auditCalendar.auditItems.length > 0
        ? (auditCalendar.auditItems as StudyAppState['auditItems'])
        : base.auditItems,
    scheduleOverrides:
      (auditCalendar.scheduleOverrides as StudyAppState['scheduleOverrides'] | undefined) ??
      base.scheduleOverrides,
    commitment:
      (auditCalendar.commitment as StudyAppState['commitment'] | undefined) ??
      base.commitment,
    lessons: mergedLessons,
    offlineSubjectPacks: {},
  };
}

function buildProfileUpdateFields(state: StudyAppState) {
  return {
    studentName: clampString(state.settings.studentName, 120, 'Carlos'),
    xp: clampNumber(state.xp, 0, 10_000_000, 0),
    streakDays: clampNumber(state.streakDays, 0, 3650, 0),
    longestStreak: clampNumber(state.longestStreak, 0, 3650, 0),
    lastActiveDate: clampString(state.lastActiveDate, 32, ''),
    activeLessonId: clampString(state.activeLessonId, 128, ''),
    schemaVersion: clampNumber(state.version, 1, 100, 4),
  };
}

/**
 * Loads the complete StudyAppState from Firebase Firestore for the verified user.
 * Enforces Master Gate check on /users/{uid} before listing bounded subcollections.
 */
export async function loadFullStateFromFirestore(uid: string): Promise<{
  found: boolean;
  state: StudyAppState | null;
  savedAt: string | null;
  hashes: FirestoreSyncHashes;
}> {
  const safeUid = toSafeFirestoreId(uid, 128);
  const hashes = createEmptyFirestoreSyncHashes();
  const profilePath = `users/${safeUid}`;

  let profileSnap;
  try {
    profileSnap = await getDoc(doc(db, 'users', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!profileSnap.exists()) {
    return { found: false, state: null, savedAt: null, hashes };
  }

  hashes.profileExists = true;
  const profileData = (profileSnap.data() ?? {}) as Record<string, unknown>;
  let latestIso = timestampToIso(profileData.updatedAt);

  // Compute profile hash for incremental change tracking
  hashes.profileHash = computeFingerprint({
    studentName: profileData.studentName ?? 'Carlos',
    xp: profileData.xp ?? 0,
    streakDays: profileData.streakDays ?? 0,
    longestStreak: profileData.longestStreak ?? 0,
    lastActiveDate: profileData.lastActiveDate ?? '',
    activeLessonId: profileData.activeLessonId ?? '',
    schemaVersion: profileData.schemaVersion ?? 4,
  });

  const sectionsPath = `users/${safeUid}/state`;
  const lessonsPath = `users/${safeUid}/lessons`;

  let sectionSnaps;
  try {
    const sectionsQuery = query(
      collection(db, 'users', safeUid, 'state'),
      where('ownerId', '==', safeUid),
      limit(20)
    );
    sectionSnaps = await getDocs(sectionsQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, sectionsPath);
  }

  let lessonSnaps;
  try {
    const lessonsQuery = query(
      collection(db, 'users', safeUid, 'lessons'),
      where('ownerId', '==', safeUid),
      limit(200)
    );
    lessonSnaps = await getDocs(lessonsQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, lessonsPath);
  }

  const sectionPayloads: Partial<Record<StateSectionId, Record<string, unknown>>> = {};
  sectionSnaps.forEach((docSnap) => {
    const data = docSnap.data();
    const secId = docSnap.id as StateSectionId;
    hashes.existingSections[secId] = true;
    if (typeof data.contentHash === 'string') {
      hashes.sections[secId] = data.contentHash;
    }
    const iso = timestampToIso(data.updatedAt);
    if (iso && (!latestIso || iso > latestIso)) {
      latestIso = iso;
    }
    if (data.payload && typeof data.payload === 'object') {
      sectionPayloads[secId] = decodeFromFirestore(data.payload) as Record<string, unknown>;
    }
  });

  const lessons: Lesson[] = [];
  lessonSnaps.forEach((docSnap) => {
    const data = docSnap.data();
    const safeLessonId = docSnap.id;
    hashes.existingLessons[safeLessonId] = true;
    if (typeof data.contentHash === 'string') {
      hashes.lessons[safeLessonId] = data.contentHash;
    }
    const iso = timestampToIso(data.updatedAt);
    if (iso && (!latestIso || iso > latestIso)) {
      latestIso = iso;
    }
    if (data.lessonData && typeof data.lessonData === 'object') {
      lessons.push(decodeFromFirestore(data.lessonData) as Lesson);
    }
  });

  const hasAnySubcollectionData =
    Object.keys(sectionPayloads).length > 0 || lessons.length > 0;

  if (!hasAnySubcollectionData) {
    return { found: false, state: null, savedAt: latestIso, hashes };
  }

  const reconstructed = reassembleStateFromDocs(profileData, sectionPayloads, lessons);
  return {
    found: true,
    state: reconstructed,
    savedAt: latestIso ?? new Date().toISOString(),
    hashes,
  };
}

/**
 * Incrementally saves ONLY changed sections and changed lessons to Firebase Firestore.
 * Guarantees Master Gate parent /users/{uid} exists first and strictly respects all
 * security rules invariants (serverTimestamp, immutable fields, blueprint sizes, no JSON.stringify).
 */
export async function saveStudyStateToFirestore(
  uid: string,
  email: string,
  state: StudyAppState,
  prevHashes: FirestoreSyncHashes
): Promise<{
  savedAt: string;
  hashes: FirestoreSyncHashes;
  writtenDocs: number;
}> {
  const safeUid = toSafeFirestoreId(uid, 128);
  const safeEmail = clampString(email || AUTHORIZED_USER_EMAIL, 254, AUTHORIZED_USER_EMAIL);
  const nextHashes: FirestoreSyncHashes = {
    profileExists: prevHashes.profileExists,
    profileHash: prevHashes.profileHash,
    sections: { ...prevHashes.sections },
    lessons: { ...prevHashes.lessons },
    existingSections: { ...prevHashes.existingSections },
    existingLessons: { ...prevHashes.existingLessons },
  };

  let writtenDocs = 0;

  // 1. Master Gate: Ensure /users/{uid} exists and sync profile metrics if changed
  const profileFields = buildProfileUpdateFields(state);
  const nextProfileHash = computeFingerprint(profileFields);
  const profileRef = doc(db, 'users', safeUid);
  const profilePath = `users/${safeUid}`;

  if (!nextHashes.profileExists) {
    // Verify existence on server/cache once before choosing create vs update
    let existsNow = false;
    try {
      const snap = await getDoc(profileRef);
      existsNow = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }

    if (!existsNow) {
      try {
        await setDoc(profileRef, {
          uid: safeUid,
          email: safeEmail,
          ...profileFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        nextHashes.profileExists = true;
        nextHashes.profileHash = nextProfileHash;
        writtenDocs++;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, profilePath);
      }
    } else {
      nextHashes.profileExists = true;
      if (nextProfileHash !== nextHashes.profileHash) {
        try {
          await updateDoc(profileRef, {
            ...profileFields,
            updatedAt: serverTimestamp(),
          });
          nextHashes.profileHash = nextProfileHash;
          writtenDocs++;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, profilePath);
        }
      }
    }
  } else if (nextProfileHash !== nextHashes.profileHash) {
    try {
      await updateDoc(profileRef, {
        ...profileFields,
        updatedAt: serverTimestamp(),
      });
      nextHashes.profileHash = nextProfileHash;
      writtenDocs++;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }

  // 2. Incrementally persist only changed state sections
  const sectionsMap = splitStateIntoSections(state);
  for (const sectionId of STATE_SECTION_IDS) {
    const rawPayload = sectionsMap[sectionId];
    const encodedPayload = encodeForFirestore(rawPayload) as Record<string, unknown>;
    const contentHash = computeFingerprint(encodedPayload);

    if (nextHashes.sections[sectionId] === contentHash && nextHashes.existingSections[sectionId]) {
      continue;
    }

    const secRef = doc(db, 'users', safeUid, 'state', sectionId);
    const secPath = `users/${safeUid}/state/${sectionId}`;

    let existsDoc = Boolean(nextHashes.existingSections[sectionId]);
    if (!existsDoc) {
      try {
        const snap = await getDoc(secRef);
        existsDoc = snap.exists();
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, secPath);
      }
    }

    if (existsDoc) {
      try {
        await updateDoc(secRef, {
          contentHash,
          payload: encodedPayload,
          updatedAt: serverTimestamp(),
        });
        nextHashes.existingSections[sectionId] = true;
        nextHashes.sections[sectionId] = contentHash;
        writtenDocs++;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, secPath);
      }
    } else {
      try {
        await setDoc(secRef, {
          ownerId: safeUid,
          sectionId,
          contentHash,
          payload: encodedPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        nextHashes.existingSections[sectionId] = true;
        nextHashes.sections[sectionId] = contentHash;
        writtenDocs++;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, secPath);
      }
    }
  }

  // 3. Incrementally persist only changed lessons (each lesson is its own Firestore document)
  const currentSafeLessonIds = new Set<string>();

  for (const lesson of state.lessons ?? []) {
    if (!lesson?.id) continue;
    const safeLessonId = toSafeFirestoreId(lesson.id, 128);
    currentSafeLessonIds.add(safeLessonId);

    const encodedLessonData = prepareLessonForFirestore(lesson);
    const safeSubjectId = toSafeFirestoreId(lesson.subjectId || 'geral', 64);
    const safeOrigin: ContentOrigin = VALID_ORIGINS.has(lesson.origin)
      ? lesson.origin
      : 'usuario';
    const safeTitle = clampString(lesson.title, 300, 'Aula sem título');
    const contentHash = computeFingerprint({
      subjectId: safeSubjectId,
      origin: safeOrigin,
      title: safeTitle,
      lessonData: encodedLessonData,
    });

    if (
      nextHashes.lessons[safeLessonId] === contentHash &&
      nextHashes.existingLessons[safeLessonId]
    ) {
      continue;
    }

    const lessonRef = doc(db, 'users', safeUid, 'lessons', safeLessonId);
    const lessonPath = `users/${safeUid}/lessons/${safeLessonId}`;

    let existsDoc = Boolean(nextHashes.existingLessons[safeLessonId]);
    if (!existsDoc) {
      try {
        const snap = await getDoc(lessonRef);
        existsDoc = snap.exists();
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, lessonPath);
      }
    }

    if (existsDoc) {
      try {
        await updateDoc(lessonRef, {
          subjectId: safeSubjectId,
          origin: safeOrigin,
          title: safeTitle,
          contentHash,
          lessonData: encodedLessonData,
          updatedAt: serverTimestamp(),
        });
        nextHashes.existingLessons[safeLessonId] = true;
        nextHashes.lessons[safeLessonId] = contentHash;
        writtenDocs++;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, lessonPath);
      }
    } else {
      try {
        await setDoc(lessonRef, {
          ownerId: safeUid,
          lessonId: safeLessonId,
          subjectId: safeSubjectId,
          origin: safeOrigin,
          title: safeTitle,
          contentHash,
          lessonData: encodedLessonData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        nextHashes.existingLessons[safeLessonId] = true;
        nextHashes.lessons[safeLessonId] = contentHash;
        writtenDocs++;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, lessonPath);
      }
    }
  }

  // 4. Clean up lessons explicitly removed from state (only if previously known to exist)
  for (const prevLessonId of Object.keys(nextHashes.existingLessons)) {
    if (!currentSafeLessonIds.has(prevLessonId)) {
      const lessonPath = `users/${safeUid}/lessons/${prevLessonId}`;
      try {
        await deleteDoc(doc(db, 'users', safeUid, 'lessons', prevLessonId));
        delete nextHashes.existingLessons[prevLessonId];
        delete nextHashes.lessons[prevLessonId];
        writtenDocs++;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, lessonPath);
      }
    }
  }

  return {
    savedAt: new Date().toISOString(),
    hashes: nextHashes,
    writtenDocs,
  };
}

/**
 * Subscribes to live Firestore cross-device updates on /users/{uid}/state and /users/{uid}/lessons.
 * Only triggers `onRemoteUpdate` for confirmed server-side updates from other devices
 * (skips local optimistic writes via `metadata.hasPendingWrites` and skips unchanged hashes).
 */
export function subscribeToFirestoreUpdates(
  uid: string,
  getKnownHashes: () => FirestoreSyncHashes,
  onRemoteUpdate: (
    remoteState: StudyAppState,
    updatedHashes: FirestoreSyncHashes,
    savedAt: string
  ) => void
): () => void {
  const safeUid = toSafeFirestoreId(uid, 128);
  const sectionsPath = `users/${safeUid}/state`;
  const lessonsPath = `users/${safeUid}/lessons`;

  let latestSections: Partial<Record<StateSectionId, Record<string, unknown>>> = {};
  let latestSectionHashes: Record<string, string> = {};
  let latestLessonsMap = new Map<string, Lesson>();
  let latestLessonHashes: Record<string, string> = {};
  let sectionsReady = false;
  let lessonsReady = false;
  let emitTimer: number | null = null;

  const scheduleEmit = (savedAt: string) => {
    if (!sectionsReady || !lessonsReady) return;
    if (emitTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(emitTimer);
    }
    const run = () => {
      emitTimer = null;
      const known = getKnownHashes();
      let hasDiff = false;
      for (const [k, h] of Object.entries(latestSectionHashes)) {
        if (known.sections[k] !== h) {
          hasDiff = true;
          break;
        }
      }
      if (!hasDiff) {
        for (const [k, h] of Object.entries(latestLessonHashes)) {
          if (known.lessons[k] !== h) {
            hasDiff = true;
            break;
          }
        }
      }
      if (!hasDiff) return;

      const reconstructed = reassembleStateFromDocs(
        null,
        latestSections,
        Array.from(latestLessonsMap.values())
      );
      const nextHashes: FirestoreSyncHashes = {
        profileExists: true,
        profileHash: known.profileHash,
        sections: { ...known.sections, ...latestSectionHashes },
        lessons: { ...known.lessons, ...latestLessonHashes },
        existingSections: {
          ...known.existingSections,
          ...Object.fromEntries(Object.keys(latestSectionHashes).map((k) => [k, true])),
        },
        existingLessons: {
          ...known.existingLessons,
          ...Object.fromEntries(Object.keys(latestLessonHashes).map((k) => [k, true])),
        },
      };
      onRemoteUpdate(reconstructed, nextHashes, savedAt);
    };

    if (typeof window !== 'undefined') {
      emitTimer = window.setTimeout(run, 250);
    } else {
      run();
    }
  };

  const sectionsQuery = query(
    collection(db, 'users', safeUid, 'state'),
    where('ownerId', '==', safeUid),
    limit(20)
  );
  const lessonsQuery = query(
    collection(db, 'users', safeUid, 'lessons'),
    where('ownerId', '==', safeUid),
    limit(200)
  );

  const unsubSections = onSnapshot(
    sectionsQuery,
    (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return;
      const nextSec: Partial<Record<StateSectionId, Record<string, unknown>>> = {};
      const nextHashes: Record<string, string> = {};
      let latestIso = new Date().toISOString();

      snapshot.docs.forEach((docSnap: QueryDocumentSnapshot) => {
        const data = docSnap.data();
        const secId = docSnap.id as StateSectionId;
        if (typeof data.contentHash === 'string') {
          nextHashes[secId] = data.contentHash;
        }
        const iso = timestampToIso(data.updatedAt);
        if (iso) latestIso = iso;
        if (data.payload && typeof data.payload === 'object') {
          nextSec[secId] = decodeFromFirestore(data.payload) as Record<string, unknown>;
        }
      });

      latestSections = nextSec;
      latestSectionHashes = nextHashes;
      sectionsReady = true;
      scheduleEmit(latestIso);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, sectionsPath);
    }
  );

  const unsubLessons = onSnapshot(
    lessonsQuery,
    (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return;
      const nextMap = new Map<string, Lesson>();
      const nextHashes: Record<string, string> = {};
      let latestIso = new Date().toISOString();

      snapshot.docs.forEach((docSnap: QueryDocumentSnapshot) => {
        const data = docSnap.data();
        const safeLessonId = docSnap.id;
        if (typeof data.contentHash === 'string') {
          nextHashes[safeLessonId] = data.contentHash;
        }
        const iso = timestampToIso(data.updatedAt);
        if (iso) latestIso = iso;
        if (data.lessonData && typeof data.lessonData === 'object') {
          nextMap.set(safeLessonId, decodeFromFirestore(data.lessonData) as Lesson);
        }
      });

      latestLessonsMap = nextMap;
      latestLessonHashes = nextHashes;
      lessonsReady = true;
      scheduleEmit(latestIso);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, lessonsPath);
    }
  );

  return () => {
    if (emitTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(emitTimer);
      emitTimer = null;
    }
    unsubSections();
    unsubLessons();
  };
}
