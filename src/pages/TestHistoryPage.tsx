import React, { useState } from 'react';
import { History, ArrowRight } from 'lucide-react';
import type { QuestionRecord, TestAttempt } from '../types/domain';
import { TestReviewPanel } from '../components/TestReviewPanel';

interface TestHistoryPageProps {
  testAttempts: TestAttempt[];
  questionMap: Map<string, QuestionRecord>;
  initialSelectedAttemptId?: string | null;
}

export const TestHistoryPage: React.FC<TestHistoryPageProps> = ({
  testAttempts,
  questionMap,
  initialSelectedAttemptId = null,
}) => {
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(
    initialSelectedAttemptId
  );

  const selectedAttempt = testAttempts.find((t) => t.id === selectedAttemptId) ?? null;

  if (selectedAttempt) {
    return (
      <TestReviewPanel
        attempt={selectedAttempt}
        questionMap={questionMap}
        onBack={() => setSelectedAttemptId(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">Test History</h2>
        <p className="mt-1 text-sm text-[#9299AA]">
          Full archive of submitted CBT mock tests. Open any attempt for question-wise review and verified solutions.
        </p>
      </div>

      {testAttempts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#131722] p-12 text-center">
          <History className="h-8 w-8 text-[#9299AA] mx-auto" />
          <p className="mt-3 text-sm font-medium text-[#F4F5FA]">No tests submitted yet</p>
          <p className="mt-1 text-xs text-[#9299AA]">
            Generate and submit a CBT test to inspect scores, time per question, and solutions here.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#191F2D] text-[#9299AA]">
                <tr>
                  <th className="px-4 py-3 font-medium">Test Title</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium text-right">Score</th>
                  <th className="px-4 py-3 font-medium text-right">Correct / Wrong</th>
                  <th className="px-4 py-3 font-medium text-right">Accuracy</th>
                  <th className="px-4 py-3 font-medium text-right">Time</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {testAttempts.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 font-medium text-[#F4F5FA]">{t.title}</td>
                    <td className="px-4 py-3.5 font-mono-num text-[#9299AA]">
                      {new Date(t.completedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[#8B7CFF]">
                      {t.unscoredPractice ? 'Practice' : `${t.totalScore}/${t.maxScore}`}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-num">
                      <span className="text-[#35C98A]">{t.correctCount}</span> /{' '}
                      <span className="text-[#F16C78]">{t.incorrectCount}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-num text-[#42B8F5]">
                      {t.accuracyPct}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-num text-[#9299AA]">
                      {Math.floor(t.timeTakenSec / 60)}m {t.timeTakenSec % 60}s
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedAttemptId(t.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-[#191F2D] px-3 py-1.5 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
                      >
                        Review
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
