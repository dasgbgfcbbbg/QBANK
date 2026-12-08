export type SubjectName = 'Physics' | 'Chemistry' | 'Botany' | 'Zoology';
export type ChemistryBranch = 'Physical Chemistry' | 'Organic Chemistry' | 'Inorganic Chemistry';
export type SourceKind = 'class_question' | 'dpp' | 'mock_test';
export type VerificationStatus = 'VERIFIED' | 'UNVERIFIED';
export type OptionLetter = 'A' | 'B' | 'C' | 'D';

export type NavPage =
  | 'dashboard'
  | 'physics'
  | 'chemistry'
  | 'botany'
  | 'zoology'
  | 'practice'
  | 'cbt-tests'
  | 'calculation-practice'
  | 'question-bank'
  | 'performance'
  | 'revision'
  | 'test-history'
  | 'settings';

export interface DppSummary {
  id: string;
  title: string;
  order: number;
  sourcePdfName: string;
  questionCount: number;
  verifiedCount: number;
}

export interface ChapterMeta {
  id: string;
  slug: string;
  subject: SubjectName;
  branch?: ChemistryBranch;
  title: string;
  order: number;
  classQuestionCount: number;
  dppCount: number;
  dppQuestionCount: number;
  dpps: DppSummary[];
}

export interface MockTestSectionMeta {
  subject: SubjectName;
  topics: string;
  questionStart: number;
  questionEnd: number;
  questionCount: number;
  verifiedCount: number;
}

export interface MockTestMeta {
  id: string;
  title: string;
  subtitle: string;
  examDate: string;
  code: string;
  sourcePdfName: string;
  maxMarks: number;
  durationMinutes: number;
  questionCount: number;
  verifiedCount: number;
  sections: MockTestSectionMeta[];
}

export interface QuestionRecord {
  id: string;
  subject: SubjectName;
  branch?: ChemistryBranch;
  chapterId: string;
  chapterTitle: string;
  sourceKind: SourceKind;
  dppId: string | null;
  dppTitle: string | null;
  dppOrder?: number;
  mockTestId?: string | null;
  mockTestTitle?: string | null;
  sectionTopics?: string | null;
  topic: string | null;
  sourcePdfName: string;
  sourcePageNumbers: number[];
  originalQuestionNumber: string;
  orderIndex: number;
  questionType: 'mcq' | 'numerical' | 'subjective_or_mcq';
  imageUrls: string[];
  solutionImageUrls: string[];
  ocrSearchText: string;
  correctOption: OptionLetter | null;
  numericAnswer?: number | null;
  answerUnit?: string | null;
  rawAnswerKey: string | null;
  solutionText: string | null;
  verificationStatus: VerificationStatus;
  contentHash: string | null;
  duplicateGroupId: string | null;
  // User state stored/merged in IndexedDB
  bookmarked?: boolean;
  flaggedDifficult?: boolean;
  manualOverride?: boolean;
  userNotes?: string;
  lastAttemptedAt?: number;
  lastResult?: 'correct' | 'incorrect' | 'unanswered';
  attemptCount?: number;
  incorrectCount?: number;
}

export interface ExtractionReport {
  generatedAt: string;
  totalPdfs: number;
  totalPages: number;
  pagesProcessed: number;
  totalQuestions: number;
  classQuestionCount: number;
  dppQuestionCount: number;
  mockQuestionCount?: number;
  imagesExtracted: number;
  answerKeysMatched: number;
  solutionsMatched: number;
  duplicatesDetected: number;
  questionsRequiringVerification: number;
  failedOrIncompletePages: Array<{ file: string; page: number; reason: string }>;
  byChapter: Array<{
    chapterId: string;
    title: string;
    classQuestions: number;
    dppSheets: number;
    dppQuestions: number;
  }>;
}

export type PaletteState =
  | 'not_visited'
  | 'not_answered'
  | 'answered'
  | 'marked_review'
  | 'answered_marked_review';

export interface MarkingScheme {
  correct: number;
  incorrect: number;
  unanswered: number;
}

export interface TestConfig {
  id: string;
  title: string;
  mode: 'full_syllabus' | 'part_syllabus' | 'chapter' | 'class_questions' | 'dpp' | 'mock_test' | 'custom';
  subjects: SubjectName[];
  chapterIds: string[];
  sourceFilter: 'class_question' | 'dpp' | 'mock_test' | 'combined';
  dppId?: string | null;
  mockTestId?: string | null;
  questionCount: number;
  durationMinutes: number;
  markingScheme: MarkingScheme;
  allowUnverifiedPractice: boolean;
}

export interface TestQuestionResponse {
  questionId: string;
  selectedOption: OptionLetter | null;
  numericResponse?: string | null;
  paletteState: PaletteState;
  timeSpentSec: number;
}

export interface TestAttempt {
  id: string;
  title: string;
  mode: TestConfig['mode'];
  sourceFilter: TestConfig['sourceFilter'];
  markingScheme: MarkingScheme;
  unscoredPractice: boolean;
  startedAt: number;
  completedAt: number;
  durationSec: number;
  timeTakenSec: number;
  questionIds: string[];
  responses: Record<string, TestQuestionResponse>;
  totalScore: number;
  maxScore: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  unverifiedCount: number;
  accuracyPct: number;
  subjectBreakdown: Record<
    string,
    { correct: number; incorrect: number; unanswered: number; score: number; total: number }
  >;
  chapterBreakdown: Record<
    string,
    { title: string; correct: number; incorrect: number; unanswered: number; accuracyPct: number; total: number }
  >;
}

export type CalcSubject = 'Physics' | 'Physical Chemistry';
export type CalcDifficulty = 1 | 2 | 3;
export type CalcErrorTag = 'formula' | 'unit_conversion' | 'arithmetic' | 'sign_error' | 'none';

export interface CalcProblem {
  id: string;
  subject: CalcSubject;
  topic: string;
  difficulty: CalcDifficulty;
  promptLatex: string;
  promptPlain: string;
  unit: string;
  expectedValue: number;
  tolerancePct: number;
  significantHint: string;
  stepsLatex: string[];
}

export interface CalcProblemAttempt {
  problem: CalcProblem;
  userValueRaw: string;
  userValueNum: number | null;
  isCorrect: boolean;
  timeSpentSec: number;
  errorTag: CalcErrorTag;
}

export interface CalcRound {
  id: string;
  subject: CalcSubject;
  difficulty: CalcDifficulty;
  timedMode: boolean;
  timeLimitSec: number;
  completedAt: number;
  totalProblems: number;
  correctCount: number;
  accuracyPct: number;
  totalTimeSec: number;
  avgTimeSec: number;
  attempts: CalcProblemAttempt[];
}

export interface ChapterRevisionEntry {
  chapterId: string;
  revisionCount: number;
  lastRevisedAt: number | null;
  confidence: 'weak' | 'moderate' | 'strong';
  notes: string;
}

export interface PracticeActivityLog {
  id: string;
  timestamp: number;
  kind: 'practice' | 'cbt_test' | 'calculation' | 'verification' | 'revision';
  title: string;
  detail: string;
  subject?: SubjectName | CalcSubject;
  chapterId?: string;
}

export interface UserPreferences {
  dailyQuestionGoal: number;
  defaultMarkingScheme: MarkingScheme;
  sidebarCollapsed: boolean;
  showKeyboardHints: boolean;
}
