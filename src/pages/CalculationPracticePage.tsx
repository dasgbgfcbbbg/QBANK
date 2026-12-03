import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import type {
  CalcDifficulty,
  CalcErrorTag,
  CalcProblem,
  CalcProblemAttempt,
  CalcRound,
  CalcSubject,
} from '../types/domain';
import {
  checkNumericAnswer,
  generateValidatedCalculationSet,
} from '../engines/calculationGenerator';
import { RichMathText } from '../components/MathText';

interface CalculationPracticePageProps {
  calcRounds: CalcRound[];
  onSaveRound: (round: CalcRound) => Promise<void>;
}

const ERROR_TAGS: Array<{ id: CalcErrorTag; label: string }> = [
  { id: 'formula', label: 'Formula Mistake' },
  { id: 'unit_conversion', label: 'Unit Conversion' },
  { id: 'arithmetic', label: 'Arithmetic / Log Slip' },
  { id: 'sign_error', label: 'Sign Convention' },
];

export const CalculationPracticePage: React.FC<CalculationPracticePageProps> = ({
  calcRounds,
  onSaveRound,
}) => {
  const [subject, setSubject] = useState<CalcSubject>('Physical Chemistry');
  const [difficulty, setDifficulty] = useState<CalcDifficulty>(2);
  const [problemCount, setProblemCount] = useState(8);
  const [timedMode, setTimedMode] = useState(true);
  const [minutesLimit, setMinutesLimit] = useState(12);

  // Active session state
  const [activeProblems, setActiveProblems] = useState<CalcProblem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [attempts, setAttempts] = useState<CalcProblemAttempt[]>([]);
  const [checkedCurrent, setCheckedCurrent] = useState<CalcProblemAttempt | null>(null);
  const [elapsedRoundSec, setElapsedRoundSec] = useState(0);
  const [finishedRound, setFinishedRound] = useState<CalcRound | null>(null);
  const qStartTsRef = useRef<number>(Date.now());

  // Stats across previous rounds
  const summaryStats = useMemo(() => {
    if (calcRounds.length === 0) {
      return { totalRounds: 0, totalSolved: 0, accuracyPct: null as number | null, avgTimeSec: null as number | null, errorCounts: {} as Record<string, number> };
    }
    let solved = 0;
    let correct = 0;
    let timeSum = 0;
    const errorCounts: Record<string, number> = {};
    for (const r of calcRounds) {
      solved += r.totalProblems;
      correct += r.correctCount;
      timeSum += r.totalTimeSec;
      for (const a of r.attempts) {
        if (!a.isCorrect && a.errorTag !== 'none') {
          errorCounts[a.errorTag] = (errorCounts[a.errorTag] ?? 0) + 1;
        }
      }
    }
    return {
      totalRounds: calcRounds.length,
      totalSolved: solved,
      accuracyPct: solved > 0 ? Math.round((correct / solved) * 100) : 0,
      avgTimeSec: solved > 0 ? Math.round(timeSum / solved) : 0,
      errorCounts,
    };
  }, [calcRounds]);

  // Suggest difficulty progression based on recent rounds in selected subject
  const recommendedDifficulty = useMemo(() => {
    const subRounds = calcRounds.filter((r) => r.subject === subject).slice(0, 3);
    if (subRounds.length === 0) return null;
    const avgAcc =
      subRounds.reduce((s, r) => s + r.accuracyPct, 0) / subRounds.length;
    if (avgAcc >= 85 && subRounds[0].difficulty < 3) {
      return (subRounds[0].difficulty + 1) as CalcDifficulty;
    }
    return null;
  }, [calcRounds, subject]);

  useEffect(() => {
    if (!activeProblems || finishedRound) return;
    const id = window.setInterval(() => {
      setElapsedRoundSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeProblems, finishedRound]);

  const startRound = () => {
    const set = generateValidatedCalculationSet(subject, difficulty, problemCount);
    setActiveProblems(set);
    setIdx(0);
    setUserInput('');
    setAttempts([]);
    setCheckedCurrent(null);
    setElapsedRoundSec(0);
    setFinishedRound(null);
    qStartTsRef.current = Date.now();
  };

  const handleCheckAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblems || checkedCurrent) return;
    const prob = activeProblems[idx];
    const timeSpentSec = Math.max(1, Math.round((Date.now() - qStartTsRef.current) / 1000));
    const res = checkNumericAnswer(userInput, prob.expectedValue, prob.tolerancePct);
    const attempt: CalcProblemAttempt = {
      problem: prob,
      userValueRaw: userInput,
      userValueNum: res.parsed,
      isCorrect: res.isCorrect,
      timeSpentSec,
      errorTag: res.isCorrect ? 'none' : 'arithmetic',
    };
    setCheckedCurrent(attempt);
  };

  const updateCurrentErrorTag = (tag: CalcErrorTag) => {
    if (!checkedCurrent) return;
    setCheckedCurrent({ ...checkedCurrent, errorTag: tag });
  };

  const handleNextOrFinish = async () => {
    if (!activeProblems || !checkedCurrent) return;
    const nextAttempts = [...attempts, checkedCurrent];
    setAttempts(nextAttempts);

    if (idx < activeProblems.length - 1) {
      setIdx(idx + 1);
      setUserInput('');
      setCheckedCurrent(null);
      qStartTsRef.current = Date.now();
    } else {
      const correctCount = nextAttempts.filter((a) => a.isCorrect).length;
      const totalTimeSec = nextAttempts.reduce((s, a) => s + a.timeSpentSec, 0);
      const round: CalcRound = {
        id: `calc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subject,
        difficulty,
        timedMode,
        timeLimitSec: minutesLimit * 60,
        completedAt: Date.now(),
        totalProblems: nextAttempts.length,
        correctCount,
        accuracyPct: Math.round((correctCount / nextAttempts.length) * 100),
        totalTimeSec,
        avgTimeSec: Math.round(totalTimeSec / nextAttempts.length),
        attempts: nextAttempts,
      };
      await onSaveRound(round);
      setFinishedRound(round);
    }
  };

  // Finished Round View
  if (finishedRound) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">
              Calculation Round Summary · {finishedRound.subject}
            </h2>
            <p className="mt-1 text-sm text-[#9299AA]">
              Level {finishedRound.difficulty} · {finishedRound.totalProblems} numericals completed in{' '}
              <span className="font-mono-num text-[#F4F5FA]">{finishedRound.totalTimeSec}s</span>
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveProblems(null);
                setFinishedRound(null);
              }}
              className="rounded-lg border border-white/[0.08] bg-[#131722] px-4 py-2 text-xs font-medium text-[#F4F5FA] cursor-pointer"
            >
              Configure New Round
            </button>
            <button
              type="button"
              onClick={startRound}
              className="flex items-center gap-1.5 rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-[#0B0D12] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Repeat Level {finishedRound.difficulty}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
            <p className="text-xs text-[#9299AA]">Score</p>
            <p className="mt-2 font-mono-num text-2xl font-bold text-[#F4F5FA]">
              {finishedRound.correctCount} / {finishedRound.totalProblems}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
            <p className="text-xs text-[#9299AA]">Accuracy</p>
            <p className="mt-2 font-mono-num text-2xl font-bold text-[#35C98A]">
              {finishedRound.accuracyPct}%
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
            <p className="text-xs text-[#9299AA]">Avg Time / Question</p>
            <p className="mt-2 font-mono-num text-2xl font-bold text-[#42B8F5]">
              {finishedRound.avgTimeSec}s
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
            <p className="text-xs text-[#9299AA]">Total Duration</p>
            <p className="mt-2 font-mono-num text-2xl font-bold text-[#F4F5FA]">
              {finishedRound.totalTimeSec}s
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {finishedRound.attempts.map((a, i) => (
            <div
              key={a.problem.id}
              className="rounded-xl border border-white/[0.08] bg-[#131722] p-5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#9299AA]">
                  #{i + 1} · {a.problem.topic} · <span className="font-mono-num">{a.timeSpentSec}s</span>
                </span>
                {a.isCorrect ? (
                  <span className="text-[#35C98A] font-medium flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                  </span>
                ) : (
                  <span className="text-[#F16C78] font-medium flex items-center gap-1">
                    <XCircle className="h-3.5 w-3.5" /> Incorrect ({a.errorTag.replace('_', ' ')})
                  </span>
                )}
              </div>
              <div className="text-sm text-[#F4F5FA]">
                <RichMathText text={a.problem.promptLatex} />
              </div>
              <p className="text-xs font-mono-num text-[#9299AA]">
                Your answer: <span className="text-[#F4F5FA]">{a.userValueRaw || '—'}</span> · Expected:{' '}
                <span className="text-[#35C98A]">
                  {a.problem.expectedValue} {a.problem.unit}
                </span>
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Active Problem Solving View
  if (activeProblems) {
    const prob = activeProblems[idx];
    const timeRemaining = timedMode ? Math.max(0, minutesLimit * 60 - elapsedRoundSec) : elapsedRoundSec;
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-xs text-[#42B8F5]">
              {prob.subject} · Level {prob.difficulty} · {prob.topic}
            </p>
            <h2 className="font-display text-xl font-bold text-[#F4F5FA] mt-0.5">
              Numerical {idx + 1} of {activeProblems.length}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#131722] px-3 py-1.5 font-mono-num text-sm text-[#F4F5FA]">
              <Clock className="h-4 w-4 text-[#8B7CFF]" />
              <span>
                {timedMode ? 'Left ' : 'Elapsed '}
                {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveProblems(null)}
              className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-xs text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-6">
          <div className="text-base leading-relaxed text-[#F4F5FA]">
            <RichMathText text={prob.promptLatex} />
          </div>

          <form onSubmit={handleCheckAnswer} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <input
                  type="text"
                  inputMode="decimal"
                  disabled={Boolean(checkedCurrent)}
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder={`Enter numeric value (${prob.unit})...`}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-4 py-3 font-mono-num text-base text-[#F4F5FA] placeholder-[#9299AA]/50 focus:border-[#8B7CFF] focus:outline-none"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono-num text-[#9299AA]">
                  {prob.unit}
                </span>
              </div>
              {!checkedCurrent && (
                <button
                  type="submit"
                  className="rounded-lg bg-[#8B7CFF] px-6 py-3 text-sm font-semibold text-[#0B0D12] hover:bg-[#9D90FF] cursor-pointer whitespace-nowrap"
                >
                  Check Answer
                </button>
              )}
            </div>
            <p className="text-xs text-[#9299AA]">Hint: {prob.significantHint}</p>
          </form>

          {checkedCurrent && (
            <div className="border-t border-white/[0.08] pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {checkedCurrent.isCorrect ? (
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#35C98A]">
                    <CheckCircle2 className="h-5 w-5" />
                    Correct! Expected: {prob.expectedValue} {prob.unit} (Time: {checkedCurrent.timeSpentSec}s)
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#F16C78]">
                    <XCircle className="h-5 w-5" />
                    Incorrect. Expected: {prob.expectedValue} {prob.unit} (Time: {checkedCurrent.timeSpentSec}s)
                  </div>
                )}
              </div>

              {!checkedCurrent.isCorrect && (
                <div>
                  <p className="text-xs text-[#9299AA] mb-2">
                    Tag mistake cause for analytics:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ERROR_TAGS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateCurrentErrorTag(t.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                          checkedCurrent.errorTag === t.id
                            ? 'border-[#F16C78] bg-[#F16C78]/15 text-[#F16C78]'
                            : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-white/[0.08] bg-[#0B0D12] p-4 space-y-2">
                <p className="text-xs font-medium text-[#42B8F5]">Step-by-Step Solution</p>
                {prob.stepsLatex.map((step, i) => (
                  <div key={i} className="text-sm text-[#F4F5FA] overflow-x-auto py-0.5">
                    <RichMathText text={`$$${step}$$`} />
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="rounded-lg bg-[#35C98A] px-5 py-2.5 text-xs font-semibold text-[#0B0D12] hover:bg-[#47D79A] cursor-pointer"
                >
                  {idx < activeProblems.length - 1 ? 'Next Numerical' : 'Finish & Save Round'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Configuration Hub
  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">
          Calculation Practice Lab
        </h2>
        <p className="mt-1 text-sm text-[#9299AA]">
          100% numerical multi-step problems for Physics and Physical Chemistry. Validated math, unit checks, timed rounds, and error-pattern tracking.
        </p>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <p className="text-xs text-[#9299AA]">Rounds Completed</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#F4F5FA]">
            {summaryStats.totalRounds}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <p className="text-xs text-[#9299AA]">Numericals Solved</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#42B8F5]">
            {summaryStats.totalSolved}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <p className="text-xs text-[#9299AA]">Calculation Accuracy</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#35C98A]">
            {summaryStats.accuracyPct !== null ? `${summaryStats.accuracyPct}%` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <p className="text-xs text-[#9299AA]">Avg Time / Problem</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#8B7CFF]">
            {summaryStats.avgTimeSec !== null ? `${summaryStats.avgTimeSec}s` : '—'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#8B7CFF]" />
            <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
              Configure Numerical Drill
            </h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9299AA] mb-2">Subject</label>
            <div className="grid grid-cols-2 gap-3">
              {(['Physical Chemistry', 'Physics'] as CalcSubject[]).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubject(sub)}
                  className={`rounded-lg border py-3 px-4 text-sm font-semibold transition-colors cursor-pointer ${
                    subject === sub
                      ? 'border-[#8B7CFF] bg-[#8B7CFF]/15 text-[#F4F5FA]'
                      : 'border-white/[0.08] bg-[#0B0D12] text-[#9299AA] hover:text-[#F4F5FA]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#9299AA]">Difficulty Level</label>
              {recommendedDifficulty && (
                <button
                  type="button"
                  onClick={() => setDifficulty(recommendedDifficulty)}
                  className="flex items-center gap-1 text-xs text-[#35C98A] hover:underline cursor-pointer"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  Ready for Level {recommendedDifficulty}
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  [1, 'Level 1 · Foundational'],
                  [2, 'Level 2 · NEET Standard'],
                  [3, 'Level 3 · Multi-Step'],
                ] as const
              ).map(([lvl, label]) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-lg border py-2.5 px-3 text-xs font-medium transition-colors cursor-pointer ${
                    difficulty === lvl
                      ? 'border-[#42B8F5] bg-[#42B8F5]/15 text-[#F4F5FA]'
                      : 'border-white/[0.08] bg-[#0B0D12] text-[#9299AA] hover:text-[#F4F5FA]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1">
                Number of Numericals
              </label>
              <input
                type="number"
                min={3}
                max={30}
                value={problemCount}
                onChange={(e) => setProblemCount(Math.max(3, Math.min(30, Number(e.target.value))))}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F4F5FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1">
                Target Time (Minutes)
              </label>
              <input
                type="number"
                min={2}
                max={60}
                disabled={!timedMode}
                value={minutesLimit}
                onChange={(e) => setMinutesLimit(Math.max(2, Number(e.target.value)))}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F4F5FA] disabled:opacity-40"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#F4F5FA] cursor-pointer">
            <input
              type="checkbox"
              checked={timedMode}
              onChange={(e) => setTimedMode(e.target.checked)}
              className="accent-[#8B7CFF]"
            />
            Enable Timed Calculation Round
          </label>

          <button
            type="button"
            onClick={startRound}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#8B7CFF] px-5 py-3 text-sm font-semibold text-[#0B0D12] hover:bg-[#9D90FF] cursor-pointer"
          >
            <Play className="h-4 w-4" />
            Start Calculation Round ({problemCount} Numericals)
          </button>
        </div>

        {/* Repeated Error Breakdown */}
        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
            Repeated Calculation Errors
          </h3>
          {Object.keys(summaryStats.errorCounts).length > 0 ? (
            <div className="space-y-3">
              {ERROR_TAGS.map((tag) => {
                const count = summaryStats.errorCounts[tag.id] ?? 0;
                return (
                  <div key={tag.id} className="flex items-center justify-between text-xs">
                    <span className="text-[#9299AA]">{tag.label}</span>
                    <span className="font-mono-num font-semibold text-[#F16C78]">{count}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#9299AA]">
              No calculation mistakes logged yet. Any missed numericals and tagged causes (formula, unit conversion, arithmetic, sign convention) appear here.
            </p>
          )}

          {calcRounds.length > 0 && (
            <div className="border-t border-white/[0.08] pt-4 space-y-2">
              <p className="text-xs font-medium text-[#9299AA]">Recent Rounds</p>
              {calcRounds.slice(0, 4).map((r) => (
                <div key={r.id} className="flex items-center justify-between text-xs py-1">
                  <span className="text-[#F4F5FA]">
                    {r.subject} · L{r.difficulty}
                  </span>
                  <span className="font-mono-num text-[#35C98A]">
                    {r.accuracyPct}% · {r.avgTimeSec}s/Q
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
