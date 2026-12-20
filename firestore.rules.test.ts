/**
 * Phase 0 TDD Security Rules Verification Suite for Câmara Quest 2027.
 * Verifies all 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED
 * against firestore.rules when executed with @firebase/rules-unit-testing & Firestore Emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  parentUserExists?: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

const OWNER_UID = 'uid_carlos_owner';
const OTHER_UID = 'uid_other_user';
const OWNER_EMAIL = 'carlosaugustopsjr@gmail.com';

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile read',
    operation: 'get',
    path: `/users/${OWNER_UID}`,
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Email spoofing with email_verified = false',
    operation: 'create',
    path: `/users/${OWNER_UID}`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: false },
    payload: {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      studentName: 'Carlos',
      xp: 0,
      streakDays: 0,
      longestStreak: 0,
      lastActiveDate: '',
      activeLessonId: '',
      schemaVersion: 4,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII read on /users/{userId}',
    operation: 'get',
    path: `/users/${OWNER_UID}`,
    auth: { uid: OTHER_UID, email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Root /users collection list scraping',
    operation: 'list',
    path: '/users',
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow / ghost field injection on UserProfile create',
    operation: 'create',
    path: `/users/${OWNER_UID}`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    payload: {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      studentName: 'Carlos',
      xp: 100,
      streakDays: 1,
      longestStreak: 1,
      lastActiveDate: '2026-12-20',
      activeLessonId: 'lesson_01',
      schemaVersion: 4,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client-forged createdAt timestamp instead of request.time',
    operation: 'create',
    path: `/users/${OWNER_UID}`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    payload: {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      studentName: 'Carlos',
      xp: 0,
      streakDays: 0,
      longestStreak: 0,
      lastActiveDate: '',
      activeLessonId: '',
      schemaVersion: 4,
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned lesson write when Master Gate parent /users/{userId} is absent',
    operation: 'create',
    path: `/users/${OWNER_UID}/lessons/lesson_orphan_1`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    parentUserExists: false,
    payload: {
      ownerId: OWNER_UID,
      lessonId: 'lesson_orphan_1',
      subjectId: 'regimento',
      origin: 'usuario',
      title: 'Comissões Parte 01',
      contentHash: 'h_123456',
      lessonData: { id: 'lesson_orphan_1', title: 'Comissões Parte 01' },
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Identity hijack setting foreign ownerId on StudyStateSection',
    operation: 'create',
    path: `/users/${OWNER_UID}/state/progress_logs`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    parentUserExists: true,
    payload: {
      ownerId: OTHER_UID,
      sectionId: 'progress_logs',
      contentHash: 'h_abc',
      payload: { xp: 999 },
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path variable ID poisoning exceeding 128 chars',
    operation: 'create',
    path: `/users/${OWNER_UID}/lessons/${'a'.repeat(160)}`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    parentUserExists: true,
    payload: {
      ownerId: OWNER_UID,
      lessonId: 'a'.repeat(160),
      subjectId: 'regimento',
      origin: 'usuario',
      title: 'Poisoned ID',
      contentHash: 'h_poison',
      lessonData: {},
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unlisted state sectionId bypass',
    operation: 'create',
    path: `/users/${OWNER_UID}/state/unauthorized_section`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    parentUserExists: true,
    payload: {
      ownerId: OWNER_UID,
      sectionId: 'unauthorized_section',
      contentHash: 'h_sec',
      payload: {},
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable ownerId / createdAt tampering on StudyLesson update',
    operation: 'update',
    path: `/users/${OWNER_UID}/lessons/lesson_01`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    parentUserExists: true,
    payload: {
      ownerId: OTHER_UID,
      lessonId: 'lesson_01',
      subjectId: 'regimento',
      origin: 'usuario',
      title: 'Updated Title',
      contentHash: 'h_updated',
      lessonData: {},
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value poisoning: oversized title (>300 chars) and stringified lessonData',
    operation: 'update',
    path: `/users/${OWNER_UID}/lessons/lesson_01`,
    auth: { uid: OWNER_UID, email: OWNER_EMAIL, email_verified: true },
    parentUserExists: true,
    payload: {
      ownerId: OWNER_UID,
      lessonId: 'lesson_01',
      subjectId: 'regimento',
      origin: 'usuario',
      title: 'X'.repeat(500),
      contentHash: 'h_poison2',
      lessonData: '{"serialized":true}',
    },
    expected: 'PERMISSION_DENIED',
  },
];
