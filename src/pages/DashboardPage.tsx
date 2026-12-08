import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Atom,
  FlaskConical,
  Sprout,
  Bug,
  ArrowRight,
  Calculator,
  MonitorCheck,
  AlertCircle,
  FileText,
  Play,
} from 'lucide-react';
import type {
  CalcRound,
  ChapterMeta,
  ChapterRevisionEntry,
  MockTestMeta,
  NavPage,
  PracticeActivityLog,
  QuestionRecord,
  SubjectName,
  TestAttempt,
  UserPreferences,
} from '../types/domain';

interface DashboardPageProps {
  chapters: ChapterMeta[];
  mockTests: MockTestMeta[];
  questions: QuestionRecord[];
  testAttempts: TestAttempt[];
  calcRounds: CalcRound[];
  chapterRevisions: Record<string, ChapterRevisionEntry>;
  activityLogs: PracticeActivityLog[];
  preferences: UserPreferences;
  onNavigate: (page: NavPage) => void;
  onContinuePractice: () => void;
  onQuickStartChapter: (chapterId: string, source: 'class_question' | 'dpp' | 'all') => void;
  onLaunchMockTest: (mockTestId: string, subject?: SubjectName) => void;
  onPracticeMock: (mockTestId: string, subject?: SubjectName) => void;
}

const TARGET_EXAM_TS = new Date('2027-05-02T14:00:00+05:30').getTime();

