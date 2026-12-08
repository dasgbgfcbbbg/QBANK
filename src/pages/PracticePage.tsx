import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  Edit3,
} from 'lucide-react';
import type {
  ChapterMeta,
  MockTestMeta,
  OptionLetter,
  QuestionRecord,
  SubjectName,
} from '../types/domain';
import { QuestionImageViewer } from '../components/QuestionImageViewer';
import { ManualVerifyModal, type ManualVerifyPayload } from '../components/ManualVerifyModal';
import {
  checkQuestionNumericAnswer,
  formatVerifiedAnswerLabel,
  isNumericalQuestion,
} from '../utils/numericCheck';

export interface PracticeFilterState {
  chapterId: string;
  sourceKind: 'class_question' | 'dpp' | 'mock_test' | 'all';
  dppId?: string | null;
  mockTestId?: string | null;
  subjectFilter?: SubjectName | null;
  onlyIncorrect?: boolean;
  onlyBookmarked?: boolean;
  initialQuestionId?: string;
}

interface PracticePageProps {
  chapters: ChapterMeta[];
  mockTests: MockTestMeta[];
  questions: QuestionRecord[];
  filter: PracticeFilterState;
  onChangeFilter: (next: PracticeFilterState) => void;
  onRecordAttempt: (question: QuestionRecord, result: 'correct' | 'incorrect') => Promise<void>;
  onToggleBookmark: (question: QuestionRecord) => Promise<void>;
  onToggleDifficult: (question: QuestionRecord) => Promise<void>;
  onSaveManualVerify: (questionId: string, payload: ManualVerifyPayload) => Promise<void>;
}

