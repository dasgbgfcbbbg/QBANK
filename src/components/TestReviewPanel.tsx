import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  AlertTriangle,
  ArrowLeft,
  Clock,
} from 'lucide-react';
import type { QuestionRecord, TestAttempt } from '../types/domain';
import { QuestionImageViewer } from './QuestionImageViewer';
import {
  checkQuestionNumericAnswer,
  formatVerifiedAnswerLabel,
  isNumericalQuestion,
} from '../utils/numericCheck';

interface TestReviewPanelProps {
  attempt: TestAttempt;
  questionMap: Map<string, QuestionRecord>;
  onBack: () => void;
}

export const TestReviewPanel: React.FC<TestReviewPanelProps> = ({
  attempt,
  questionMap,
  onBack,
}) => {
  const [filter, setFilter] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');

  const items = attempt.questionIds
    .map((qId, index) => {
      const q = questionMap.get(qId);
      const resp = attempt.responses[qId];
      if (!q) return null;
      const isNum = isNumericalQuestion(q);
      const sel = resp?.selectedOption ?? null;
      const numResp = resp?.numericResponse?.trim() ?? '';
      const hasAttempt = isNum ? numResp.length > 0 : Boolean(sel);
      const hasVerifiedKey =
        q.verificationStatus === 'VERIFIED' &&
        (isNum
          ? q.numericAnswer !== undefined && q.numericAnswer !== null
          : Boolean(q.correctOption));

      let outcome: 'correct' | 'incorrect' | 'unanswered' | 'unverified' = 'unanswered';
      if (!hasVerifiedKey) {
        outcome = 'unverified';
      } else if (!hasAttempt) {
        outcome = 'unanswered';
      } else if (isNum) {
        outcome = checkQuestionNumericAnswer(numResp, q.numericAnswer!).isCorrect
          ? 'correct'
          : 'incorrect';
      } else if (sel === q.correctOption) {
        outcome = 'correct';
      } else {
        outcome = 'incorrect';
      }
      return { index, q, resp, isNum, sel, numResp, outcome };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .filter((x) => {
      if (filter === 'all') return true;
      return x.outcome === filter;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#131722] px-3 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#191F2D] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <div>
            <h2 className="font-display text-xl font-bold text-[#F4F5FA]">{attempt.title}</h2>
            <p className="text-xs text-[#9299AA]">
              {new Date(attempt.completedAt).toLocaleString()} · Time spent:{' '}
              <span className="font-mono-num text-[#F4F5FA]">
                {Math.floor(attempt.timeTakenSec / 60)}m {attempt.timeTakenSec % 60}s
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Result KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4">
          <p className="text-xs text-[#9299AA]">Total Score</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-[#8B7CFF]">
            {attempt.unscoredPractice ? 'Practice' : `${attempt.totalScore} / ${attempt.maxScore}`}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4">
          <p className="text-xs text-[#9299AA]">Correct</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-[#35C98A]">
            {attempt.correctCount}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4">
          <p className="text-xs text-[#9299AA]">Incorrect</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-[#F16C78]">
            {attempt.incorrectCount}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4">
          <p className="text-xs text-[#9299AA]">Unanswered</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-[#F4F5FA]">
            {attempt.unansweredCount}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4">
          <p className="text-xs text-[#9299AA]">Accuracy</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-[#42B8F5]">
            {attempt.accuracyPct}%
          </p>
        </div>
      </div>

      {/* Subject & Chapter Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <h3 className="font-display text-sm font-semibold text-[#F4F5FA] mb-3">
            Subject-wise Marks
          </h3>
          <div className="divide-y divide-white/[0.06] text-xs">
            {Object.entries(attempt.subjectBreakdown).map(([sub, b]) => (
              <div key={sub} className="py-2.5 flex items-center justify-between">
                <span className="font-medium text-[#F4F5FA]">{sub}</span>
                <span className="font-mono-num text-[#9299AA]">
                  {b.correct}C · {b.incorrect}W · {b.unanswered}U ·{' '}
                  <span className="text-[#8B7CFF] font-semibold">{b.score} marks</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <h3 className="font-display text-sm font-semibold text-[#F4F5FA] mb-3">
            Chapter-wise Accuracy
          </h3>
          <div className="divide-y divide-white/[0.06] text-xs">
            {Object.entries(attempt.chapterBreakdown).map(([id, c]) => (
              <div key={id} className="py-2.5 flex items-center justify-between">
                <span className="font-medium text-[#F4F5FA] truncate mr-3">{c.title}</span>
                <span className="font-mono-num text-[#9299AA] shrink-0">
                  {c.correct}/{c.correct + c.incorrect} ({c.accuracyPct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex rounded-lg bg-[#131722] border border-white/[0.08] p-1">
        {(
          [
            ['all', `All (${attempt.questionIds.length})`],
            ['correct', `Correct (${attempt.correctCount})`],
            ['incorrect', `Incorrect (${attempt.incorrectCount})`],
            ['unanswered', `Unanswered (${attempt.unansweredCount})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              filter === k
                ? 'bg-[#8B7CFF] text-[#0B0D12] font-semibold'
                : 'text-[#9299AA] hover:text-[#F4F5FA]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Question-wise Review */}
      <div className="space-y-4">
        {items.map(({ index, q, resp, isNum, sel, numResp, outcome }) => (
          <div
            key={q.id}
            className="rounded-xl border border-white/[0.08] bg-[#131722] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9299AA]">
                <span className="font-mono-num font-bold text-[#F4F5FA]">Q.{index + 1}</span>
                <span aria-hidden="true">·</span>
                <span>{q.chapterTitle}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {q.sourceKind === 'dpp'
                    ? q.dppTitle
                    : q.sourceKind === 'mock_test'
                    ? q.mockTestTitle ?? 'Mock Test'
                    : 'Class Questions'}{' '}
                  ({q.originalQuestionNumber})
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono-num">
                  <Clock className="h-3 w-3" /> {resp?.timeSpentSec ?? 0}s
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold">
                {outcome === 'correct' && (
                  <span className="flex items-center gap-1 text-[#35C98A]">
                    <CheckCircle2 className="h-4 w-4" /> Correct
                  </span>
                )}
                {outcome === 'incorrect' && (
                  <span className="flex items-center gap-1 text-[#F16C78]">
                    <XCircle className="h-4 w-4" /> Incorrect
                  </span>
                )}
                {outcome === 'unanswered' && (
                  <span className="flex items-center gap-1 text-[#9299AA]">
                    <MinusCircle className="h-4 w-4" /> Unanswered
                  </span>
                )}
                {outcome === 'unverified' && (
                  <span className="flex items-center gap-1 text-[#F5B94C]">
                    <AlertTriangle className="h-4 w-4" /> Unverified
                  </span>
                )}
              </div>
            </div>

            <QuestionImageViewer
              imageUrls={q.imageUrls}
              altPrefix={`Review Q.${index + 1}`}
              compact
            />

            <div className="flex flex-wrap items-center gap-6 text-xs font-mono-num border-t border-white/[0.06] pt-3">
              <span className="text-[#9299AA]">
                Your Answer:{' '}
                <strong className="text-[#F4F5FA]">
                  {isNum
                    ? numResp
                      ? q.answerUnit
                        ? `${numResp} ${q.answerUnit}`
                        : numResp
                      : 'Not Attempted'
                    : sel
                    ? `Option ${sel}`
                    : 'Not Attempted'}
                </strong>
              </span>
              <span className="text-[#9299AA]">
                Verified Answer:{' '}
                <strong
                  className={
                    q.verificationStatus === 'VERIFIED' ? 'text-[#35C98A]' : 'text-[#F5B94C]'
                  }
                >
                  {formatVerifiedAnswerLabel(q)}
                </strong>
              </span>
            </div>

            {(q.solutionImageUrls.length > 0 || q.solutionText) && (
              <div className="rounded-lg border border-white/[0.06] bg-[#0B0D12] p-4 space-y-3">
                <p className="text-xs font-medium text-[#42B8F5]">Solution</p>
                {q.solutionImageUrls.length > 0 && (
                  <QuestionImageViewer
                    imageUrls={q.solutionImageUrls}
                    altPrefix={`Solution Q.${index + 1}`}
                    compact
                  />
                )}
                {q.solutionText && (
                  <p className="text-xs text-[#F4F5FA]/90 leading-relaxed whitespace-pre-wrap">
                    {q.solutionText}
                  </p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
