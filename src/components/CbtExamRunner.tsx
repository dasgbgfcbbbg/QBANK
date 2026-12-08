import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  Eraser,
  Bookmark,
  Send,
  AlertTriangle,
} from 'lucide-react';
import type {
  OptionLetter,
  PaletteState,
  QuestionRecord,
  TestAttempt,
  TestConfig,
  TestQuestionResponse,
} from '../types/domain';
import { QuestionImageViewer } from './QuestionImageViewer';
import {
  checkQuestionNumericAnswer,
  isNumericalQuestion,
} from '../utils/numericCheck';

interface CbtExamRunnerProps {
  config: TestConfig;
  questions: QuestionRecord[];
  onSubmitAttempt: (attempt: TestAttempt) => Promise<void>;
  onCancelExit: () => void;
}

export const CbtExamRunner: React.FC<CbtExamRunnerProps> = ({
  config,
  questions,
  onSubmitAttempt,
  onCancelExit,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(config.durationMinutes * 60);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const lastSwitchTsRef = useRef<number>(Date.now());

  const [responses, setResponses] = useState<Record<string, TestQuestionResponse>>(() => {
    const init: Record<string, TestQuestionResponse> = {};
    questions.forEach((q, idx) => {
      init[q.id] = {
        questionId: q.id,
        selectedOption: null,
        numericResponse: null,
        paletteState: idx === 0 ? 'not_answered' : 'not_visited',
        timeSpentSec: 0,
      };
    });
    return init;
  });

  const [pendingOption, setPendingOption] = useState<OptionLetter | null>(null);
  const [pendingNumeric, setPendingNumeric] = useState<string>('');

  const currentQ = questions[currentIdx];

  // Sync pendingOption & pendingNumeric when switching questions
  useEffect(() => {
    if (!currentQ) return;
    setPendingOption(responses[currentQ.id]?.selectedOption ?? null);
    setPendingNumeric(responses[currentQ.id]?.numericResponse ?? '');
  }, [currentIdx, currentQ?.id]);

  // Helper to commit elapsed seconds on current question
  const commitElapsedTime = (targetMap: Record<string, TestQuestionResponse>, qId: string) => {
    const now = Date.now();
    const delta = Math.max(0, Math.round((now - lastSwitchTsRef.current) / 1000));
    lastSwitchTsRef.current = now;
    const prev = targetMap[qId];
    if (!prev) return targetMap;
    return {
      ...targetMap,
      [qId]: {
        ...prev,
        timeSpentSec: prev.timeSpentSec + delta,
      },
    };
  };

  // Countdown timer with automatic submission
  const submitFinalRef = useRef<(auto: boolean) => Promise<void>>(async () => {});

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void submitFinalRef.current(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const navigateTo = (nextIdx: number, updatedResponses?: Record<string, TestQuestionResponse>) => {
    if (nextIdx < 0 || nextIdx >= questions.length) return;
    const base = updatedResponses ?? commitElapsedTime(responses, currentQ.id);
    const nextQ = questions[nextIdx];
    const nextExisting = base[nextQ.id];
    const finalMap = {
      ...base,
      [nextQ.id]: {
        ...nextExisting,
        paletteState:
          nextExisting.paletteState === 'not_visited'
            ? ('not_answered' as PaletteState)
            : nextExisting.paletteState,
      },
    };
    setResponses(finalMap);
    setCurrentIdx(nextIdx);
  };

  const handleSaveAndNext = () => {
    const base = commitElapsedTime(responses, currentQ.id);
    const prev = base[currentQ.id];
    const isNum = isNumericalQuestion(currentQ);
    const cleanNum = pendingNumeric.trim();
    const hasAnswered = isNum ? cleanNum.length > 0 : Boolean(pendingOption);
    const nextState: PaletteState = hasAnswered ? 'answered' : 'not_answered';
    const nextMap = {
      ...base,
      [currentQ.id]: {
        ...prev,
        selectedOption: isNum ? null : pendingOption,
        numericResponse: isNum ? (cleanNum || null) : null,
        paletteState: nextState,
      },
    };
    if (currentIdx < questions.length - 1) {
      navigateTo(currentIdx + 1, nextMap);
    } else {
      setResponses(nextMap);
    }
  };

  const handleMarkForReview = (advance: boolean) => {
    const base = commitElapsedTime(responses, currentQ.id);
    const prev = base[currentQ.id];
    const isNum = isNumericalQuestion(currentQ);
    const cleanNum = pendingNumeric.trim();
    const hasAnswered = isNum ? cleanNum.length > 0 : Boolean(pendingOption);
    const nextState: PaletteState = hasAnswered
      ? 'answered_marked_review'
      : 'marked_review';
    const nextMap = {
      ...base,
      [currentQ.id]: {
        ...prev,
        selectedOption: isNum ? null : pendingOption,
        numericResponse: isNum ? (cleanNum || null) : null,
        paletteState: nextState,
      },
    };
    if (advance && currentIdx < questions.length - 1) {
      navigateTo(currentIdx + 1, nextMap);
    } else {
      setResponses(nextMap);
    }
  };

  const handleClearResponse = () => {
    setPendingOption(null);
    setPendingNumeric('');
    setResponses((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...prev[currentQ.id],
        selectedOption: null,
        numericResponse: null,
        paletteState: 'not_answered',
      },
    }));
  };

  const handlePrevious = () => {
    if (currentIdx > 0) navigateTo(currentIdx - 1);
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) navigateTo(currentIdx + 1);
  };

  const submitFinal = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const finalResponses = currentQ
        ? commitElapsedTime(responses, currentQ.id)
        : responses;
      // Ensure pending option or numeric value on active question is preserved if user clicked submit directly
      if (currentQ) {
        const isCurrNum = isNumericalQuestion(currentQ);
        const cleanCurrNum = pendingNumeric.trim();
        if (
          isCurrNum &&
          cleanCurrNum &&
          !finalResponses[currentQ.id].numericResponse
        ) {
          finalResponses[currentQ.id] = {
            ...finalResponses[currentQ.id],
            selectedOption: null,
            numericResponse: cleanCurrNum,
            paletteState: 'answered',
          };
        } else if (
          !isCurrNum &&
          pendingOption &&
          finalResponses[currentQ.id].selectedOption === null
        ) {
          finalResponses[currentQ.id] = {
            ...finalResponses[currentQ.id],
            selectedOption: pendingOption,
            paletteState: 'answered',
          };
        }
      }

      const completedAt = Date.now();
      const timeTakenSec = Math.max(1, Math.round((completedAt - startedAtRef.current) / 1000));

      let totalScore = 0;
      let maxScore = 0;
      let correctCount = 0;
      let incorrectCount = 0;
      let unansweredCount = 0;
      let unverifiedCount = 0;

      const subjectBreakdown: TestAttempt['subjectBreakdown'] = {};
      const chapterBreakdown: TestAttempt['chapterBreakdown'] = {};

      for (const q of questions) {
        const resp = finalResponses[q.id];
        const isNum = isNumericalQuestion(q);
        const sel = resp?.selectedOption ?? null;
        const numResp = resp?.numericResponse?.trim() ?? '';
        const hasAttempt = isNum ? numResp.length > 0 : Boolean(sel);
        const hasVerifiedKey =
          q.verificationStatus === 'VERIFIED' &&
          (isNum
            ? q.numericAnswer !== undefined && q.numericAnswer !== null
            : Boolean(q.correctOption));

        if (!subjectBreakdown[q.subject]) {
          subjectBreakdown[q.subject] = { correct: 0, incorrect: 0, unanswered: 0, score: 0, total: 0 };
        }
        if (!chapterBreakdown[q.chapterId]) {
          chapterBreakdown[q.chapterId] = {
            title: q.chapterTitle,
            correct: 0,
            incorrect: 0,
            unanswered: 0,
            accuracyPct: 0,
            total: 0,
          };
        }

        subjectBreakdown[q.subject].total++;
        chapterBreakdown[q.chapterId].total++;

        if (!hasVerifiedKey) {
          unverifiedCount++;
          if (!hasAttempt) {
            unansweredCount++;
            subjectBreakdown[q.subject].unanswered++;
            chapterBreakdown[q.chapterId].unanswered++;
          }
          continue;
        }

        maxScore += config.markingScheme.correct;

        if (!hasAttempt) {
          unansweredCount++;
          totalScore += config.markingScheme.unanswered;
          subjectBreakdown[q.subject].unanswered++;
          subjectBreakdown[q.subject].score += config.markingScheme.unanswered;
          chapterBreakdown[q.chapterId].unanswered++;
        } else {
          const isCorrect = isNum
            ? checkQuestionNumericAnswer(numResp, q.numericAnswer!).isCorrect
            : sel === q.correctOption;

          if (isCorrect) {
            correctCount++;
            totalScore += config.markingScheme.correct;
            subjectBreakdown[q.subject].correct++;
            subjectBreakdown[q.subject].score += config.markingScheme.correct;
            chapterBreakdown[q.chapterId].correct++;
          } else {
            incorrectCount++;
            totalScore += config.markingScheme.incorrect;
            subjectBreakdown[q.subject].incorrect++;
            subjectBreakdown[q.subject].score += config.markingScheme.incorrect;
            chapterBreakdown[q.chapterId].incorrect++;
          }
        }
      }

      for (const chId of Object.keys(chapterBreakdown)) {
        const c = chapterBreakdown[chId];
        const att = c.correct + c.incorrect;
        c.accuracyPct = att > 0 ? Math.round((c.correct / att) * 100) : 0;
      }

      const scoredAttempted = correctCount + incorrectCount;
      const accuracyPct =
        scoredAttempted > 0 ? Math.round((correctCount / scoredAttempted) * 100) : 0;

      const attempt: TestAttempt = {
        id: `test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: config.title,
        mode: config.mode,
        sourceFilter: config.sourceFilter,
        markingScheme: config.markingScheme,
        unscoredPractice: config.allowUnverifiedPractice && unverifiedCount === questions.length,
        startedAt: startedAtRef.current,
        completedAt,
        durationSec: config.durationMinutes * 60,
        timeTakenSec,
        questionIds: questions.map((q) => q.id),
        responses: finalResponses,
        totalScore,
        maxScore,
        correctCount,
        incorrectCount,
        unansweredCount,
        unverifiedCount,
        accuracyPct,
        subjectBreakdown,
        chapterBreakdown,
      };

      await onSubmitAttempt(attempt);
    } finally {
      setSubmitting(false);
    }
  };

  submitFinalRef.current = submitFinal;

  // Section tabs grouped by subject (for mock tests) or chapter/source
  const sections = useMemo(() => {
    const map = new Map<string, { label: string; firstIndex: number; count: number }>();
    questions.forEach((q, idx) => {
      const isMock = q.sourceKind === 'mock_test';
      const key = isMock ? `mock_${q.subject}` : `${q.chapterId}_${q.sourceKind}`;
      if (!map.has(key)) {
        map.set(key, {
          label: isMock
            ? q.subject
            : `${q.chapterTitle.split(' ')[0]} · ${q.sourceKind === 'dpp' ? 'DPP' : 'Class'}`,
          firstIndex: idx,
          count: 0,
        });
      }
      map.get(key)!.count++;
    });
    return [...map.values()];
  }, [questions]);

  const paletteCounts = useMemo(() => {
    const counts: Record<PaletteState, number> = {
      not_visited: 0,
      not_answered: 0,
      answered: 0,
      marked_review: 0,
      answered_marked_review: 0,
    };
    Object.values(responses).forEach((r) => {
      counts[r.paletteState]++;
    });
    return counts;
  }, [responses]);

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const timerTone =
    remainingSec <= 60
      ? 'text-[#F16C78] border-[#F16C78]/40 bg-[#F16C78]/10'
      : remainingSec <= 300
      ? 'text-[#F5B94C] border-[#F5B94C]/40 bg-[#F5B94C]/10'
      : 'text-[#F4F5FA] border-white/[0.08] bg-[#191F2D]';

  const getPaletteBtnStyle = (state: PaletteState, isCurrent: boolean) => {
    const ring = isCurrent ? 'ring-2 ring-[#42B8F5] ring-offset-2 ring-offset-[#131722]' : '';
    switch (state) {
      case 'answered':
        return `bg-[#35C98A] text-[#0B0D12] border-[#35C98A] font-semibold ${ring}`;
      case 'not_answered':
        return `bg-[#F16C78] text-[#0B0D12] border-[#F16C78] font-semibold ${ring}`;
      case 'marked_review':
        return `bg-[#8B7CFF] text-[#0B0D12] border-[#8B7CFF] font-semibold ${ring}`;
      case 'answered_marked_review':
        return `bg-[#8B7CFF] text-[#0B0D12] border-[#35C98A] border-2 font-semibold ${ring}`;
      default:
        return `bg-[#191F2D] text-[#9299AA] border-white/[0.1] ${ring}`;
    }
  };

  if (!currentQ) return null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D12] text-[#F4F5FA]">
      {/* CBT Top Bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#131722] px-4 sm:px-6 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setExitOpen(true)}
            className="rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-1.5 text-xs font-medium text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
          >
            Exit
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-semibold text-[#F4F5FA] truncate">
              {config.title}
            </h2>
            <p className="text-[11px] text-[#9299AA] font-mono-num">
              +{config.markingScheme.correct} / {config.markingScheme.incorrect} / {config.markingScheme.unanswered} · {questions.length} Qs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 rounded-lg border px-3.5 py-1.5 font-mono-num text-sm font-semibold ${timerTone}`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatTimer(remainingSec)}</span>
          </div>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-[#35C98A] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#47D79A] transition-colors cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            Submit Test
          </button>
        </div>
      </header>

      {/* Section Navigation */}
      {sections.length > 1 && (
        <div className="border-b border-white/[0.08] bg-[#131722]/60 px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs text-[#9299AA] shrink-0 mr-1">Sections:</span>
          {sections.map((sec) => {
            const active =
              currentIdx >= sec.firstIndex && currentIdx < sec.firstIndex + sec.count;
            return (
              <button
                key={`${sec.label}_${sec.firstIndex}`}
                type="button"
                onClick={() => navigateTo(sec.firstIndex)}
                className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#8B7CFF] text-[#0B0D12] font-semibold'
                    : 'bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                }`}
              >
                {sec.label} ({sec.count})
              </button>
            );
          })}
        </div>
      )}

      {/* Main CBT Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
        {/* Question Viewport + Option Controls */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-4">
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-2 text-xs text-[#9299AA]">
                <span className="font-mono-num text-sm font-bold text-[#F4F5FA]">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentQ.chapterTitle}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {currentQ.sourceKind === 'dpp'
                    ? currentQ.dppTitle
                    : currentQ.sourceKind === 'mock_test'
                    ? currentQ.mockTestTitle ?? 'Mock Test'
                    : 'Class Questions'}{' '}
                  ({currentQ.originalQuestionNumber})
                </span>
              </div>
              {currentQ.verificationStatus === 'UNVERIFIED' && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F5B94C]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Unscored / Unverified
                </span>
              )}
            </div>

            <QuestionImageViewer
              imageUrls={currentQ.imageUrls}
              altPrefix={`Test question ${currentIdx + 1}`}
            />

            {/* Answer Input: Numerical Keypad or 4 Selectable MCQ Options */}
            {isNumericalQuestion(currentQ) ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0D12] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#42B8F5]">
                    Numerical Value Answer
                  </span>
                  {currentQ.answerUnit && (
                    <span className="rounded-md border border-white/[0.08] bg-[#191F2D] px-2.5 py-0.5 font-mono-num text-xs text-[#9299AA]">
                      Unit: {currentQ.answerUnit}
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={pendingNumeric}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^-?\d*\.?\d*$/.test(v)) setPendingNumeric(v);
                    }}
                    placeholder="Type numerical value..."
                    className="flex-1 rounded-lg border border-white/[0.12] bg-[#131722] px-4 py-3 font-mono-num text-lg font-semibold text-[#F4F5FA] placeholder-[#9299AA]/50 focus:border-[#42B8F5] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '.', '-'].map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() =>
                          setPendingNumeric((prev) => {
                            if (ch === '.' && prev.includes('.')) return prev;
                            if (ch === '-' && prev.length > 0) return prev;
                            return prev + ch;
                          })
                        }
                        className="h-9 w-9 rounded-md border border-white/[0.1] bg-[#191F2D] font-mono-num text-sm font-semibold text-[#F4F5FA] hover:border-[#42B8F5] cursor-pointer"
                      >
                        {ch}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPendingNumeric((prev) => prev.slice(0, -1))}
                      className="h-9 px-2.5 rounded-md border border-white/[0.1] bg-[#191F2D] text-xs font-medium text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
                    >
                      Bksp
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {(['A', 'B', 'C', 'D'] as OptionLetter[]).map((opt) => {
                  const selected = pendingOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPendingOption(opt)}
                      className={`flex items-center justify-center gap-2 rounded-lg border py-3 px-4 text-sm font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#8B7CFF] bg-[#8B7CFF]/20 text-[#F4F5FA]'
                          : 'border-white/[0.1] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA] hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full border flex items-center justify-center text-xs font-mono-num ${
                          selected
                            ? 'border-[#8B7CFF] bg-[#8B7CFF] text-[#0B0D12]'
                            : 'border-white/25'
                        }`}
                      >
                        {opt}
                      </span>
                      <span>Option {opt}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* NTA Action Toolbar */}
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={currentIdx <= 0}
                onClick={handlePrevious}
                className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F4F5FA] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={handleClearResponse}
                className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear Response
              </button>
              <button
                type="button"
                onClick={() => handleMarkForReview(false)}
                className="flex items-center gap-1.5 rounded-lg border border-[#8B7CFF]/40 bg-[#8B7CFF]/10 px-3 py-2 text-xs font-medium text-[#8B7CFF] hover:bg-[#8B7CFF]/20 cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" />
                Mark for Review
              </button>
              <button
                type="button"
                onClick={() => handleMarkForReview(true)}
                className="flex items-center gap-1.5 rounded-lg border border-[#8B7CFF]/40 bg-[#8B7CFF]/15 px-3 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#8B7CFF]/25 cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5 text-[#8B7CFF]" />
                Mark for Review & Next
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx >= questions.length - 1}
                onClick={handleNext}
                className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F4F5FA] disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="rounded-lg bg-[#35C98A] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#47D79A] cursor-pointer"
              >
                Save & Next
              </button>
            </div>
          </div>
        </div>

        {/* Question Palette Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 flex flex-col gap-4">
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#F4F5FA]">
              Question Palette
            </h3>

            {/* 5 Official NTA States Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px] text-[#9299AA]">
              <div className="flex items-center gap-2">
                <span className="h-5 w-5 rounded border border-white/[0.1] bg-[#191F2D] flex items-center justify-center font-mono-num text-[10px] text-[#F4F5FA]">
                  {paletteCounts.not_visited}
                </span>
                <span>Not Visited</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-5 w-5 rounded bg-[#F16C78] flex items-center justify-center font-mono-num text-[10px] font-bold text-[#0B0D12]">
                  {paletteCounts.not_answered}
                </span>
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-5 w-5 rounded bg-[#35C98A] flex items-center justify-center font-mono-num text-[10px] font-bold text-[#0B0D12]">
                  {paletteCounts.answered}
                </span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-5 w-5 rounded bg-[#8B7CFF] flex items-center justify-center font-mono-num text-[10px] font-bold text-[#0B0D12]">
                  {paletteCounts.marked_review}
                </span>
                <span>Marked Review</span>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <span className="h-5 w-5 rounded bg-[#8B7CFF] border-2 border-[#35C98A] flex items-center justify-center font-mono-num text-[10px] font-bold text-[#0B0D12]">
                  {paletteCounts.answered_marked_review}
                </span>
                <span>Answered & Marked for Review</span>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-3 grid grid-cols-5 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const st = responses[q.id]?.paletteState ?? 'not_visited';
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => navigateTo(idx)}
                    className={`rounded-md border py-2 text-xs font-mono-num transition-all cursor-pointer ${getPaletteBtnStyle(
                      st,
                      idx === currentIdx
                    )}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border border-white/[0.1] bg-[#131722] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F4F5FA]">
              Confirm Test Submission
            </h3>
            <p className="text-xs text-[#9299AA]">
              Review your question status summary before finalizing your CBT attempt.
            </p>
            <div className="rounded-lg border border-white/[0.08] bg-[#0B0D12] divide-y divide-white/[0.06] text-xs">
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Answered</span>
                <span className="font-mono-num font-semibold text-[#35C98A]">
                  {paletteCounts.answered}
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Answered & Marked for Review</span>
                <span className="font-mono-num font-semibold text-[#8B7CFF]">
                  {paletteCounts.answered_marked_review}
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Marked for Review (No Answer)</span>
                <span className="font-mono-num font-semibold text-[#F5B94C]">
                  {paletteCounts.marked_review}
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Not Answered</span>
                <span className="font-mono-num font-semibold text-[#F16C78]">
                  {paletteCounts.not_answered}
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Not Visited</span>
                <span className="font-mono-num text-[#F4F5FA]">
                  {paletteCounts.not_visited}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-white/[0.08] px-4 py-2 text-xs font-medium text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
              >
                Return to Exam
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={submitFinal}
                className="rounded-lg bg-[#35C98A] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#47D79A] cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {exitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl border border-white/[0.1] bg-[#131722] p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#F4F5FA]">
              Abandon Active Test?
            </h3>
            <p className="text-xs text-[#9299AA]">
              Exiting without submitting will discard this active test session.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setExitOpen(false)}
                className="rounded-lg border border-white/[0.08] px-3.5 py-2 text-xs font-medium text-[#F4F5FA] cursor-pointer"
              >
                Resume Test
              </button>
              <button
                type="button"
                onClick={onCancelExit}
                className="rounded-lg bg-[#F16C78] px-3.5 py-2 text-xs font-semibold text-[#0B0D12] cursor-pointer"
              >
                Discard & Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