export const PracticePage: React.FC<PracticePageProps> = ({
  chapters,
  mockTests,
  questions,
  filter,
  onChangeFilter,
  onRecordAttempt,
  onToggleBookmark,
  onToggleDifficult,
  onSaveManualVerify,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<OptionLetter | null>(null);
  const [numericInput, setNumericInput] = useState('');
  const [numericChecked, setNumericChecked] = useState<{
    submittedRaw: string;
    isCorrect: boolean;
  } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const selectedChapter = chapters.find((c) => c.id === filter.chapterId);

  const pool = useMemo(() => {
    return questions.filter((q) => {
      if (filter.sourceKind === 'mock_test') {
        if (q.sourceKind !== 'mock_test') return false;
        if (filter.mockTestId && q.mockTestId !== filter.mockTestId) return false;
        if (filter.subjectFilter && q.subject !== filter.subjectFilter) return false;
      } else {
        if (filter.chapterId && q.chapterId !== filter.chapterId) return false;
        if (filter.sourceKind !== 'all' && q.sourceKind !== filter.sourceKind) return false;
        if (filter.dppId && q.dppId !== filter.dppId) return false;
      }
      if (filter.onlyIncorrect && q.lastResult !== 'incorrect') return false;
      if (filter.onlyBookmarked && !q.bookmarked) return false;
      return true;
    });
  }, [questions, filter]);

  useEffect(() => {
    if (filter.initialQuestionId) {
      const idx = pool.findIndex((q) => q.id === filter.initialQuestionId);
      setCurrentIndex(idx >= 0 ? idx : 0);
    } else {
      setCurrentIndex(0);
    }
    setSelectedOption(null);
    setNumericInput('');
    setNumericChecked(null);
    setRevealed(false);
  }, [filter, pool.length]);

  const currentQuestion = pool[currentIndex] ?? null;

  const handleSelectAndCheck = async (opt: OptionLetter) => {
    setSelectedOption(opt);
    if (
      currentQuestion &&
      currentQuestion.verificationStatus === 'VERIFIED' &&
      currentQuestion.correctOption
    ) {
      setRevealed(true);
      const isCorrect = opt === currentQuestion.correctOption;
      await onRecordAttempt(currentQuestion, isCorrect ? 'correct' : 'incorrect');
    }
  };

  const handleCheckNumeric = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentQuestion || !numericInput.trim()) return;
    if (
      currentQuestion.verificationStatus === 'VERIFIED' &&
      currentQuestion.numericAnswer !== undefined &&
      currentQuestion.numericAnswer !== null
    ) {
      const res = checkQuestionNumericAnswer(numericInput, currentQuestion.numericAnswer);
      setNumericChecked({ submittedRaw: numericInput.trim(), isCorrect: res.isCorrect });
      setRevealed(true);
      if (res.parsed !== null) {
        await onRecordAttempt(currentQuestion, res.isCorrect ? 'correct' : 'incorrect');
      }
    } else {
      setRevealed(true);
    }
  };

  const goIndex = (idx: number) => {
    setCurrentIndex(idx);
    setSelectedOption(null);
    setNumericInput('');
    setNumericChecked(null);
    setRevealed(false);
  };

  return (
    <div className="space-y-6">
      {/* Practice Scope Controls */}
      <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {filter.sourceKind === 'mock_test' ? (
            <>
              <select
                value={filter.mockTestId ?? mockTests[0]?.id ?? ''}
                onChange={(e) =>
                  onChangeFilter({
                    chapterId: '',
                    sourceKind: 'mock_test',
                    mockTestId: e.target.value || null,
                    subjectFilter: filter.subjectFilter ?? null,
                  })
                }
                className="rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-xs sm:text-sm text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
              >
                {mockTests.map((mt) => (
                  <option key={mt.id} value={mt.id}>
                    {mt.title} ({mt.questionCount} Qs)
                  </option>
                ))}
              </select>

              <select
                value={filter.subjectFilter ?? ''}
                onChange={(e) =>
                  onChangeFilter({
                    ...filter,
                    subjectFilter: (e.target.value || null) as SubjectName | null,
                  })
                }
                className="rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-xs text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
              >
                <option value="">All Sections (180 Qs)</option>
                <option value="Physics">Physics (Q1–45)</option>
                <option value="Chemistry">Chemistry (Q46–90)</option>
                <option value="Botany">Botany (Q91–135)</option>
                <option value="Zoology">Zoology (Q136–180)</option>
              </select>
            </>
          ) : (
            <select
              value={filter.chapterId}
              onChange={(e) =>
                onChangeFilter({
                  chapterId: e.target.value,
                  sourceKind: filter.sourceKind,
                  dppId: null,
                })
              }
              className="rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-xs sm:text-sm text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
            >
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.order}. {c.title}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex flex-wrap rounded-lg bg-[#0B0D12] border border-white/[0.08] p-0.5">
            {(
              [
                ['dpp', 'DPP'],
                ['class_question', 'Class Questions'],
                ['mock_test', 'Mock Tests'],
                ['all', 'Combined'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  if (k === 'mock_test') {
                    onChangeFilter({
                      chapterId: '',
                      sourceKind: 'mock_test',
                      dppId: null,
                      mockTestId: filter.mockTestId ?? mockTests[0]?.id ?? null,
                      subjectFilter: filter.subjectFilter ?? null,
                    });
                  } else {
                    onChangeFilter({
                      chapterId: filter.chapterId || chapters[0]?.id || '',
                      sourceKind: k,
                      dppId: null,
                      mockTestId: null,
                      subjectFilter: null,
                    });
                  }
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  filter.sourceKind === k
                    ? 'bg-[#8B7CFF] text-[#0B0D12] font-semibold'
                    : 'text-[#9299AA] hover:text-[#F4F5FA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filter.sourceKind === 'dpp' && selectedChapter && selectedChapter.dpps.length > 0 && (
            <select
              value={filter.dppId ?? ''}
              onChange={(e) =>
                onChangeFilter({
                  ...filter,
                  dppId: e.target.value || null,
                })
              }
              className="rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-xs text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
            >
              <option value="">All DPPs in Chapter ({selectedChapter.dppCount})</option>
              {selectedChapter.dpps.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.questionCount} Qs)
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="font-mono-num text-xs text-[#9299AA]">
          {pool.length > 0 ? `${currentIndex + 1} / ${pool.length}` : '0 questions'}
        </div>
      </div>

      {!currentQuestion ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#131722] p-12 text-center text-sm text-[#9299AA]">
          No questions available for the selected filter. Choose another DPP, chapter, or mock test section above.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Original PDF Question Image Pane */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9299AA]">
                  <span className="font-mono-num text-sm font-semibold text-[#F4F5FA]">
                    {currentQuestion.originalQuestionNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.chapterTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      currentQuestion.sourceKind === 'dpp' ? 'text-[#42B8F5]' : 'text-[#8B7CFF]'
                    }
                  >
                    {currentQuestion.sourceKind === 'class_question'
                      ? 'Class Questions'
                      : currentQuestion.sourceKind === 'mock_test'
                      ? currentQuestion.mockTestTitle ?? 'Mock Test'
                      : currentQuestion.dppTitle}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    Page {currentQuestion.sourcePageNumbers.join(', ')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(currentQuestion)}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      currentQuestion.bookmarked
                        ? 'border-[#F5B94C]/40 bg-[#F5B94C]/10 text-[#F5B94C]'
                        : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {currentQuestion.bookmarked ? 'Bookmarked' : 'Bookmark'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleDifficult(currentQuestion)}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      currentQuestion.flaggedDifficult
                        ? 'border-[#F16C78]/40 bg-[#F16C78]/10 text-[#F16C78]'
                        : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Difficult
                  </button>
                </div>
              </div>

              <QuestionImageViewer
                imageUrls={currentQuestion.imageUrls}
                altPrefix={`${currentQuestion.chapterTitle} ${currentQuestion.originalQuestionNumber}`}
              />
            </div>

            {/* Revealed Solution Section */}
            {revealed && (
              <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-[#F4F5FA]">
                    Answer & Solution
                  </h3>
                  {currentQuestion.verificationStatus === 'VERIFIED' ? (
                    <span className="text-xs font-medium text-[#35C98A] flex items-center gap-1">
                      <CheckCircle2 className="h-4 w-4" />
                      Verified Answer: {formatVerifiedAnswerLabel(currentQuestion)}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[#F5B94C] flex items-center gap-1">
                      <AlertTriangle className="h-4 w-4" />
                      UNVERIFIED ({currentQuestion.rawAnswerKey ?? 'No answer key in source PDF'})
                    </span>
                  )}
                </div>

                {currentQuestion.solutionImageUrls.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-[#9299AA]">Original PDF Solution:</p>
                    <QuestionImageViewer
                      imageUrls={currentQuestion.solutionImageUrls}
                      altPrefix={`${currentQuestion.originalQuestionNumber} solution`}
                      compact
                    />
                  </div>
                )}

                {currentQuestion.solutionText && (
                  <div className="rounded-lg border border-white/[0.06] bg-[#0B0D12] p-3.5 text-sm text-[#F4F5FA]/90 leading-relaxed whitespace-pre-wrap">
                    {currentQuestion.solutionText}
                  </div>
                )}

                {currentQuestion.solutionImageUrls.length === 0 &&
                  !currentQuestion.solutionText && (
                    <p className="text-xs text-[#9299AA]">
                      No written solution was included in this PDF. You can add or verify the key manually using the button on the right.
                    </p>
                  )}
              </div>
            )}
          </div>

          {/* Right Answer & Navigation Panel */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#F4F5FA]">
                  {isNumericalQuestion(currentQuestion)
                    ? 'Enter Numerical Answer'
                    : currentQuestion.questionType === 'subjective_or_mcq' &&
                      !currentQuestion.correctOption &&
                      currentQuestion.rawAnswerKey
                    ? 'Formula / Subjective Check'
                    : 'Select Option'}
                </h3>
                {currentQuestion.verificationStatus === 'UNVERIFIED' && (
                  <span className="text-[11px] font-medium text-[#F5B94C]">UNVERIFIED</span>
                )}
              </div>

              {isNumericalQuestion(currentQuestion) ? (
                <form onSubmit={handleCheckNumeric} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="any"
                      value={numericInput}
                      onChange={(e) => setNumericInput(e.target.value)}
                      placeholder="Enter numeric value..."
                      className="flex-1 rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3.5 py-2.5 font-mono-num text-base text-[#F4F5FA] placeholder-[#9299AA]/50 focus:border-[#42B8F5] focus:outline-none"
                    />
                    {currentQuestion.answerUnit && (
                      <span className="rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2.5 font-mono-num text-xs font-medium text-[#9299AA]">
                        {currentQuestion.answerUnit}
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!numericInput.trim()}
                    className="w-full rounded-lg bg-[#42B8F5] px-4 py-2.5 text-xs font-semibold text-[#0B0D12] hover:bg-[#5EC5F8] disabled:opacity-40 cursor-pointer"
                  >
                    Check Numerical Answer
                  </button>

                  {numericChecked && currentQuestion.verificationStatus === 'VERIFIED' && (
                    <div
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                        numericChecked.isCorrect
                          ? 'border-[#35C98A]/40 bg-[#35C98A]/10 text-[#35C98A]'
                          : 'border-[#F16C78]/40 bg-[#F16C78]/10 text-[#F16C78]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        {numericChecked.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        {numericChecked.isCorrect
                          ? 'Correct!'
                          : `Incorrect (Entered ${numericChecked.submittedRaw})`}
                      </span>
                      <span className="font-mono-num">
                        Ans: {formatVerifiedAnswerLabel(currentQuestion)}
                      </span>
                    </div>
                  )}
                </form>
              ) : currentQuestion.questionType === 'subjective_or_mcq' &&
                !currentQuestion.correctOption &&
                currentQuestion.rawAnswerKey ? (
                <div className="space-y-3">
                  <p className="text-xs text-[#9299AA]">
                    This slide has a formula/text answer rather than 4 MCQ options. Solve it first, reveal the answer key, and mark your result:
                  </p>
                  {revealed && (
                    <div className="rounded-lg border border-[#35C98A]/30 bg-[#35C98A]/10 px-3.5 py-2.5 text-xs text-[#35C98A] font-medium">
                      Key: {currentQuestion.rawAnswerKey}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRevealed(true);
                        void onRecordAttempt(currentQuestion, 'correct');
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-[#35C98A]/30 bg-[#35C98A]/10 py-2.5 text-xs font-semibold text-[#35C98A] hover:bg-[#35C98A]/20 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Solved Right
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRevealed(true);
                        void onRecordAttempt(currentQuestion, 'incorrect');
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-[#F16C78]/30 bg-[#F16C78]/10 py-2.5 text-xs font-semibold text-[#F16C78] hover:bg-[#F16C78]/20 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Needs Review
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {(['A', 'B', 'C', 'D'] as OptionLetter[]).map((opt) => {
                    const isSelected = selectedOption === opt;
                    const isCorrect =
                      revealed &&
                      currentQuestion.verificationStatus === 'VERIFIED' &&
                      currentQuestion.correctOption === opt;
                    const isWrongSelected =
                      revealed &&
                      isSelected &&
                      currentQuestion.verificationStatus === 'VERIFIED' &&
                      currentQuestion.correctOption !== opt;

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectAndCheck(opt)}
                        className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                          isCorrect
                            ? 'border-[#35C98A] bg-[#35C98A]/15 text-[#35C98A]'
                            : isWrongSelected
                            ? 'border-[#F16C78] bg-[#F16C78]/15 text-[#F16C78]'
                            : isSelected
                            ? 'border-[#8B7CFF] bg-[#8B7CFF]/15 text-[#F4F5FA]'
                            : 'border-white/[0.08] bg-[#191F2D] text-[#F4F5FA] hover:border-white/25'
                        }`}
                      >
                        <span>Option {opt}</span>
                        {isCorrect && <CheckCircle2 className="h-4 w-4" />}
                        {isWrongSelected && <XCircle className="h-4 w-4" />}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRevealed((r) => !r)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-[#191F2D] px-4 py-2.5 text-xs font-medium text-[#F4F5FA] hover:bg-[#222A3D] cursor-pointer"
                >
                  <Eye className="h-4 w-4 text-[#42B8F5]" />
                  {revealed ? 'Hide Solution / Key' : 'Show Answer & Solution'}
                </button>

                <button
                  type="button"
                  onClick={() => setVerifying(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-transparent px-4 py-2 text-xs font-medium text-[#9299AA] hover:text-[#F4F5FA] hover:bg-white/[0.04] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit / Verify Answer Mapping
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  disabled={currentIndex <= 0}
                  onClick={() => goIndex(currentIndex - 1)}
                  className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3.5 py-2 text-xs font-medium text-[#F4F5FA] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={currentIndex >= pool.length - 1}
                  onClick={() => goIndex(currentIndex + 1)}
                  className="flex items-center gap-1 rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-[#0B0D12] disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Compact Question Jumper */}
            <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4">
              <p className="text-xs font-medium text-[#9299AA] mb-2.5">
                Question Sequence ({pool.length})
              </p>
              <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-6 gap-1.5 max-h-56 overflow-y-auto pr-1">
                {pool.map((item, idx) => {
                  const isCurr = idx === currentIndex;
                  const tone =
                    item.lastResult === 'correct'
                      ? 'border-[#35C98A]/50 bg-[#35C98A]/15 text-[#35C98A]'
                      : item.lastResult === 'incorrect'
                      ? 'border-[#F16C78]/50 bg-[#F16C78]/15 text-[#F16C78]'
                      : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA]';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => goIndex(idx)}
                      className={`rounded-md border py-1.5 text-xs font-mono-num font-medium transition-colors cursor-pointer ${
                        isCurr
                          ? 'border-[#8B7CFF] bg-[#8B7CFF] text-[#0B0D12] font-bold'
                          : tone
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {verifying && currentQuestion && (
        <ManualVerifyModal
          question={currentQuestion}
          onClose={() => setVerifying(false)}
          onSave={onSaveManualVerify}
        />
      )}
    </div>
  );
};
