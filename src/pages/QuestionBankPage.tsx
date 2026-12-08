import React, { useMemo, useState } from 'react';
import {
  Search,
  Bookmark,
  Flag,
  CheckCircle2,
  AlertTriangle,
  Edit3,
  Play,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  ChapterMeta,
  QuestionRecord,
  SubjectName,
} from '../types/domain';
import { QuestionImageViewer } from '../components/QuestionImageViewer';
import { ManualVerifyModal, type ManualVerifyPayload } from '../components/ManualVerifyModal';
import { formatVerifiedAnswerLabel } from '../utils/numericCheck';

interface QuestionBankPageProps {
  chapters: ChapterMeta[];
  questions: QuestionRecord[];
  onToggleBookmark: (q: QuestionRecord) => Promise<void>;
  onToggleDifficult: (q: QuestionRecord) => Promise<void>;
  onSaveManualVerify: (questionId: string, payload: ManualVerifyPayload) => Promise<void>;
  onOpenInPractice: (
    questionId: string,
    listFilter: {
      chapterId: string;
      sourceKind: QuestionRecord['sourceKind'] | 'all';
      mockTestId?: string | null;
      subjectFilter?: SubjectName | null;
    }
  ) => void;
}

const PAGE_SIZE = 12;

export const QuestionBankPage: React.FC<QuestionBankPageProps> = ({
  chapters,
  questions,
  onToggleBookmark,
  onToggleDifficult,
  onSaveManualVerify,
  onOpenInPractice,
}) => {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'ALL' | SubjectName>('ALL');
  const [chapterFilter, setChapterFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<
    'ALL' | 'class_question' | 'dpp' | 'mock_test'
  >('ALL');
  const [dppFilter, setDppFilter] = useState<string>('ALL');
  const [verifyFilter, setVerifyFilter] = useState<'ALL' | 'VERIFIED' | 'UNVERIFIED'>('ALL');
  const [flagFilter, setFlagFilter] = useState<'ALL' | 'BOOKMARKED' | 'DIFFICULT' | 'INCORRECT'>('ALL');
  const [page, setPage] = useState(1);
  const [editingQuestion, setEditingQuestion] = useState<QuestionRecord | null>(null);
  const [expandedImageId, setExpandedImageId] = useState<string | null>(null);

  const availableChapters = useMemo(() => {
    return chapters.filter((c) => subjectFilter === 'ALL' || c.subject === subjectFilter);
  }, [chapters, subjectFilter]);

  const availableDpps = useMemo(() => {
    if (chapterFilter === 'ALL') return [];
    const ch = chapters.find((c) => c.id === chapterFilter);
    return ch?.dpps ?? [];
  }, [chapters, chapterFilter]);

  const filtered = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (subjectFilter !== 'ALL' && q.subject !== subjectFilter) return false;
      if (chapterFilter !== 'ALL' && q.chapterId !== chapterFilter) return false;
      if (sourceFilter !== 'ALL' && q.sourceKind !== sourceFilter) return false;
      if (dppFilter !== 'ALL' && q.dppId !== dppFilter) return false;
      if (verifyFilter !== 'ALL' && q.verificationStatus !== verifyFilter) return false;
      if (flagFilter === 'BOOKMARKED' && !q.bookmarked) return false;
      if (flagFilter === 'DIFFICULT' && !q.flaggedDifficult) return false;
      if (flagFilter === 'INCORRECT' && q.lastResult !== 'incorrect') return false;
      if (qLower) {
        const hay = `${q.chapterTitle} ${q.dppTitle ?? ''} ${q.mockTestTitle ?? ''} ${q.sectionTopics ?? ''} ${q.originalQuestionNumber} ${q.sourcePdfName} ${q.ocrSearchText}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [
    questions,
    search,
    subjectFilter,
    chapterFilter,
    sourceFilter,
    dppFilter,
    verifyFilter,
    flagFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">Question Bank</h2>
          <p className="mt-1 text-sm text-[#9299AA]">
            Browse all {questions.length.toLocaleString()} integrated original PDF questions · Search via internal OCR text · Verify or correct answer keys.
          </p>
        </div>
        <div className="text-xs text-[#9299AA] font-mono-num">
          Showing {filtered.length.toLocaleString()} matching questions
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-[#9299AA] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search question keywords, chapter, Q number, or PDF name..."
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] pl-9 pr-3 py-2 text-sm text-[#F4F5FA] placeholder-[#9299AA]/60 focus:border-[#8B7CFF] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value as 'ALL' | SubjectName);
                setChapterFilter('ALL');
                setDppFilter('ALL');
                setPage(1);
              }}
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
            >
              <option value="ALL">All Subjects</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Physics">Physics</option>
              <option value="Botany">Botany</option>
              <option value="Zoology">Zoology</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={chapterFilter}
              onChange={(e) => {
                setChapterFilter(e.target.value);
                setDppFilter('ALL');
                setPage(1);
              }}
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
            >
              <option value="ALL">All Available Chapters ({availableChapters.length})</option>
              {availableChapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.order}. {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(
                  e.target.value as 'ALL' | 'class_question' | 'dpp' | 'mock_test'
                );
                setDppFilter('ALL');
                setPage(1);
              }}
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
            >
              <option value="ALL">All Sources</option>
              <option value="class_question">Class Questions</option>
              <option value="dpp">DPP Sheets</option>
              <option value="mock_test">Mock Tests</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {sourceFilter !== 'class_question' && availableDpps.length > 0 && (
            <select
              value={dppFilter}
              onChange={(e) => {
                setDppFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-1.5 text-xs text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
            >
              <option value="ALL">All DPP Sheets ({availableDpps.length})</option>
              {availableDpps.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.questionCount} Qs)
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex rounded-lg bg-[#0B0D12] border border-white/[0.08] p-0.5">
            {(['ALL', 'VERIFIED', 'UNVERIFIED'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setVerifyFilter(v);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  verifyFilter === v
                    ? 'bg-[#191F2D] text-[#F4F5FA]'
                    : 'text-[#9299AA] hover:text-[#F4F5FA]'
                }`}
              >
                {v === 'ALL' ? 'All Keys' : v === 'VERIFIED' ? 'Verified' : 'Unverified'}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg bg-[#0B0D12] border border-white/[0.08] p-0.5">
            {(
              [
                ['ALL', 'All Items'],
                ['BOOKMARKED', 'Bookmarked'],
                ['DIFFICULT', 'Difficult'],
                ['INCORRECT', 'Incorrect'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setFlagFilter(k);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  flagFilter === k
                    ? 'bg-[#191F2D] text-[#F4F5FA]'
                    : 'text-[#9299AA] hover:text-[#F4F5FA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Question Cards */}
      {pageItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#131722] p-12 text-center text-sm text-[#9299AA]">
          No questions match the selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {pageItems.map((q) => {
            const isExpanded = expandedImageId === q.id;
            return (
              <div
                key={q.id}
                className="rounded-xl border border-white/[0.08] bg-[#131722] p-4 flex flex-col gap-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#9299AA]">
                      <span className="font-mono-num font-semibold text-[#F4F5FA]">
                        {q.originalQuestionNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{q.chapterTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className={q.sourceKind === 'dpp' ? 'text-[#42B8F5]' : 'text-[#8B7CFF]'}>
                        {q.sourceKind === 'class_question'
                          ? 'Class Questions'
                          : q.sourceKind === 'mock_test'
                          ? q.mockTestTitle ?? 'Mock Test'
                          : q.dppTitle}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">P.{q.sourcePageNumbers.join(',')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {q.verificationStatus === 'VERIFIED' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#35C98A]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Key: {formatVerifiedAnswerLabel(q)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F5B94C]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        UNVERIFIED
                      </span>
                    )}
                  </div>
                </div>

                {/* Original PDF Image */}
                <QuestionImageViewer
                  imageUrls={q.imageUrls}
                  altPrefix={`${q.chapterTitle} ${q.originalQuestionNumber}`}
                  compact={!isExpanded}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q)}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                        q.bookmarked
                          ? 'border-[#F5B94C]/40 bg-[#F5B94C]/10 text-[#F5B94C]'
                          : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      {q.bookmarked ? 'Saved' : 'Bookmark'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleDifficult(q)}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                        q.flaggedDifficult
                          ? 'border-[#F16C78]/40 bg-[#F16C78]/10 text-[#F16C78]'
                          : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Difficult
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingQuestion(q)}
                      className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#191F2D] px-2.5 py-1.5 text-xs font-medium text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Verify Key
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedImageId(isExpanded ? null : q.id)}
                      className="text-xs text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
                    >
                      {isExpanded ? 'Collapse' : 'Taller View'}
                    </button>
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
                      className="flex items-center gap-1 rounded-md bg-[#8B7CFF] px-3 py-1.5 text-xs font-semibold text-[#0B0D12] hover:bg-[#9D90FF] cursor-pointer"
                    >
                      <Play className="h-3 w-3" />
                      Practice
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
          <span className="text-xs text-[#9299AA] font-mono-num">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#131722] px-3 py-1.5 text-xs font-medium text-[#F4F5FA] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#131722] px-3 py-1.5 text-xs font-medium text-[#F4F5FA] disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {editingQuestion && (
        <ManualVerifyModal
          question={editingQuestion}
          onClose={() => setEditingQuestion(null)}
          onSave={onSaveManualVerify}
        />
      )}
    </div>
  );
};
