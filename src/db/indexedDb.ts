import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  CalcRound,
  ChapterMeta,
  ChapterRevisionEntry,
  OptionLetter,
  PracticeActivityLog,
  QuestionRecord,
  TestAttempt,
  VerificationStatus,
} from '../types/domain';

export interface QuestionUserState {
  questionId: string;
  bookmarked?: boolean;
  flaggedDifficult?: boolean;
  manualOverride?: boolean;
  questionTypeOverride?: QuestionRecord['questionType'];
  correctOptionOverride?: OptionLetter | null;
  numericAnswerOverride?: number | null;
  answerUnitOverride?: string | null;
  solutionTextOverride?: string | null;
  verificationStatusOverride?: VerificationStatus;
  userNotes?: string;
  lastAttemptedAt?: number;
  lastResult?: 'correct' | 'incorrect' | 'unanswered';
  attemptCount?: number;
  incorrectCount?: number;
}

interface NeetPrepSchema extends DBSchema {
  chapters: {
    key: string;
    value: ChapterMeta;
  };
  questions: {
    key: string;
    value: QuestionRecord;
    indexes: {
      'by-chapter': string;
      'by-subject': string;
      'by-source': string;
      'by-dpp': string;
    };
  };
  questionUserState: {
    key: string;
    value: QuestionUserState;
  };
  testAttempts: {
    key: string;
    value: TestAttempt;
    indexes: { 'by-completed': number };
  };
  calcRounds: {
    key: string;
    value: CalcRound;
    indexes: { 'by-completed': number };
  };
  chapterRevision: {
    key: string;
    value: ChapterRevisionEntry;
  };
  activityLogs: {
    key: string;
    value: PracticeActivityLog;
    indexes: { 'by-timestamp': number };
  };
  meta: {
    key: string;
    value: { key: string; value: string | number };
  };
}

const DB_NAME = 'neet2027_prep_db';
const DB_VERSION = 1;
const BUNDLE_SEED_VERSION = '2027.5.0';

let dbPromise: Promise<IDBPDatabase<NeetPrepSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<NeetPrepSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<NeetPrepSchema>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          db.createObjectStore('chapters', { keyPath: 'id' });
          const qStore = db.createObjectStore('questions', { keyPath: 'id' });
          qStore.createIndex('by-chapter', 'chapterId');
          qStore.createIndex('by-subject', 'subject');
          qStore.createIndex('by-source', 'sourceKind');
          qStore.createIndex('by-dpp', 'dppId');

          db.createObjectStore('questionUserState', { keyPath: 'questionId' });

          const testStore = db.createObjectStore('testAttempts', { keyPath: 'id' });
          testStore.createIndex('by-completed', 'completedAt');

          const calcStore = db.createObjectStore('calcRounds', { keyPath: 'id' });
          calcStore.createIndex('by-completed', 'completedAt');

          db.createObjectStore('chapterRevision', { keyPath: 'chapterId' });

          const actStore = db.createObjectStore('activityLogs', { keyPath: 'id' });
          actStore.createIndex('by-timestamp', 'timestamp');

          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function ensureSeededDatabase(
  bundledChapters: ChapterMeta[],
  bundledQuestions: QuestionRecord[]
): Promise<void> {
  const db = await getDb();
  const seeded = await db.get('meta', 'bundleSeedVersion');
  const existingQCount = await db.count('questions');

  if (seeded?.value === BUNDLE_SEED_VERSION && existingQCount === bundledQuestions.length) {
    return;
  }

  const tx = db.transaction(['chapters', 'questions', 'meta'], 'readwrite');
  const chStore = tx.objectStore('chapters');
  for (const ch of bundledChapters) {
    await chStore.put(ch);
  }
  const qStore = tx.objectStore('questions');
  for (const q of bundledQuestions) {
    await qStore.put(q);
  }
  await tx.objectStore('meta').put({ key: 'bundleSeedVersion', value: BUNDLE_SEED_VERSION });
  await tx.objectStore('meta').put({ key: 'lastSeededAt', value: Date.now() });
  await tx.done;
}

export function mergeQuestionWithUserState(
  q: QuestionRecord,
  state?: QuestionUserState
): QuestionRecord {
  if (!state) return q;
  return {
    ...q,
    bookmarked: state.bookmarked ?? false,
    flaggedDifficult: state.flaggedDifficult ?? false,
    manualOverride: state.manualOverride ?? false,
    questionType:
      state.manualOverride && state.questionTypeOverride
        ? state.questionTypeOverride
        : q.questionType,
    correctOption:
      state.manualOverride && state.correctOptionOverride !== undefined
        ? state.correctOptionOverride
        : q.correctOption,
    numericAnswer:
      state.manualOverride && state.numericAnswerOverride !== undefined
        ? state.numericAnswerOverride
        : q.numericAnswer,
    answerUnit:
      state.manualOverride && state.answerUnitOverride !== undefined
        ? state.answerUnitOverride
        : q.answerUnit,
    solutionText:
      state.manualOverride && state.solutionTextOverride !== undefined
        ? state.solutionTextOverride
        : q.solutionText,
    verificationStatus:
      state.manualOverride && state.verificationStatusOverride
        ? state.verificationStatusOverride
        : q.verificationStatus,
    userNotes: state.userNotes ?? '',
    lastAttemptedAt: state.lastAttemptedAt,
    lastResult: state.lastResult,
    attemptCount: state.attemptCount ?? 0,
    incorrectCount: state.incorrectCount ?? 0,
  };
}