export const DashboardPage: React.FC<DashboardPageProps> = ({
  chapters,
  mockTests,
  questions,
  testAttempts,
  calcRounds,
  chapterRevisions,
  activityLogs,
  preferences,
  onNavigate,
  onContinuePractice,
  onQuickStartChapter,
  onLaunchMockTest,
  onPracticeMock,
}) => {
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = useMemo(() => {
    const diff = Math.max(0, TARGET_EXAM_TS - nowTs);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    return { days, hours, minutes, seconds };
  }, [nowTs]);

  const stats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayTs = startOfToday.getTime();

    let solvedTotal = 0;
    let correctTotal = 0;
    let solvedToday = 0;

    for (const q of questions) {
      if ((q.attemptCount ?? 0) > 0) {
        solvedTotal++;
        if (q.lastResult === 'correct') correctTotal++;
        if ((q.lastAttemptedAt ?? 0) >= todayTs) solvedToday++;
      }
    }

    // Include test & calc activity today
    let testCorrect = 0;
    let testAttempted = 0;
    for (const t of testAttempts) {
      testCorrect += t.correctCount;
      testAttempted += t.correctCount + t.incorrectCount;
      if (t.completedAt >= todayTs) {
        solvedToday += t.correctCount + t.incorrectCount;
      }
    }
    for (const r of calcRounds) {
      testCorrect += r.correctCount;
      testAttempted += r.totalProblems;
      if (r.completedAt >= todayTs) {
        solvedToday += r.totalProblems;
      }
    }

    const totalAttemptedOps = solvedTotal + testAttempted;
    const totalCorrectOps = correctTotal + testCorrect;
    const accuracyPct =
      totalAttemptedOps > 0 ? Math.round((totalCorrectOps / totalAttemptedOps) * 100) : null;

    const dailyPct = Math.min(
      100,
      Math.round((solvedToday / Math.max(1, preferences.dailyQuestionGoal)) * 100)
    );

    return {
      solvedTotal,
      solvedToday,
      dailyPct,
      accuracyPct,
      totalTests: testAttempts.length,
      verifiedCount: questions.filter((q) => q.verificationStatus === 'VERIFIED').length,
      unverifiedCount: questions.filter((q) => q.verificationStatus === 'UNVERIFIED').length,
    };
  }, [questions, testAttempts, calcRounds, preferences.dailyQuestionGoal]);

  const subjectPerf = useMemo(() => {
    const subjects: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];
    return subjects.map((sub) => {
      const subQuestions = questions.filter((q) => q.subject === sub);
      const subChapters = chapters.filter((c) => c.subject === sub);
      const attempted = subQuestions.filter((q) => (q.attemptCount ?? 0) > 0).length;
      const correct = subQuestions.filter((q) => q.lastResult === 'correct').length;
      const acc = attempted > 0 ? Math.round((correct / attempted) * 100) : null;
      return {
        subject: sub,
        totalQuestions: subQuestions.length,
        chapterCount: subChapters.length,
        attempted,
        accuracyPct: acc,
      };
    });
  }, [chapters, questions]);

  const chapterProgress = useMemo(() => {
    return chapters.map((ch) => {
      const chQs = questions.filter((q) => q.chapterId === ch.id);
      const attempted = chQs.filter((q) => (q.attemptCount ?? 0) > 0).length;
      const correct = chQs.filter((q) => q.lastResult === 'correct').length;
      const incorrect = chQs.filter((q) => q.lastResult === 'incorrect').length;
      const accuracyPct = attempted > 0 ? Math.round((correct / attempted) * 100) : null;
      const rev = chapterRevisions[ch.id];
      return {
        chapter: ch,
        total: chQs.length,
        attempted,
        incorrect,
        accuracyPct,
        confidence: rev?.confidence ?? null,
      };
    });
  }, [chapters, questions, chapterRevisions]);

  const weakChapters = useMemo(() => {
    return chapterProgress
      .filter(
        (item) =>
          item.confidence === 'weak' ||
          (item.accuracyPct !== null && item.accuracyPct < 60 && item.attempted >= 3) ||
          item.incorrect >= 3
      )
      .slice(0, 5);
  }, [chapterProgress]);

  const chartData = useMemo(() => {
    return testAttempts
      .slice(0, 10)
      .reverse()
      .map((t, i) => ({
        name: `T${i + 1}`,
        title: t.title,
        score: t.totalScore,
        accuracy: t.accuracyPct,
      }));
  }, [testAttempts]);

  const subjectIcons: Record<SubjectName, React.ComponentType<{ className?: string }>> = {
    Physics: Atom,
    Chemistry: FlaskConical,
    Botany: Sprout,
    Zoology: Bug,
  };

  const subjectRoutes: Record<SubjectName, NavPage> = {
    Physics: 'physics',
    Chemistry: 'chemistry',
    Botany: 'botany',
    Zoology: 'zoology',
  };

  return (
    <div className="space-y-8">
      {/* Hero Countdown & Daily Progress */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-white/[0.08] bg-[#131722] p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#42B8F5]">Target Exam · 2 May 2027</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F5FA] tracking-tight">
                NEET UG 2027 Preparation Hub
              </h2>
              <p className="mt-1.5 text-sm text-[#9299AA] max-w-xl">
                {questions.length.toLocaleString()} original PDF questions integrated across {chapters.length} Physical Chemistry chapters
                {mockTests.length > 0
                  ? ` & ${mockTests.length} full-length mock test (${mockTests.reduce((s, m) => s + m.questionCount, 0)} Qs)`
                  : ''}
                {' · '}
                {stats.verifiedCount.toLocaleString()} verified keys · {stats.unverifiedCount.toLocaleString()} unverified.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#191F2D] px-4 py-3">
              <div className="text-center">
                <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#F4F5FA]">
                  {countdown.days}
                </div>
                <div className="text-[11px] text-[#9299AA]">Days</div>
              </div>
              <span className="text-[#9299AA]/40 font-mono-num">:</span>
              <div className="text-center">
                <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#F4F5FA]">
                  {String(countdown.hours).padStart(2, '0')}
                </div>
                <div className="text-[11px] text-[#9299AA]">Hrs</div>
              </div>
              <span className="text-[#9299AA]/40 font-mono-num">:</span>
              <div className="text-center">
                <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#F4F5FA]">
                  {String(countdown.minutes).padStart(2, '0')}
                </div>
                <div className="text-[11px] text-[#9299AA]">Min</div>
              </div>
              <span className="text-[#9299AA]/40 font-mono-num">:</span>
              <div className="text-center">
                <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#8B7CFF]">
                  {String(countdown.seconds).padStart(2, '0')}
                </div>
                <div className="text-[11px] text-[#9299AA]">Sec</div>
              </div>
            </div>
          </div>

          {/* Daily Study Progress Bar */}
          <div className="space-y-2 pt-2 border-t border-white/[0.06]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9299AA]">
                Daily Study Progress · <span className="text-[#F4F5FA] font-medium font-mono-num">{stats.solvedToday}</span> / {preferences.dailyQuestionGoal} questions today
              </span>
              <span className="font-mono-num font-semibold text-[#42B8F5]">{stats.dailyPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#191F2D] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#8B7CFF] transition-all duration-300"
                style={{ width: `${stats.dailyPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#131722] p-6 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#F4F5FA]">Quick Actions</h3>
            <p className="mt-1 text-xs text-[#9299AA]">
              Jump directly into timed testing, numerical drills, or chapter practice.
            </p>
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onContinuePractice}
              className="flex w-full items-center justify-between rounded-lg bg-[#8B7CFF] px-4 py-2.5 text-sm font-semibold text-[#0B0D12] hover:bg-[#9D90FF] transition-colors cursor-pointer"
            >
              <span>Continue Practice</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cbt-tests')}
              className="flex w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#191F2D] px-4 py-2.5 text-sm font-medium text-[#F4F5FA] hover:bg-[#21293B] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <MonitorCheck className="h-4 w-4 text-[#42B8F5]" />
                Generate CBT Mock Test
              </span>
              <ArrowRight className="h-4 w-4 text-[#9299AA]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calculation-practice')}
              className="flex w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#191F2D] px-4 py-2.5 text-sm font-medium text-[#F4F5FA] hover:bg-[#21293B] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-[#35C98A]" />
                Calculation Speed Lab
              </span>
              <ArrowRight className="h-4 w-4 text-[#9299AA]" />
            </button>
          </div>
        </div>
      </section>

      {/* Core Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <p className="text-xs text-[#9299AA]">Questions Solved</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#F4F5FA]">
            {stats.solvedTotal.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#9299AA]">
            of {questions.length.toLocaleString()} integrated
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <p className="text-xs text-[#9299AA]">Overall Accuracy</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#35C98A]">
            {stats.accuracyPct !== null ? `${stats.accuracyPct}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#9299AA]">
            {stats.accuracyPct !== null ? 'Verified answers only' : 'Attempt questions to compute'}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <p className="text-xs text-[#9299AA]">Tests Attempted</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#42B8F5]">
            {stats.totalTests}
          </p>
          <p className="mt-1 text-xs text-[#9299AA]">
            {calcRounds.length} calculation rounds
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-5">
          <p className="text-xs text-[#9299AA]">Verified Answer Keys</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#F4F5FA]">
            {stats.verifiedCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#9299AA]">
            {stats.unverifiedCount.toLocaleString()} unverified
          </p>
        </div>
      </section>

      {/* Quick Access to 4 Subjects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#F4F5FA]">
            Subject-Wise Performance & Access
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('question-bank')}
            className="text-xs font-medium text-[#42B8F5] hover:underline cursor-pointer"
          >
            Open Question Bank
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {subjectPerf.map((s) => {
            const Icon = subjectIcons[s.subject];
            const hasContent = s.totalQuestions > 0;
            return (
              <button
                key={s.subject}
                type="button"
                onClick={() => onNavigate(subjectRoutes[s.subject])}
                className="group text-left rounded-xl border border-white/[0.08] bg-[#131722] p-5 hover:border-[#8B7CFF]/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-[#8B7CFF]" />
                  <span className="font-mono-num text-xs text-[#9299AA]">
                    {s.accuracyPct !== null ? `${s.accuracyPct}% acc` : 'No attempts'}
                  </span>
                </div>
                <h4 className="mt-3 font-display text-base font-semibold text-[#F4F5FA] group-hover:text-[#8B7CFF] transition-colors">
                  {s.subject}
                </h4>
                <p className="mt-1 text-xs text-[#9299AA]">
                  {hasContent
                    ? `${s.chapterCount > 0 ? `${s.chapterCount} chapters · ` : 'Mock section · '}${s.totalQuestions.toLocaleString()} questions · ${s.attempted} solved`
                    : s.subject === 'Physics'
                    ? '0 imported PDFs · Numerical lab active'
                    : '0 imported PDFs · Ready for future chapters'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Integrated Full-Length Mock Tests */}
      {mockTests.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#F4F5FA]">
              Integrated Mock Tests
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('cbt-tests')}
              className="text-xs font-medium text-[#42B8F5] hover:underline cursor-pointer"
            >
              Open CBT Engine
            </button>
          </div>

          <div className="space-y-3">
            {mockTests.map((mt) => {
              const liveVerified = questions.filter(
                (q) =>
                  q.sourceKind === 'mock_test' &&
                  q.mockTestId === mt.id &&
                  q.verificationStatus === 'VERIFIED'
              ).length;
              return (
                <div
                  key={mt.id}
                  className="rounded-xl border border-[#8B7CFF]/30 bg-[#131722] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="h-4 w-4 text-[#8B7CFF]" />
                      <h4 className="font-display text-base font-semibold text-[#F4F5FA]">
                        {mt.title}
                      </h4>
                      <span className="rounded-md border border-white/[0.1] bg-[#191F2D] px-2 py-0.5 font-mono-num text-[11px] text-[#42B8F5]">
                        {mt.code}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          liveVerified > 0 ? 'text-[#35C98A]' : 'text-[#F5B94C]'
                        }`}
                      >
                        {liveVerified > 0
                          ? `${liveVerified}/${mt.questionCount} verified keys`
                          : '0 verified (Unscored Practice)'}
                      </span>
                    </div>
                    <p className="text-xs text-[#9299AA]">
                      {mt.questionCount} Qs · {mt.durationMinutes} Min · {mt.maxMarks} MM ·{' '}
                      {mt.sections.map((s) => `${s.subject} (${s.questionCount})`).join(' · ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLaunchMockTest(mt.id)}
                      className="flex items-center gap-1.5 rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#9D90FF] cursor-pointer"
                    >
                      <MonitorCheck className="h-3.5 w-3.5" />
                      Start {mt.questionCount}Q Mock CBT
                    </button>
                    <button
                      type="button"
                      onClick={() => onPracticeMock(mt.id)}
                      className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-4 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 text-[#42B8F5]" />
                      Practice Questions
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Performance Progression + Recent Test Results */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#131722] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
                Recent Test Score Progression
              </h3>
              <p className="text-xs text-[#9299AA] mt-0.5">
                Real scores from submitted CBT mock tests
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('performance')}
              className="text-xs font-medium text-[#42B8F5] hover:underline cursor-pointer"
            >
              Full Analytics
            </button>
          </div>

          {chartData.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="dashScoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B7CFF" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8B7CFF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(244,245,250,0.06)" vertical={false} />
                  <XAxis dataKey="name" stroke="#9299AA" fontSize={12} tickLine={false} />
                  <YAxis stroke="#9299AA" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#191F2D',
                      border: '1px solid rgba(244,245,250,0.12)',
                      borderRadius: '8px',
                      color: '#F4F5FA',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#8B7CFF"
                    strokeWidth={2}
                    fill="url(#dashScoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-60 flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.08] text-center px-6">
              <p className="text-sm font-medium text-[#F4F5FA]">No CBT tests attempted yet</p>
              <p className="mt-1 text-xs text-[#9299AA] max-w-sm">
                Complete a chapter test or DPP mock inside CBT Tests to populate your real score trajectory.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('cbt-tests')}
                className="mt-4 rounded-lg bg-[#191F2D] px-4 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
              >
                Create First Test
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#131722] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
              Recent Test Results
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('test-history')}
              className="text-xs font-medium text-[#42B8F5] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {testAttempts.length > 0 ? (
            <div className="divide-y divide-white/[0.06]">
              {testAttempts.slice(0, 5).map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F4F5FA] truncate">{t.title}</p>
                    <p className="text-xs text-[#9299AA]">
                      {new Date(t.completedAt).toLocaleDateString()} · {t.accuracyPct}% acc ·{' '}
                      {t.correctCount}C / {t.incorrectCount}W
                    </p>
                  </div>
                  <div className="font-mono-num text-sm font-semibold text-[#8B7CFF] shrink-0">
                    {t.unscoredPractice ? 'Practice' : `${t.totalScore}/${t.maxScore}`}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-[#9299AA] text-center py-8">
              Submitted test scores and accuracy breakdowns will appear here.
            </div>
          )}
        </div>
      </section>

      {/* Chapter-wise Progress, Weak Chapters & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#131722] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
              Chapter-Wise Progress
            </h3>
            <span className="text-xs text-[#9299AA]">Physical Chemistry ({chapters.length} chapters)</span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {chapterProgress.map((item) => {
              const pct = item.total > 0 ? Math.round((item.attempted / item.total) * 100) : 0;
              return (
                <div
                  key={item.chapter.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[#F4F5FA] truncate">
                        {item.chapter.order}. {item.chapter.title}
                      </span>
                      <span className="font-mono-num text-xs text-[#9299AA] ml-3 shrink-0">
                        {item.attempted}/{item.total} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#191F2D] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#42B8F5]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onQuickStartChapter(item.chapter.id, 'dpp')}
                      className="rounded-md border border-white/[0.08] bg-[#191F2D] px-2.5 py-1 text-xs text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
                    >
                      DPP ({item.chapter.dppQuestionCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickStartChapter(item.chapter.id, 'class_question')}
                      className="rounded-md border border-white/[0.08] bg-[#191F2D] px-2.5 py-1 text-xs text-[#9299AA] hover:text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
                    >
                      Class ({item.chapter.classQuestionCount})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Weak Chapters */}
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6">
            <h3 className="font-display text-base font-semibold text-[#F4F5FA] mb-3">
              Weak Chapters Indicator
            </h3>
            {weakChapters.length > 0 ? (
              <div className="space-y-2.5">
                {weakChapters.map((w) => (
                  <div
                    key={w.chapter.id}
                    className="flex items-center justify-between rounded-lg border border-[#F16C78]/25 bg-[#F16C78]/10 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F5FA] truncate">
                        {w.chapter.title}
                      </p>
                      <p className="text-xs text-[#F16C78]">
                        {w.accuracyPct !== null ? `${w.accuracyPct}% accuracy` : 'Flagged weak'} ·{' '}
                        {w.incorrect} incorrect
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickStartChapter(w.chapter.id, 'dpp')}
                      className="rounded-md bg-[#191F2D] px-2.5 py-1 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
                    >
                      Revise
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-start gap-2.5 text-xs text-[#9299AA] py-2">
                <AlertCircle className="h-4 w-4 text-[#42B8F5] shrink-0 mt-0.5" />
                <span>
                  No weak chapters flagged yet. Chapters with accuracy below 60% or manually marked weak in Revision will surface here automatically.
                </span>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6">
            <h3 className="font-display text-base font-semibold text-[#F4F5FA] mb-3">
              Recent Activity
            </h3>
            {activityLogs.length > 0 ? (
              <div className="divide-y divide-white/[0.06]">
                {activityLogs.slice(0, 6).map((act) => (
                  <div key={act.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#F4F5FA] truncate">{act.title}</p>
                      <span className="font-mono-num text-[11px] text-[#9299AA] shrink-0">
                        {new Date(act.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-[#9299AA] mt-0.5 truncate">{act.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#9299AA] py-2">
                Your practice sessions, CBT submissions, and calculation rounds will log here.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
