import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  BookOpen,
  FileSpreadsheet,
  Play,
  MonitorCheck,
  AlertOctagon,
  Bookmark,
  Calculator,
  FolderOpen,
} from 'lucide-react';
import type {
  ChapterMeta,
  ChemistryBranch,
  MockTestMeta,
  NavPage,
  QuestionRecord,
  SubjectName,
} from '../types/domain';

interface SubjectHubPageProps {
  subject: SubjectName;
  chapters: ChapterMeta[];
  mockTests: MockTestMeta[];
  questions: QuestionRecord[];
  onStartPractice: (filter: {
    chapterId: string;
    sourceKind?: 'class_question' | 'dpp' | 'mock_test' | 'all';
    dppId?: string | null;
    onlyIncorrect?: boolean;
    onlyBookmarked?: boolean;
  }) => void;
  onStartChapterTest: (chapterId: string, sourceKind: 'dpp' | 'class_question') => void;
  onStartMockPractice: (
    mockTestId: string,
    subject: SubjectName,
    extra?: { onlyIncorrect?: boolean; onlyBookmarked?: boolean }
  ) => void;
  onStartMockSectionTest: (mockTestId: string, subject: SubjectName) => void;
  onNavigate: (page: NavPage) => void;
}

export const SubjectHubPage: React.FC<SubjectHubPageProps> = ({
  subject,
  chapters,
  mockTests,
  questions,
  onStartPractice,
  onStartChapterTest,
  onStartMockPractice,
  onStartMockSectionTest,
  onNavigate,
}) => {
  const [activeChemBranch, setActiveChemBranch] = useState<ChemistryBranch>('Physical Chemistry');
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(
    chapters.find((c) => c.subject === subject)?.id ?? null
  );

  const visibleChapters = chapters.filter((c) => {
    if (c.subject !== subject) return false;
    if (subject === 'Chemistry') {
      return c.branch === activeChemBranch;
    }
    return true;
  });

  const subjectMockSections = mockTests
    .map((mt) => {
      const sec = mt.sections.find((s) => s.subject === subject);
      if (!sec) return null;
      const secQuestions = questions.filter(
        (q) => q.sourceKind === 'mock_test' && q.mockTestId === mt.id && q.subject === subject
      );
      return {
        mockTest: mt,
        section: sec,
        verifiedCount: secQuestions.filter((q) => q.verificationStatus === 'VERIFIED').length,
        incorrectCount: secQuestions.filter((q) => q.lastResult === 'incorrect').length,
        bookmarkedCount: secQuestions.filter((q) => q.bookmarked).length,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const branches: ChemistryBranch[] = [
    'Physical Chemistry',
    'Organic Chemistry',
    'Inorganic Chemistry',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">{subject}</h2>
          <p className="mt-1 text-sm text-[#9299AA]">
            {subject === 'Chemistry'
              ? 'Organized by branch with strictly separated Class Questions and Chapter-wise DPPs.'
              : `Integrated chapters and practice sets available for ${subject}.`}
          </p>
        </div>

        {(subject === 'Physics' || subject === 'Chemistry') && (
          <button
            type="button"
            onClick={() => onNavigate('calculation-practice')}
            className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#191F2D] px-4 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] transition-colors cursor-pointer"
          >
            <Calculator className="h-4 w-4 text-[#42B8F5]" />
            Open {subject === 'Chemistry' ? 'Physical Chemistry' : 'Physics'} Calculation Lab
          </button>
        )}
      </div>

      {/* Chemistry Branch Tabs */}
      {subject === 'Chemistry' && (
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#131722] border border-white/[0.08] p-1">
          {branches.map((branch) => {
            const count = chapters.filter(
              (c) => c.subject === 'Chemistry' && c.branch === branch
            ).length;
            const active = activeChemBranch === branch;
            return (
              <button
                key={branch}
                type="button"
                onClick={() => setActiveChemBranch(branch)}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#8B7CFF] text-[#0B0D12] font-semibold'
                    : 'text-[#9299AA] hover:text-[#F4F5FA]'
                }`}
              >
                {branch} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Integrated Mock Test Sections for this Subject */}
      {subjectMockSections.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#F4F5FA]">
              Integrated Mock Test Sections ({subject})
            </h3>
            <span className="text-xs text-[#9299AA]">
              Kept separate from chapter-wise Class Questions & DPPs
            </span>
          </div>
          {subjectMockSections.map(
            ({ mockTest: mt, section: sec, verifiedCount, incorrectCount, bookmarkedCount }) => (
              <div
                key={`${mt.id}_${sec.subject}`}
                className="rounded-xl border border-[#8B7CFF]/30 bg-[#131722] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#9299AA]">
                      <span className="text-[#8B7CFF] font-semibold">{mt.title}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        Q{sec.questionStart}–Q{sec.questionEnd} ({sec.questionCount} Qs)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{mt.examDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className={verifiedCount > 0 ? 'text-[#35C98A]' : 'text-[#F5B94C]'}>
                        {verifiedCount > 0
                          ? `${verifiedCount} verified keys`
                          : '0 verified (Unscored Practice)'}
                      </span>
                    </div>
                    <h4 className="mt-1 font-display text-base font-semibold text-[#F4F5FA]">
                      {sec.topics}
                    </h4>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartMockPractice(mt.id, subject)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#8B7CFF] px-3.5 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#9D90FF] cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Practice Section ({sec.questionCount})
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartMockSectionTest(mt.id, subject)}
                    className="flex items-center gap-1.5 rounded-lg border border-[#42B8F5]/30 bg-[#42B8F5]/10 px-3.5 py-2 text-xs font-medium text-[#42B8F5] hover:bg-[#42B8F5]/20 cursor-pointer"
                  >
                    <MonitorCheck className="h-3.5 w-3.5" />
                    {sec.questionCount}Q Section CBT
                  </button>

                  <button
                    type="button"
                    disabled={incorrectCount === 0}
                    onClick={() => onStartMockPractice(mt.id, subject, { onlyIncorrect: true })}
                    className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F16C78] hover:bg-[#232B3E] disabled:opacity-40 cursor-pointer"
                  >
                    <AlertOctagon className="h-3.5 w-3.5" />
                    Incorrect ({incorrectCount})
                  </button>

                  <button
                    type="button"
                    disabled={bookmarkedCount === 0}
                    onClick={() => onStartMockPractice(mt.id, subject, { onlyBookmarked: true })}
                    className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F5B94C] hover:bg-[#232B3E] disabled:opacity-40 cursor-pointer"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    Bookmarked ({bookmarkedCount})
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Chapter List or Honest Empty State */}
      {visibleChapters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#131722] p-8 text-center max-w-2xl mx-auto">
          <FolderOpen className="h-7 w-7 text-[#9299AA] mx-auto" />
          <h3 className="mt-3 font-display text-base font-semibold text-[#F4F5FA]">
            No chapter-wise Class Questions or DPPs integrated for{' '}
            {subject === 'Chemistry' ? activeChemBranch : subject} yet
          </h3>
          <p className="mt-1.5 text-sm text-[#9299AA]">
            Only chapters extracted from real supplied PDFs appear here—no placeholder or sample questions are generated.
            {subject === 'Physics' &&
              ' You can still practice the integrated mock section above or run timed numerical drills in the Physics Calculation Practice Lab.'}
          </p>
          {subject === 'Physics' && (
            <button
              type="button"
              onClick={() => onNavigate('calculation-practice')}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#9D90FF] cursor-pointer"
            >
              <Calculator className="h-4 w-4" />
              Start Physics Calculation Practice
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleChapters.map((ch) => {
            const chQuestions = questions.filter((q) => q.chapterId === ch.id);
            const verifiedCount = chQuestions.filter(
              (q) => q.verificationStatus === 'VERIFIED'
            ).length;
            const incorrectCount = chQuestions.filter((q) => q.lastResult === 'incorrect').length;
            const bookmarkedCount = chQuestions.filter((q) => q.bookmarked).length;
            const isExpanded = expandedChapterId === ch.id;

            return (
              <div
                key={ch.id}
                className="rounded-xl border border-white/[0.08] bg-[#131722] overflow-hidden"
              >
                <div className="p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#9299AA]">
                        <span>Chapter {String(ch.order).padStart(2, '0')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ch.branch ?? ch.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num text-[#35C98A]">
                          {verifiedCount} verified keys
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#F4F5FA]">
                        {ch.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#9299AA]">
                        Class Questions: <span className="font-mono-num text-[#F4F5FA]">{ch.classQuestionCount}</span>
                        {' · '}
                        Chapter-wise DPPs: <span className="font-mono-num text-[#F4F5FA]">{ch.dppCount} sheets ({ch.dppQuestionCount} Qs)</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedChapterId(isExpanded ? null : ch.id)}
                      className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-1.5 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronDown className="h-4 w-4" />
                          Hide Individual DPPs ({ch.dppCount})
                        </>
                      ) : (
                        <>
                          <ChevronRight className="h-4 w-4" />
                          View Individual DPPs ({ch.dppCount})
                        </>
                      )}
                    </button>
                  </div>

                  {/* Required 6 Chapter Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={ch.classQuestionCount === 0}
                      onClick={() =>
                        onStartPractice({ chapterId: ch.id, sourceKind: 'class_question' })
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F4F5FA] hover:border-[#8B7CFF]/50 disabled:opacity-40 cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#8B7CFF]" />
                      Class Questions ({ch.classQuestionCount})
                    </button>

                    <button
                      type="button"
                      disabled={ch.dppQuestionCount === 0}
                      onClick={() => onStartPractice({ chapterId: ch.id, sourceKind: 'dpp' })}
                      className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F4F5FA] hover:border-[#42B8F5]/50 disabled:opacity-40 cursor-pointer"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-[#42B8F5]" />
                      DPP ({ch.dppQuestionCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartPractice({ chapterId: ch.id, sourceKind: 'all' })}
                      className="flex items-center gap-1.5 rounded-lg bg-[#8B7CFF] px-3 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#9D90FF] cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Chapter Practice
                    </button>

                    <button
                      type="button"
                      disabled={verifiedCount === 0}
                      onClick={() => onStartChapterTest(ch.id, 'dpp')}
                      className="flex items-center gap-1.5 rounded-lg border border-[#42B8F5]/30 bg-[#42B8F5]/10 px-3 py-2 text-xs font-medium text-[#42B8F5] hover:bg-[#42B8F5]/20 disabled:opacity-40 cursor-pointer"
                    >
                      <MonitorCheck className="h-3.5 w-3.5" />
                      Chapter Test
                    </button>

                    <button
                      type="button"
                      disabled={incorrectCount === 0}
                      onClick={() =>
                        onStartPractice({ chapterId: ch.id, onlyIncorrect: true })
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F16C78] hover:bg-[#232B3E] disabled:opacity-40 cursor-pointer"
                    >
                      <AlertOctagon className="h-3.5 w-3.5" />
                      Incorrect Questions ({incorrectCount})
                    </button>

                    <button
                      type="button"
                      disabled={bookmarkedCount === 0}
                      onClick={() =>
                        onStartPractice({ chapterId: ch.id, onlyBookmarked: true })
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F5B94C] hover:bg-[#232B3E] disabled:opacity-40 cursor-pointer"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      Bookmarked Questions ({bookmarkedCount})
                    </button>
                  </div>
                </div>

                {/* Expanded Individual Chapter-wise DPPs (strictly separated) */}
                {isExpanded && ch.dpps.length > 0 && (
                  <div className="border-t border-white/[0.08] bg-[#0B0D12]/50 px-5 py-4">
                    <p className="text-xs font-medium text-[#9299AA] mb-3">
                      Chapter-wise DPP Sheets (Original Order Preserved)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {ch.dpps.map((dpp) => (
                        <button
                          key={dpp.id}
                          type="button"
                          onClick={() =>
                            onStartPractice({
                              chapterId: ch.id,
                              sourceKind: 'dpp',
                              dppId: dpp.id,
                            })
                          }
                          className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#131722] px-3.5 py-2.5 text-left hover:border-[#42B8F5]/50 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#F4F5FA] truncate">
                              {dpp.title}
                            </p>
                            <p className="text-[11px] text-[#9299AA] font-mono-num mt-0.5">
                              {dpp.questionCount} Qs · {dpp.verifiedCount} verified
                            </p>
                          </div>
                          <Play className="h-3.5 w-3.5 text-[#42B8F5] shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
