import type { QuestionRecord } from '../types/domain';

export function isNumericalQuestion(q: QuestionRecord): boolean {
  return q.questionType === 'numerical' || (q.numericAnswer !== undefined && q.numericAnswer !== null && !q.correctOption);
}

export function checkQuestionNumericAnswer(
  rawInput: string,
  expected: number
): { parsed: number | null; isCorrect: boolean } {
  const cleaned = rawInput.trim().replace(/,/g, '');
  if (!cleaned) return { parsed: null, isCorrect: false };
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
    return { parsed: null, isCorrect: false };
  }
  // Exact match or 1.5% / 0.01 tolerance for decimal rounding
  const tol = Number.isInteger(expected)
    ? Math.max(Math.abs(expected) * 0.01, 0.005)
    : Math.max(Math.abs(expected) * 0.02, 0.015);
  return {
    parsed,
    isCorrect: Math.abs(parsed - expected) <= tol,
  };
}

export function formatVerifiedAnswerLabel(q: QuestionRecord): string {
  if (q.verificationStatus !== 'VERIFIED') return 'UNVERIFIED';
  if (q.correctOption) return `Option ${q.correctOption}`;
  if (q.numericAnswer !== undefined && q.numericAnswer !== null) {
    return q.answerUnit ? `${q.numericAnswer} ${q.answerUnit}` : `${q.numericAnswer}`;
  }
  if (q.rawAnswerKey) return q.rawAnswerKey;
  return 'VERIFIED';
}