export async function loadAllWorkspaceData(): Promise<{
  chapters: ChapterMeta[];
  questions: QuestionRecord[];
  testAttempts: TestAttempt[];
  calcRounds: CalcRound[];
  chapterRevisions: Record<string, ChapterRevisionEntry>;
  activityLogs: PracticeActivityLog[];
}> {
  const db = await getDb();
  const [chapters, rawQuestions, userStates, testAttempts, calcRounds, revList, activityLogs] =
    await Promise.all([
      db.getAll('chapters'),
      db.getAll('questions'),
      db.getAll('questionUserState'),
      db.getAllFromIndex('testAttempts', 'by-completed'),
      db.getAllFromIndex('calcRounds', 'by-completed'),
      db.getAll('chapterRevision'),
      db.getAllFromIndex('activityLogs', 'by-timestamp'),
    ]);

  const stateMap = new Map(userStates.map((s) => [s.questionId, s]));
  const questions = rawQuestions.map((q) => mergeQuestionWithUserState(q, stateMap.get(q.id)));

  chapters.sort((a, b) => a.order - b.order);
  const sourceRank = (s: QuestionRecord['sourceKind']) =>
    s === 'class_question' ? 0 : s === 'dpp' ? 1 : 2;
  questions.sort((a, b) => {
    if (a.sourceKind !== b.sourceKind) return sourceRank(a.sourceKind) - sourceRank(b.sourceKind);
    if (a.sourceKind === 'mock_test') {
      if ((a.mockTestId ?? '') !== (b.mockTestId ?? '')) {
        return (a.mockTestId ?? '').localeCompare(b.mockTestId ?? '');
      }
      return a.orderIndex - b.orderIndex;
    }
    if (a.chapterId !== b.chapterId) return a.chapterId.localeCompare(b.chapterId);
    if ((a.dppOrder ?? 0) !== (b.dppOrder ?? 0)) return (a.dppOrder ?? 0) - (b.dppOrder ?? 0);
    return a.orderIndex - b.orderIndex;
  });

  const chapterRevisions: Record<string, ChapterRevisionEntry> = {};
  for (const r of revList) {
    chapterRevisions[r.chapterId] = r;
  }

  return {
    chapters,
    questions,
    testAttempts: testAttempts.reverse(),
    calcRounds: calcRounds.reverse(),
    chapterRevisions,
    activityLogs: activityLogs.reverse(),
  };
}

export async function upsertQuestionUserState(
  questionId: string,
  patch: Partial<QuestionUserState>
): Promise<QuestionUserState> {
  const db = await getDb();
  const existing = (await db.get('questionUserState', questionId)) ?? { questionId };
  const updated: QuestionUserState = { ...existing, ...patch, questionId };
  await db.put('questionUserState', updated);
  return updated;
}

export async function recordQuestionPracticeAttempt(
  questionId: string,
  result: 'correct' | 'incorrect' | 'unanswered'
): Promise<QuestionUserState> {
  const db = await getDb();
  const existing = (await db.get('questionUserState', questionId)) ?? { questionId };
  const updated: QuestionUserState = {
    ...existing,
    questionId,
    lastAttemptedAt: Date.now(),
    lastResult: result,
    attemptCount: (existing.attemptCount ?? 0) + (result === 'unanswered' ? 0 : 1),
    incorrectCount: (existing.incorrectCount ?? 0) + (result === 'incorrect' ? 1 : 0),
  };
  await db.put('questionUserState', updated);
  return updated;
}

export async function saveTestAttempt(attempt: TestAttempt): Promise<void> {
  const db = await getDb();
  await db.put('testAttempts', attempt);
}

export async function saveCalcRound(round: CalcRound): Promise<void> {
  const db = await getDb();
  await db.put('calcRounds', round);
}

export async function saveChapterRevision(entry: ChapterRevisionEntry): Promise<void> {
  const db = await getDb();
  await db.put('chapterRevision', entry);
}

export async function appendActivityLog(log: PracticeActivityLog): Promise<void> {
  const db = await getDb();
  await db.put('activityLogs', log);
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  appName: string;
  questionUserStates: QuestionUserState[];
  testAttempts: TestAttempt[];
  calcRounds: CalcRound[];
  chapterRevisions: ChapterRevisionEntry[];
  activityLogs: PracticeActivityLog[];
}

