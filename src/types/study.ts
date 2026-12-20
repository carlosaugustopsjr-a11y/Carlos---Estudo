export type NavSection =
  | 'jornada'
  | 'aula-inaugural'
  | 'trilha'
  | 'biblioteca'
  | 'anotacoes'
  | 'simulados'
  | 'flashcards'
  | 'revisoes'
  | 'discursiva'
  | 'erros'
  | 'calendario'
  | 'desempenho'
  | 'conquistas'
  | 'auditoria'
  | 'configuracoes';

export type ContentOrigin =
  | 'demonstracao'
  | 'usuario'
  | 'ia_aguardando_auditoria'
  | 'auditado';

export type ContentProvenance =
  | 'conteudo_curso_original'
  | 'legislacao_oficial'
  | 'questao_oficial_prova'
  | 'questao_adaptada'
  | 'questao_pratica_ia'
  | 'demonstracao';

export type DocumentCategory =
  | 'material_curso'
  | 'legislacao_oficial'
  | 'edital'
  | 'prova_anterior'
  | 'gabarito'
  | 'outro_documento';

export type FontScale = 'sm' | 'md' | 'lg' | 'xl';

export type LessonNodeStatus =
  | 'concluida'
  | 'disponivel'
  | 'bloqueada'
  | 'pendente'
  | 'revisao';

export type LessonStageId =
  | 'panorama'
  | 'teoria'
  | 'recuperacao'
  | 'exercicios'
  | 'flashcards'
  | 'turbo'
  | 'simulado';

export type PedagogicalBlockType =
  | 'memorize'
  | 'nao_confunda'
  | 'como_cai'
  | 'na_pratica'
  | 'macete'
  | 'excecao'
  | 'o_que_focar'
  | 'quem_faz'
  | 'o_que_troca'
  | 'erro_fatal'
  | 'fundamento_legal'
  | 'conexao';

export type SourceReferenceKind = 'pdf_curso' | 'fonte_oficial_externa';

export interface SourceReference {
  id: string;
  fileName: string;
  documentId: string;
  driveFileId?: string;
  /** Exact 1-based page number inside the PDF, or null when the source is an external official web/normative reference without a PDF file. */
  pdfPageNumber: number | null;
  /** Printed page number when different from the 1-based PDF page index. */
  printedPageNumber?: string;
  chapterOrSection: string;
  legalCitation?: string;
  sourceKind: SourceReferenceKind;
  externalUrl?: string;
  note?: string;
}

export type AnnotationColor = 'amarelo' | 'lavanda' | 'azul' | 'verde' | 'rosa';

