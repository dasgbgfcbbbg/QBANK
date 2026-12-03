import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type {
  CalcRound,
  ChapterMeta,
  QuestionRecord,
  SubjectName,
  TestAttempt,
} from '../types/domain';

interface PerformancePageProps {
  chapters: ChapterMeta[];
  questions: QuestionRecord[];
  testAttempts: TestAttempt[];
  calcRounds: CalcRound[];
}

export const PerformancePage: React.FC<PerformancePageProps> = ({
  chapters,
  questions,
  testAttempts,
  calcRounds,
}) => {
  const scoreAndAccData = useMemo(() => {
    return [...testAttempts]
      .reverse()
      .map((t, i) => ({
        label: `Test ${i + 1}`,
        score: t.totalScore,
        accuracy: t.accuracyPct,
        avgSecPerQ: Math.round(t.timeTakenSec / Math.max(1, t.questionIds.length)),
      }));
  }, [testAttempts]);

  const subjectData = useMemo(() => {
    const subjects: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];
    return subjects.map((sub) => {
      const qs = questions.filter((q) => q.subject === sub);
      const att = qs.filter((q) => (q.attemptCount ?? 0) > 0);
      const corr = att.filter((q) => q.lastResult === 'correct').length;
      return {
        subject: sub,
        attempted: att.length,
        accuracy: att.length > 0 ? Math.round((corr / att.length) * 100) : 0,
      };
    });
  }, [questions]);

  const chapterData = useMemo(() => {
    return chapters
      .map((ch) => {
        const qs = questions.filter((q) => q.chapterId === ch.id);
        const att = qs.filter((q) => (q.attemptCount ?? 0) > 0);
        const corr = att.filter((q) => q.lastResult === 'correct').length;
        const wrong = qs.reduce((s, q) => s + (q.incorrectCount ?? 0), 0);
        return {
          name: ch.title.length > 22 ? `${ch.title.slice(0, 20)}...` : ch.title,
          accuracy: att.length > 0 ? Math.round((corr / att.length) * 100) : 0,
          attempted: att.length,
          mistakes: wrong,
        };
      })
      .filter((c) => c.attempted > 0 || c.mistakes > 0);
  }, [chapters, questions]);

  const calcMistakeData = useMemo(() => {
    const map: Record<string, number> = {
      formula: 0,
      unit_conversion: 0,
      arithmetic: 0,
      sign_error: 0,
    };
    for (const r of calcRounds) {
      for (const a of r.attempts) {
        if (!a.isCorrect && a.errorTag !== 'none') {
          map[a.errorTag] = (map[a.errorTag] ?? 0) + 1;
        }
      }
    }
    return [
      { category: 'Formula', count: map.formula },
      { category: 'Unit Conv.', count: map.unit_conversion },
      { category: 'Arithmetic', count: map.arithmetic },
      { category: 'Sign Error', count: map.sign_error },
    ];
  }, [calcRounds]);

  const timeManagementData = useMemo(() => {
    const calcPoints = [...calcRounds]
      .reverse()
      .map((r, i) => ({
        label: `Calc ${i + 1}`,
        avgSec: r.avgTimeSec,
        accuracy: r.accuracyPct,
      }));
    return calcPoints;
  }, [calcRounds]);

  const tooltipStyle = {
    backgroundColor: '#191F2D',
    border: '1px solid rgba(244,245,250,0.12)',
    borderRadius: '8px',
    color: '#F4F5FA',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">
          Performance Analytics
        </h2>
        <p className="mt-1 text-sm text-[#9299AA]">
          Live charts computed exclusively from your submitted CBT tests, question attempts, and calculation rounds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Score Progression */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA] mb-1">
            Score Progression
          </h3>
          <p className="text-xs text-[#9299AA] mb-4">Marks scored across submitted CBT tests</p>
          {scoreAndAccData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreAndAccData}>
                  <CartesianGrid stroke="rgba(244,245,250,0.06)" vertical={false} />
                  <XAxis dataKey="label" stroke="#9299AA" fontSize={12} />
                  <YAxis stroke="#9299AA" fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="score" stroke="#8B7CFF" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-[#9299AA] border border-dashed border-white/[0.08] rounded-lg">
              Submit at least one CBT test to view score progression.
            </div>
          )}
        </div>

        {/* 2. Accuracy Progression */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA] mb-1">
            Accuracy Progression
          </h3>
          <p className="text-xs text-[#9299AA] mb-4">Percentage accuracy per CBT test</p>
          {scoreAndAccData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreAndAccData}>
                  <CartesianGrid stroke="rgba(244,245,250,0.06)" vertical={false} />
                  <XAxis dataKey="label" stroke="#9299AA" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#9299AA" fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="accuracy" stroke="#35C98A" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-[#9299AA] border border-dashed border-white/[0.08] rounded-lg">
              Submit a CBT test to track accuracy over time.
            </div>
          )}
        </div>

        {/* 3. Subject Performance */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA] mb-1">
            Subject Performance
          </h3>
          <p className="text-xs text-[#9299AA] mb-4">Accuracy % across Physics, Chemistry, Botany, Zoology</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectData}>
                <CartesianGrid stroke="rgba(244,245,250,0.06)" vertical={false} />
                <XAxis dataKey="subject" stroke="#9299AA" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#9299AA" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="accuracy" fill="#42B8F5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Chapter Performance */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA] mb-1">
            Chapter Performance
          </h3>
          <p className="text-xs text-[#9299AA] mb-4">Accuracy % for chapters you have practiced</p>
          {chapterData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chapterData} layout="vertical">
                  <CartesianGrid stroke="rgba(244,245,250,0.06)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} stroke="#9299AA" fontSize={12} />
                  <YAxis type="category" dataKey="name" width={135} stroke="#9299AA" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="accuracy" fill="#8B7CFF" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-[#9299AA] border border-dashed border-white/[0.08] rounded-lg">
              Practice questions in any chapter to see chapter-wise accuracy bars.
            </div>
          )}
        </div>

        {/* 5. Time Management */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA] mb-1">
            Time Management (Calculation Rounds)
          </h3>
          <p className="text-xs text-[#9299AA] mb-4">Average seconds spent per numerical</p>
          {timeManagementData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeManagementData}>
                  <CartesianGrid stroke="rgba(244,245,250,0.06)" vertical={false} />
                  <XAxis dataKey="label" stroke="#9299AA" fontSize={12} />
                  <YAxis stroke="#9299AA" fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="avgSec" stroke="#F5B94C" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-[#9299AA] border border-dashed border-white/[0.08] rounded-lg">
              Complete a Calculation Practice round to track time per numerical.
            </div>
          )}
        </div>

        {/* 6. Repeated Mistakes */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA] mb-1">
            Repeated Calculation Mistakes
          </h3>
          <p className="text-xs text-[#9299AA] mb-4">Error categories logged across Calculation Lab rounds</p>
          {calcRounds.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={calcMistakeData}>
                  <CartesianGrid stroke="rgba(244,245,250,0.06)" vertical={false} />
                  <XAxis dataKey="category" stroke="#9299AA" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#9299AA" fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#F16C78" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-[#9299AA] border border-dashed border-white/[0.08] rounded-lg">
              Mistake breakdown appears after completing Calculation Practice rounds.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
