import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  AlertOctagon,
  Flag,
  CheckSquare,
  History,
  Search,
  Play,
  Plus,
} from 'lucide-react';
import type {
  ChapterMeta,
  ChapterRevisionEntry,
  QuestionRecord,
  SubjectName,
} from '../types/domain';
import { QuestionImageViewer } from '../components/QuestionImageViewer';

interface RevisionPageProps {
  chapters: ChapterMeta[];
  questions: QuestionRecord[];
  chapterRevisions: Record<string, ChapterRevisionEntry>;
  onSaveChapterRevision: (entry: ChapterRevisionEntry) => Promise<void>;
  onToggleBookmark: (q: QuestionRecord) => Promise<void>;
  onToggleDifficult: (q: QuestionRecord) => Promise<void>;
  onOpenInPractice: (
    questionId: string,
    filter: {
      chapterId: string;
      sourceKind: QuestionRecord['sourceKind'] | 'all';
      mockTestId?: string | null;
      subjectFilter?: SubjectName | null;
    }
  ) => void;
}

type RevisionTab = 'bookmarks' | 'incorrect' | 'difficult' | 'tracker' | 'history';

export const RevisionPage: React.FC<RevisionPageProps> = ({
  chapters,
  questions,
  chapterRevisions,
  onSaveChapterRevision,
  onToggleBookmark,
  onToggleDifficult,
  onOpenInPractice,
}) => {
  const [tab, setTab] = useState<RevisionTab>('bookmarks');
  const [search, setSearch] = useState('');

  const bookmarkedList = useMemo(
    () => questions.filter((q) => q.bookmarked),
    [questions]
  );
  const incorrectList = useMemo(
    () => questions.filter((q) => q.lastResult === 'incorrect' || (q.incorrectCount ?? 0) > 0),
    [questions]
  );
  const difficultList = useMemo(
    () => questions.filter((q) => q.flaggedDifficult),
    [questions]
  );
  const attemptedHistory = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return questions
      .filter((q) => (q.attemptCount ?? 0) > 0)
      .filter((q) => {
        if (!qLower) return true;
        return `${q.chapterTitle} ${q.dppTitle ?? ''} ${q.mockTestTitle ?? ''} ${q.originalQuestionNumber} ${q.ocrSearchText}`
          .toLowerCase()
          .includes(qLower);
      })
      .sort((a, b) => (b.lastAttemptedAt ?? 0) - (a.lastAttemptedAt ?? 0));
  }, [questions, search]);

  const handleLogRevision = async (ch: ChapterMeta) => {
    const existing = chapterRevisions[ch.id] ?? {
      chapterId: ch.id,
      revisionCount: 0,
      lastRevisedAt: null,
      confidence: 'moderate' as const,
      notes: '',
    };
    await onSaveChapterRevision({
      ...existing,
      revisionCount: existing.revisionCount + 1,
      lastRevisedAt: Date.now(),
    });
  };

  const handleConfidenceChange = async (
    ch: ChapterMeta,
    confidence: ChapterRevisionEntry['confidence']
  ) => {
    const existing = chapterRevisions[ch.id] ?? {
      chapterId: ch.id,
      revisionCount: 0,
      lastRevisedAt: null,
      confidence: 'moderate' as const,
      notes: '',
    };
    await onSaveChapterRevision({ ...existing, confidence });
  };

  const activeQuestionList =
    tab === 'bookmarks'
      ? bookmarkedList
      : tab === 'incorrect'
      ? incorrectList
      : tab === 'difficult'
      ? difficultList
      : attemptedHistory;

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">Revision System</h2>
        <p className="mt-1 text-sm text-[#9299AA]">
          Bookmarked items, incorrect question notebook, difficult problems, chapter revision tracker, and searchable attempt history.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#131722] p-1.5">
        {(
          [
            ['bookmarks', `Bookmarks (${bookmarkedList.length})`, Bookmark],
            ['incorrect', `Incorrect Notebook (${incorrectList.length})`, AlertOctagon],
            ['difficult', `Difficult (${difficultList.length})`, Flag],
            ['tracker', `Chapter Tracker (${chapters.length})`, CheckSquare],
            ['history', `Attempted History (${attemptedHistory.length})`, History],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              tab === id
                ? 'bg-[#8B7CFF] text-[#0B0D12] font-semibold'
                : 'text-[#9299AA] hover:text-[#F4F5FA]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Chapter Revision Tracker Tab */}
      {tab === 'tracker' ? (
        <div className="space-y-3">
          {chapters.map((ch) => {
            const rev = chapterRevisions[ch.id];
            return (
              <div
                key={ch.id}
                className="rounded-xl border border-white/[0.08] bg-[#131722] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
                    {ch.order}. {ch.title}
                  </h3>
                  <p className="text-xs text-[#9299AA] mt-1">
                    Revisions completed:{' '}
                    <span className="font-mono-num text-[#F4F5FA]">
                      {rev?.revisionCount ?? 0}
                    </span>{' '}
                    · Last revised:{' '}
                    <span className="font-mono-num text-[#F4F5FA]">
                      {rev?.lastRevisedAt
                        ? new Date(rev.lastRevisedAt).toLocaleDateString()
                        : 'Never'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0B0D12] p-0.5">
                    {(['weak', 'moderate', 'strong'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => handleConfidenceChange(ch, lvl)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                          (rev?.confidence ?? 'moderate') === lvl
                            ? lvl === 'weak'
                              ? 'bg-[#F16C78]/20 text-[#F16C78]'
                              : lvl === 'strong'
                              ? 'bg-[#35C98A]/20 text-[#35C98A]'
                              : 'bg-[#42B8F5]/20 text-[#42B8F5]'
                            : 'text-[#9299AA] hover:text-[#F4F5FA]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLogRevision(ch)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#191F2D] border border-white/[0.1] px-3.5 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#8B7CFF]" />
                    Mark Revised Today
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {tab === 'history' && (
            <div className="relative max-w-md">
              <Search className="h-4 w-4 text-[#9299AA] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search attempted questions by chapter, keyword, Q number..."
                className="w-full rounded-lg border border-white/[0.08] bg-[#131722] pl-9 pr-3 py-2 text-sm text-[#F4F5FA] placeholder-[#9299AA]/60 focus:border-[#8B7CFF] focus:outline-none"
              />
            </div>
          )}

          {activeQuestionList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#131722] p-12 text-center text-sm text-[#9299AA]">
              No questions in this list yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {activeQuestionList.slice(0, 40).map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-white/[0.08] bg-[#131722] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="text-[#9299AA] truncate">
                      <span className="font-mono-num font-semibold text-[#F4F5FA]">
                        {q.originalQuestionNumber}
                      </span>{' '}
                      · {q.chapterTitle} ·{' '}
                      {q.sourceKind === 'dpp'
                        ? q.dppTitle
                        : q.sourceKind === 'mock_test'
                        ? q.mockTestTitle ?? 'Mock Test'
                        : 'Class Questions'}
                    </div>
                    {q.lastResult && (
                      <span
                        className={`font-medium shrink-0 ${
                          q.lastResult === 'correct' ? 'text-[#35C98A]' : 'text-[#F16C78]'
                        }`}
                      >
                        {q.lastResult === 'correct'
                          ? 'Last: Correct'
                          : `Wrong (${q.incorrectCount ?? 1}x)`}
                      </span>
                    )}
                  </div>

                  <QuestionImageViewer
                    imageUrls={q.imageUrls}
                    altPrefix={`${q.chapterTitle} ${q.originalQuestionNumber}`}
                    compact
                  />

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(q)}
                        className="rounded-md border border-white/[0.08] bg-[#191F2D] px-2.5 py-1 text-xs text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
                      >
                        {q.bookmarked ? 'Unbookmark' : 'Bookmark'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleDifficult(q)}
                        className="rounded-md border border-white/[0.08] bg-[#191F2D] px-2.5 py-1 text-xs text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
                      >
                        {q.flaggedDifficult ? 'Unflag Difficult' : 'Flag Difficult'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenInPractice(q.id, {
                          chapterId: q.chapterId,
                          sourceKind: q.sourceKind,
                          mockTestId: q.mockTestId ?? null,
                          subjectFilter: q.sourceKind === 'mock_test' ? q.subject : null,
                        })
                      }
                      className="flex items-center gap-1 rounded-md bg-[#8B7CFF] px-3 py-1.5 text-xs font-semibold text-[#0B0D12] cursor-pointer"
                    >
                      <Play className="h-3 w-3" />
                      Re-practice
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