export interface PdfHighlightRect {
  /** Normalized 0..1 coordinates relative to page viewport width & height */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfAnnotation {
  id: string;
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
  noteText: string;
  color: AnnotationColor;
  style: 'highlight' | 'underline';
  rects: PdfHighlightRect[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PdfBookmark {
  id: string;
  documentId: string;
  driveFileId?: string;
  fileName: string;
  subjectId?: string;
  lessonId?: string;
  pageNumber: number;
  label: string;
  createdAt: string;
}

export interface PdfViewerRequest {
  documentId: string;
  driveFileId?: string;
  fileName: string;
  pageNumber: number;
  printedPageNumber?: string;
  chapterOrSection?: string;
  legalCitation?: string;
  sourceKind?: SourceReferenceKind;
  externalUrl?: string;
  subjectId?: string;
  lessonId?: string;
  chapterId?: string;
  chapterLabel?: string;
  returnAnchorId?: string;
  highlightAnnotationId?: string;
  highlightQuote?: string;
}

export interface PedagogicalBlock {
  id: string;
  type: PedagogicalBlockType;
  title: string;
  content: string;
  reference?: string;
  sourceReferences?: SourceReference[];
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface ComparativeTable {
  title: string;
  headers: string[];
  rows: string[][];
  sourceReferences?: SourceReference[];
}

export interface ExpandableExample {
  id: string;
  title: string;
  scenario: string;
  analysis: string;
  sourceReferences?: SourceReference[];
}

export interface MindMapBranch {
  id: string;
  label: string;
  children: string[];
}

export interface LessonChapter {
  id: string;
  number: string;
  title: string;
  estimatedMinutes: number;
  paragraphs: string[];
  paragraphReferences?: Record<number, SourceReference[]>;
  sourceReferences?: SourceReference[];
  diagramReferences?: SourceReference[];
  strategicHighlights: string[];
  pedagogicalBlocks: PedagogicalBlock[];
  comparativeTable?: ComparativeTable;
  expandableExamples?: ExpandableExample[];
  legalReferences?: string[];
  includeInteractiveDiagram?: boolean;
  // Fresh didactic prose rewritten by Gemini from the source PDF (TDAH-friendly & agile)
  didacticRewriteVersion?: number;
  didacticSummaryLead?: string;
  didacticWatchout?: string;
  didacticTakeaways?: string[];
  rawSourceParagraphs?: string[];
}

export interface ActiveRecallPrompt {
  id: string;
  prompt: string;
  expectedKeyPoints: string[];
}

export interface Lesson {
  id: string;
  subjectId: string;
  moduleTitle: string;
  order: number;
  title: string;
  subtitle: string;
  origin: ContentOrigin;
  hasContent: boolean;
  prerequisiteLessonId?: string;
  sourceReference: string;
  estimatedMinutes: number;
  panorama?: {
    summary: string;
    objectives: string[];
    examStrategy: string;
    keyTopics: string[];
  };
  chapters: LessonChapter[];
  glossary: GlossaryTerm[];
  mindMap?: {
    centralTopic: string;
    branches: MindMapBranch[];
  };
  activeRecall: ActiveRecallPrompt[];
  turboReview: string[];
  questionIds: string[];
  flashcardIds: string[];
  // Phase 2 traceable provenance & re-audit flags
  sourceDocumentId?: string;
  sourceFileName?: string;
  sourcePageRange?: string;
  provenanceType?: ContentProvenance;
  needsReaudit?: boolean;
  reauditReason?: string;
  generatedAt?: string;
  textFormatVersion?: number;
}

export interface LessonProgress {
  lessonId: string;
  completedStages: LessonStageId[];
  completedChapterIds: string[];
  completedRecallIds: string[];
  practiceAccuracy: number; // 0-100
  practiceAttempts: number;
  missedQuestionIds: string[];
  simuladoScore?: number;
  needsRecovery: boolean;
  needsReview: boolean;
  completedAt?: string;
  lastAccessedAt?: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  shortName: string;
  priority: number; // 1..12
  accentToken: 'lavender' | 'blue' | 'mint' | 'pink' | 'gold';
  description: string;
  targetHours: number;
  sourceReference: string;
}

export type CebraspeAnswer = 'CERTO' | 'ERRADO' | 'EM_BRANCO';

export interface Question {
  id: string;
  subjectId: string;
  lessonId?: string;
  statement: string;
  correctAnswer: 'CERTO' | 'ERRADO';
  explanation: string;
  legalBasis?: string;
  topic: string;
  difficulty: 'basico' | 'intermediario' | 'avancado';
  origin: ContentOrigin;
  provenanceType?: ContentProvenance;
  sourceDocumentId?: string;
  sourceFileName?: string;
  sourcePageRange?: string;
}

export type MistakeCategory =
  | 'Desconhecimento'
  | 'Memorização'
  | 'Desatenção'
  | 'Interpretação'
  | 'Confusão conceitual'
  | 'Chute'
  | 'Excesso de confiança';

export interface MistakeAttemptLog {
  date: string;
  answer: CebraspeAnswer;
  correct: boolean;
  responseTimeSec: number;
}

export interface MistakeEntry {
  questionId: string;
  subjectId: string;
  category: MistakeCategory;
  notes: string;
  consecutiveCorrect: number; // 0..4
  recovered: boolean;
  createdAt: string;
  lastAttemptAt: string;
  attempts: MistakeAttemptLog[];
  isDemo?: boolean;
}

export interface ExamAnswerRecord {
  questionId: string;
  subjectId: string;
  answer: CebraspeAnswer;
  isCorrect: boolean | null; // null for blank
  scoreDelta: number; // +1, -1, 0
  responseTimeSec: number;
}

export interface ExamSession {
  id: string;
  mode: 'diario' | 'completo' | 'aula' | 'recuperacao';
  dateKey: string; // YYYY-MM-DD America/Sao_Paulo
  startedAt: string;
  completedAt: string;
  subjectFilter?: string;
  lessonId?: string;
  answers: ExamAnswerRecord[];
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  netScore: number;
  avgTimeSec: number;
  isPartialDemo: boolean;
}

export type FlashcardType = 'certo_errado' | 'lacuna' | 'aberta';

export type FlashcardRating = 'errei' | 'dificil' | 'bom' | 'facil';

export interface FlashcardReviewEntry {
  date: string;
  rating: FlashcardRating;
  intervalDays: number;
}

export interface Flashcard {
  id: string;
  subjectId: string;
  lessonId?: string;
  type: FlashcardType;
  front: string;
  back: string;
  hint?: string;
  tags: string[];
  origin: ContentOrigin;
  intervalStep: number; // maps to [1, 3, 7, 14]
  nextReviewDate: string; // YYYY-MM-DD
  easeFactor: number;
  reviewHistory: FlashcardReviewEntry[];
  provenanceType?: ContentProvenance;
  sourceDocumentId?: string;
  sourceFileName?: string;
  sourcePageRange?: string;
}

export interface WritingCriterion {
  id: string;
  label: string;
  maxScore: number;
  isOfficialVerified: boolean;
  description: string;
}

export interface WritingPrompt {
  id: string;
  subjectId: string;
  title: string;
  context: string;
  command: string;
  minWords: number;
  maxWords: number;
  suggestedMinutes: number;
  origin: ContentOrigin;
  criteria: WritingCriterion[];
}

export interface EssayRevision {
  id: string;
  savedAt: string;
  text: string;
  wordCount: number;
  charCount: number;
  durationSec: number;
  selfScores: Record<string, number>;
  aiFeedback?: string;
  aiDisclaimer?: string;
}

export interface EssayDraft {
  promptId: string;
  currentText: string;
  elapsedSec: number;
  lastSavedAt: string;
  selfScores: Record<string, number>;
  revisions: EssayRevision[];
  completed: boolean;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  unit: string;
  completed: boolean;
  targetSection: NavSection;
  isOptional?: boolean;
}

export interface WeeklyChallenge {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  xpBonus: number;
  completed: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'consistencia' | 'dominio' | 'questoes' | 'escrita' | 'foco';
  requirementLabel: string;
  unlockedAt?: string;
  xpReward: number;
}

export interface RewardEvent {
  id: string;
  uniqueKey: string; // prevents XP farming
  source:
    | 'capitulo'
    | 'exercicio'
    | 'flashcard'
    | 'pomodoro'
    | 'simulado_diario'
    | 'discursiva'
    | 'aula_completa'
    | 'missoes_diarias'
    | 'conquista'
    | 'aula_inaugural'
    | 'missao_recuperacao';
  xp: number;
  label: string;
  timestamp: string;
  dateKey: string;
  isDemo?: boolean;
}

export interface DailyActivityLog {
  dateKey: string; // YYYY-MM-DD
  studyMinutes: number;
  demoStudyMinutes?: number;
  completedLessons: string[];
  correctAnswers: number;
  wrongAnswers: number;
  blankAnswers: number;
  netScore: number;
  xpEarned: number;
  flashcardsReviewed: number;
  writtenExercisesCompleted: number;
  pomodorosCompleted: number;
  missionsCompletedCount: number;
  totalMissionsCount: number;
}

export type DocumentProcessingStatus =
  | 'nao_importado'
  | 'enviado_local'
  | 'indexado_metadados'
  | 'processado_parcial'
  | 'pronto_para_estudo';

export type ProcessingPipelineStage =
  | 'documento_identificado'
  | 'aguardando_processamento'
  | 'extracao_conteudo'
  | 'mapeamento_capitulos'
  | 'mapeamento_edital'
  | 'geracao_aula'
  | 'geracao_exercicios'
  | 'geracao_flashcards'
  | 'aguardando_auditoria'
  | 'disponivel_estudo';

export type DriveDocumentSyncState =
  | 'sincronizado'
  | 'novo'
  | 'modificado'
  | 'removido_origem'
  | 'local'
  | 'referencia';

export interface DetectedChapterOutline {
  id: string;
  title: string;
  startPage: number;
  endPage: number;
  charCount: number;
  legalProvisions: string[];
}

export interface ExtractedPageInfo {
  pageNumber: number;
  text: string;
  charCount: number;
  isLikelyScanned: boolean;
  hasTableHint: boolean;
  legalProvisions: string[];
}

export interface ExtractedDocumentPayload {
  documentId: string;
  fileName: string;
  sha256Fingerprint: string;
  totalPages: number;
  extractedAt: string;
  scannedPages: number[];
  extractionWarnings: string[];
  chapters: DetectedChapterOutline[];
  pages: ExtractedPageInfo[];
}

export interface DocumentProcessingJob {
  id: string;
  documentId: string;
  documentTitle: string;
  subjectId: string;
  stage: ProcessingPipelineStage;
  status: 'na_fila' | 'em_andamento' | 'pausado' | 'concluido' | 'erro';
  selectionMode: 'completo' | 'capitulos' | 'paginas';
  selectedChapterIds: string[];
  pageStart: number;
  pageEnd: number;
  estimatedInputTokens: number;
  actualTokensUsed: number;
  aiRequestsConsumed: number;
  generatedLessonId?: string;
  errorMessage?: string;
  warnings: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DriveSyncLogEntry {
  id: string;
  timestamp: string;
  accountEmail: string;
  folderId: string;
  totalScanned: number;
  addedCount: number;
  modifiedCount: number;
  removedCount: number;
  unchangedCount: number;
  status: 'sucesso' | 'erro';
  message: string;
}

export interface LibraryDocument {
  id: string;
  title: string;
  fileName: string;
  subjectId: string;
  sourceType: 'upload_local' | 'google_drive_referencia' | 'google_drive';
  importStatus:
    | 'local_salvo'
    | 'aguardando_autorizacao_drive'
    | 'pendente'
    | 'drive_sincronizado'
    | 'drive_modificado'
    | 'drive_removido';
  processingStatus: DocumentProcessingStatus;
  pipelineStage?: ProcessingPipelineStage;
  pageCount?: number;
  pageReference: string;
  fileSizeBytes?: number;
  uploadedAt: string;
  notes: string;
  hasLocalBlob: boolean;
  origin: ContentOrigin;
  // Phase 2 Google Drive & extraction metadata
  driveFileId?: string;
  driveModifiedTime?: string;
  driveMd5Checksum?: string;
  driveWebViewLink?: string;
  mimeType?: string;
  folderPath?: string;
  folderPriorityNumber?: number;
  documentCategory?: DocumentCategory;
  syncState?: DriveDocumentSyncState;
  lastSyncedAt?: string;
  fingerprintSha256?: string;
  scannedPages?: number[];
  extractionWarnings?: string[];
  detectedChapters?: DetectedChapterOutline[];
  generatedLessonIds?: string[];
  needsReaudit?: boolean;
}

export type AuditStatus =
  | 'Pendente'
  | 'Material identificado'
  | 'Em processamento'
  | 'Cobertura parcial'
  | 'Aguardando auditoria'
  | 'Auditado';

export interface SyllabusAuditItem {
  id: string;
  syllabusCode: string;
  syllabusItem: string;
  subjectId: string;
  sourceDocumentId?: string;
  sourceDocumentName: string;
  sourcePageRange: string;
  lessonId?: string;
  lessonLabel: string;
  relatedQuestionCount: number;
  reviewStatus: 'Não revisado' | 'Em revisão' | 'Revisado (Demonstração)' | 'Verificado';
  coverageStatus: AuditStatus;
  origin: ContentOrigin;
  notes: string;
  needsReaudit?: boolean;
}

export interface PomodoroState {
  phase: 'foco' | 'pausa';
  focusMinutes: number;
  breakMinutes: number;
  remainingSec: number;
  isRunning: boolean;
  isEmergencyPaused: boolean;
  emergencyPauseReason?: string;
  completedCyclesToday: number;
  lastTickTimestamp?: number;
  fullscreenOpen: boolean;
  distractionFree: boolean;
}

export interface UserSettings {
  studentName: string;
  theme: 'light' | 'dark';
  fontScale: FontScale;
  reducedMotion: boolean;
  soundEffects: boolean;
  celebrationsEnabled: boolean;
  masteryThreshold: number; // default 80
  questionTimerSec: number; // default 90
  introDayMinutes: number; // Dec 17 default 60
  intensiveDayMinutes: number; // default 480 (8h)
  theoryShareMinutes: number; // default 330 (5h30)
  questionsShareMinutes: number; // default 120 (2h)
  flashcardsShareMinutes: number; // default 30 (30min)
  aiEnabled: boolean; // default false
  aiDailyRequestLimit: number; // default 20
  aiRequestsUsedToday: number;
  aiLastUsageDate: string;
  aiTokensEstimatedToday?: number;
  driveFolderUrl: string;
  driveFolderId?: string;
  driveAuthorized: boolean; // strictly false until real OAuth
  driveAutoSyncOnOpen?: boolean; // default true: keep Drive sync always active
  driveCloudCacheEnabled?: boolean; // default true: store caches in Google Drive instead of PC
  offlineMode?: boolean; // toggled from header button
  freeLessonAccess?: boolean; // default true: unlock all lessons for flexible scheduling
  driveConnectedEmail?: string;
}

export interface OfflineSubjectPack {
  subjectId: string;
  downloadedAt: string;
  lessonIds: string[];
  documentIds: string[];
  extractedIds: string[];
  totalBytes: number;
}

export type CommitmentExceptionType =
  | 'doenca_emergencia'
  | 'reagendamento_aprovado'
  | 'descanso_programado'
  | 'falha_tecnica'
  | 'imprevisto';

export interface CommitmentException {
  id: string;
  dateKey: string; // YYYY-MM-DD protected date
  type: CommitmentExceptionType;
  reason: string;
  rescheduledToDateKey?: string;
  createdAt: string;
}

export interface CommitmentPenaltyEntry {
  id: string;
  dateKey: string; // Missed mandatory date
  reason: string;
  previousXp: number;
  deductedXp: number;
  remainingXp: number;
  exceptionStatus: 'ativa' | 'revertida' | 'abonada';
  reversalReason?: string;
  createdAt: string;
  reversedAt?: string;
}

export interface RecoveryMission {
  id: string;
  forMissedDateKey: string;
  title: string;
  description: string;
  targetTasks: number;
  completedTasks: number;
  xpBonus: number;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface CommitmentConfig {
  enabled: boolean;
  pinEnabled: boolean;
  pinCode: string; // Behavioral commitment code (default '5251')
  penaltyPercent: number; // default 20
  minStudyMinutes: number; // default 30
  minCompletedQuestions: number; // default 5
  minReviewedFlashcards: number; // default 5
  minCompletedPomodoros: number; // default 1
  endOfDayReminderHour: number; // default 19 (19:00 America/Sao_Paulo)
}

export interface CommitmentState {
  config: CommitmentConfig;
  penaltyLedger: CommitmentPenaltyEntry[];
  exceptions: CommitmentException[];
  acknowledgedViolationIds: string[];
  pendingPinViolationId: string | null;
  recoveryMissions: RecoveryMission[];
  lastEvaluatedDateKey?: string;
}

export interface InauguralLessonState {
  completedChapterIds: string[];
  challengeAnswers: Record<string, string>;
  challengeCompletedAt?: string;
  challengeScore?: number;
  flashcardsReviewedIds: string[];
  achievementUnlockedAt?: string;
  lastVisitedChapterId?: string;
}

export interface StudyAppState {
  version: number;
  settings: UserSettings;
  subjects: Subject[];
  lessons: Lesson[];
  lessonProgress: Record<string, LessonProgress>;
  questions: Question[];
  mistakes: Record<string, MistakeEntry>;
  examSessions: ExamSession[];
  flashcards: Flashcard[];
  writingPrompts: WritingPrompt[];
  essays: Record<string, EssayDraft>;
  libraryDocuments: LibraryDocument[];
  auditItems: SyllabusAuditItem[];
  rewardEvents: RewardEvent[];
  xp: number;
  streakDays: number;
  longestStreak: number;
  lastActiveDate: string;
  dailyLogs: Record<string, DailyActivityLog>;
  achievements: Achievement[];
  weeklyChallenges: WeeklyChallenge[];
  activeLessonId: string;
  pomodoro: PomodoroState;
  scheduleOverrides: Record<string, number>; // YYYY-MM-DD -> custom minutes budget
  // Phase 2 persistent logs & processing queue
  driveSyncHistory?: DriveSyncLogEntry[];
  processingQueue?: DocumentProcessingJob[];
  // Phase 3: Interactive source annotations, bookmarks, Aula 00, and Commitment Mode
  pdfAnnotations?: PdfAnnotation[];
  pdfBookmarks?: PdfBookmark[];
  commitment?: CommitmentState;
  inauguralLesson?: InauguralLessonState;
  // Phase 4: Per-subject explicit offline study packs (stored locally only when user downloads a discipline)
  offlineSubjectPacks?: Record<string, OfflineSubjectPack>;
}

export interface AdaptiveDayBlock {
  type:
    | 'preparacao'
    | 'teoria'
    | 'questoes'
    | 'correcao'
    | 'flashcards'
    | 'discursiva'
    | 'simulado'
    | 'descanso'
    | 'prova';
  label: string;
  minutes: number;
  subjectIds: string[];
}

export interface AdaptiveDaySchedule {
  dateKey: string;
  phaseLabel: string;
  totalBudgetMinutes: number;
  subjects: Subject[];
  blocks: AdaptiveDayBlock[];
  isPrepDay: boolean;
  isRestDay: boolean;
  isExamDay: boolean;
  isFullMockDay: boolean;
  isMockPhase: boolean;
  /** @deprecated kept as alias for backward compatibility; always false since Dec 17 is prep day */
  isIntroDay: boolean;
}

export interface SubjectFeasibilityStatus {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  priority: number;
  targetHours: number;
  remainingRequiredHours: number;
  allocatedHours: number;
  deficitHours: number;
  coveragePct: number;
  masteryPct: number;
  status: 'adequado' | 'apertado' | 'excede_cronograma';
}

export interface ScheduleFeasibilityReport {
  effectiveStartKey: string;
  remainingIntensiveDays: number;
  remainingMockDays: number;
  availableIntensiveHours: number;
  availableTheoryHours: number;
  totalRequiredHours: number;
  overflowHours: number;
  fitsSchedule: boolean;
  flaggedSubjects: SubjectFeasibilityStatus[];
  allSubjects: SubjectFeasibilityStatus[];
  recommendations: string[];
}

export interface LessonScheduleInfo {
  lessonId: string;
  scheduledDateKey: string;
  fitsBeforeTheoryCutoff: boolean;
  phaseLabel: string;
}