export async function exportBackupPayload(): Promise<BackupPayload> {
  const db = await getDb();
  const [questionUserStates, testAttempts, calcRounds, chapterRevisions, activityLogs] =
    await Promise.all([
      db.getAll('questionUserState'),
      db.getAll('testAttempts'),
      db.getAll('calcRounds'),
      db.getAll('chapterRevision'),
      db.getAll('activityLogs'),
    ]);

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    appName: 'NEET 2027 Prep',
    questionUserStates,
    testAttempts,
    calcRounds,
    chapterRevisions,
    activityLogs,
  };
}

export async function verifyDatabaseIntegrity(): Promise<{
  ok: boolean;
  totalChapters: number;
  totalQuestions: number;
  verifiedQuestions: number;
  unverifiedQuestions: number;
  savedUserStates: number;
  testAttempts: number;
  calcRounds: number;
  issues: string[];
}> {
  const db = await getDb();
  const [chapters, questions, states, tests, calcs] = await Promise.all([
    db.getAll('chapters'),
    db.getAll('questions'),
    db.getAll('questionUserState'),
    db.getAll('testAttempts'),
    db.getAll('calcRounds'),
  ]);

  const chapterIds = new Set(chapters.map((c) => c.id));
  const questionIds = new Set(questions.map((q) => q.id));
  const issues: string[] = [];

  let orphanQuestions = 0;
  let missingImageQuestions = 0;
  let verifiedQuestions = 0;
  let unverifiedQuestions = 0;

  for (const q of questions) {
    if (q.sourceKind !== 'mock_test' && !chapterIds.has(q.chapterId)) orphanQuestions++;
    if (q.sourceKind === 'mock_test' && !q.mockTestId) orphanQuestions++;
    if (!q.imageUrls || q.imageUrls.length === 0) missingImageQuestions++;
    const st = states.find((s) => s.questionId === q.id);
    const merged = mergeQuestionWithUserState(q, st);
    if (merged.verificationStatus === 'VERIFIED') verifiedQuestions++;
    else unverifiedQuestions++;
  }

  let orphanStates = 0;
  for (const s of states) {
    if (!questionIds.has(s.questionId)) orphanStates++;
  }

  if (orphanQuestions > 0) issues.push(`${orphanQuestions} questions reference missing chapters.`);
  if (missingImageQuestions > 0) issues.push(`${missingImageQuestions} questions have no image assets.`);
  if (orphanStates > 0) issues.push(`${orphanStates} user state entries reference non-existent questions.`);

  return {
    ok: issues.length === 0,
    totalChapters: chapters.length,
    totalQuestions: questions.length,
    verifiedQuestions,
    unverifiedQuestions,
    savedUserStates: states.length,
    testAttempts: tests.length,
    calcRounds: calcs.length,
    issues,
  };
}

export async function importBackupPayload(
  raw: unknown,
  mode: 'merge' | 'replace'
): Promise<{ importedStates: number; importedTests: number; importedCalcRounds: number }> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  const payload = raw as Partial<BackupPayload>;
  if (payload.appName !== 'NEET 2027 Prep' || typeof payload.schemaVersion !== 'number') {
    throw new Error('Backup file does not match NEET 2027 Prep schema.');
  }
  if (
    !Array.isArray(payload.questionUserStates) ||
    !Array.isArray(payload.testAttempts) ||
    !Array.isArray(payload.calcRounds)
  ) {
    throw new Error('Backup file is missing required data collections.');
  }

  const db = await getDb();
  const tx = db.transaction(
    ['questionUserState', 'testAttempts', 'calcRounds', 'chapterRevision', 'activityLogs'],
    'readwrite'
  );

  if (mode === 'replace') {
    await tx.objectStore('questionUserState').clear();
    await tx.objectStore('testAttempts').clear();
    await tx.objectStore('calcRounds').clear();
    await tx.objectStore('chapterRevision').clear();
    await tx.objectStore('activityLogs').clear();
  }

  for (const s of payload.questionUserStates) {
    if (s && s.questionId) await tx.objectStore('questionUserState').put(s);
  }
  for (const t of payload.testAttempts) {
    if (t && t.id) await tx.objectStore('testAttempts').put(t);
  }
  for (const c of payload.calcRounds) {
    if (c && c.id) await tx.objectStore('calcRounds').put(c);
  }
  if (Array.isArray(payload.chapterRevisions)) {
    for (const r of payload.chapterRevisions) {
      if (r && r.chapterId) await tx.objectStore('chapterRevision').put(r);
    }
  }
  if (Array.isArray(payload.activityLogs)) {
    for (const a of payload.activityLogs) {
      if (a && a.id) await tx.objectStore('activityLogs').put(a);
    }
  }

  await tx.done;

  return {
    importedStates: payload.questionUserStates.length,
    importedTests: payload.testAttempts.length,
    importedCalcRounds: payload.calcRounds.length,
  };
}
