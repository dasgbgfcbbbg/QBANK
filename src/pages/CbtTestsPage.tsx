import React, { useMemo, useState } from 'react';
import { Play, AlertTriangle, CheckCircle2, Sliders } from 'lucide-react';
import type {
  ChapterMeta,
  MarkingScheme,
  QuestionRecord,
  SubjectName,
  TestConfig,
} from '../types/domain';

interface CbtTestsPageProps {
  chapters: ChapterMeta[];
  questions: QuestionRecord[];
  defaultMarkingScheme: MarkingScheme;
  onLaunchTest: (config: TestConfig, selectedQuestions: QuestionRecord[]) => void;
}

export const CbtTestsPage: React.FC<CbtTestsPageProps> = ({
  chapters,
  questions,
  defaultMarkingScheme,
  onLaunchTest,
}) => {
  const [mode, setMode] = useState<TestConfig['mode']>('chapter');
  const [title, setTitle] = useState('Physical Chemistry Chapter Test');
  const [selectedSubjects, setSelectedSubjects] = useState<SubjectName[]>(['Chemistry']);
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>(
    chapters[0] ? [chapters[0].id] : []
  );
  const [sourceFilter, setSourceFilter] = useState<'dpp' | 'class_question' | 'combined'>('dpp');
  const [selectedDppId, setSelectedDppId] = useState<string>('');
  const [questionCount, setQuestionCount] = useState(25);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [allowUnverifiedPractice, setAllowUnverifiedPractice] = useState(false);
  const [markingScheme, setMarkingScheme] = useState<MarkingScheme>(defaultMarkingScheme);
  const [shuffleOrder, setShuffleOrder] = useState(false);

  const handleModeChange = (nextMode: TestConfig['mode']) => {
    setMode(nextMode);
    if (nextMode === 'full_syllabus') {
      setTitle('Full Syllabus Mock Test');
      setSelectedSubjects(['Physics', 'Chemistry', 'Botany', 'Zoology']);
      setSelectedChapterIds(chapters.map((c) => c.id));
      setSourceFilter('dpp');
      setSelectedDppId('');
      setQuestionCount(90);
      setDurationMinutes(90);
      setAllowUnverifiedPractice(false);
    } else if (nextMode === 'part_syllabus') {
      const firstThree = chapters.slice(0, 3).map((c) => c.id);
      setTitle('Part Syllabus Physical Chemistry Test');
      setSelectedSubjects(['Chemistry']);
      setSelectedChapterIds(firstThree);
      setSourceFilter('dpp');
      setSelectedDppId('');
      setQuestionCount(45);
      setDurationMinutes(45);
      setAllowUnverifiedPractice(false);
    } else if (nextMode === 'chapter') {
      const ch = chapters[0];
      setTitle(ch ? `${ch.title} — Chapter Test` : 'Chapter Test');
      setSelectedSubjects(['Chemistry']);
      setSelectedChapterIds(ch ? [ch.id] : []);
      setSourceFilter('dpp');
      setSelectedDppId('');
      setQuestionCount(25);
      setDurationMinutes(30);
      setAllowUnverifiedPractice(false);
    } else if (nextMode === 'class_questions') {
      const ch = chapters[0];
      setTitle(ch ? `${ch.title} — Class Questions Practice Test` : 'Class Questions Test');
      setSelectedSubjects(['Chemistry']);
      setSelectedChapterIds(ch ? [ch.id] : []);
      setSourceFilter('class_question');
      setSelectedDppId('');
      setQuestionCount(25);
      setDurationMinutes(30);
      setAllowUnverifiedPractice(true);
    } else if (nextMode === 'dpp') {
      const ch = chapters[0];
      setTitle(ch ? `${ch.title} — DPP Test` : 'DPP Test');
      setSelectedSubjects(['Chemistry']);
      setSelectedChapterIds(ch ? [ch.id] : []);
      setSourceFilter('dpp');
      setSelectedDppId(ch?.dpps[0]?.id ?? '');
      setQuestionCount(25);
      setDurationMinutes(30);
      setAllowUnverifiedPractice(false);
    } else {
      setTitle('Custom NEET Test');
    }
  };

  const toggleChapter = (id: string) => {
    setSelectedDppId('');
    setSelectedChapterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const singleSelectedChapter =
    selectedChapterIds.length === 1
      ? chapters.find((c) => c.id === selectedChapterIds[0]) ?? null
      : null;

  const matchingPool = useMemo(() => {
    return questions.filter((q) => {
      if (selectedSubjects.length > 0 && !selectedSubjects.includes(q.subject)) return false;
      if (selectedChapterIds.length > 0 && !selectedChapterIds.includes(q.chapterId)) return false;
      if (sourceFilter !== 'combined' && q.sourceKind !== sourceFilter) return false;
      if (selectedDppId && q.dppId !== selectedDppId) return false;
      if (!allowUnverifiedPractice && q.verificationStatus !== 'VERIFIED') return false;
      return true;
    });
  }, [
    questions,
    selectedSubjects,
    selectedChapterIds,
    sourceFilter,
    selectedDppId,
    allowUnverifiedPractice,
  ]);

  const effectiveCount = Math.min(questionCount, matchingPool.length);

  const handleLaunch = () => {
    if (effectiveCount === 0) return;
    let pool = [...matchingPool];
    if (shuffleOrder) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    }
    const chosen = pool.slice(0, effectiveCount);
    const config: TestConfig = {
      id: `cfg_${Date.now()}`,
      title: title.trim() || 'NEET CBT Test',
      mode,
      subjects: selectedSubjects,
      chapterIds: selectedChapterIds,
      sourceFilter,
      dppId: selectedDppId || null,
      questionCount: chosen.length,
      durationMinutes: Math.max(1, durationMinutes),
      markingScheme,
      allowUnverifiedPractice,
    };
    onLaunchTest(config, chosen);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">
          CBT Test Generator & Exam Engine
        </h2>
        <p className="mt-1 text-sm text-[#9299AA]">
          Generate strict-filter CBT tests using verified original PDF questions. Class Questions and DPPs remain separated unless Combined is selected.
        </p>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {(
          [
            ['chapter', 'Chapter-wise'],
            ['dpp', 'DPP Test'],
            ['class_questions', 'Class Questions'],
            ['part_syllabus', 'Part Syllabus'],
            ['full_syllabus', 'Full Syllabus'],
            ['custom', 'Custom Test'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => handleModeChange(m)}
            className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === m
                ? 'border-[#8B7CFF] bg-[#8B7CFF]/15 text-[#F4F5FA]'
                : 'border-white/[0.08] bg-[#131722] text-[#9299AA] hover:text-[#F4F5FA]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Filter Configuration */}
        <div className="lg:col-span-8 rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1.5">
                Test Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1.5">
                Question Source
              </label>
              <select
                value={sourceFilter}
                onChange={(e) => {
                  const val = e.target.value as 'dpp' | 'class_question' | 'combined';
                  setSourceFilter(val);
                  setSelectedDppId('');
                  if (val === 'class_question') setAllowUnverifiedPractice(true);
                }}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
              >
                <option value="dpp">DPP Questions Only (Verified Keys)</option>
                <option value="class_question">Class Questions Only</option>
                <option value="combined">Combined (Class Questions + DPPs)</option>
              </select>
            </div>
          </div>

          {/* Chapter Multi-select */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#9299AA]">
                Select Chapters ({selectedChapterIds.length} selected)
              </label>
              <div className="flex gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedChapterIds(chapters.map((c) => c.id))}
                  className="text-[#42B8F5] hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChapterIds([])}
                  className="text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {chapters.map((ch) => {
                const checked = selectedChapterIds.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapter(ch.id)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#8B7CFF]/50 bg-[#8B7CFF]/10 text-[#F4F5FA]'
                        : 'border-white/[0.08] bg-[#0B0D12] text-[#9299AA] hover:text-[#F4F5FA]'
                    }`}
                  >
                    <span className="truncate font-medium">
                      {ch.order}. {ch.title}
                    </span>
                    <span className="font-mono-num text-[11px] ml-2 shrink-0">
                      {sourceFilter === 'class_question'
                        ? ch.classQuestionCount
                        : sourceFilter === 'dpp'
                        ? ch.dppQuestionCount
                        : ch.classQuestionCount + ch.dppQuestionCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Specific DPP selector when 1 chapter + DPP source */}
          {sourceFilter === 'dpp' && singleSelectedChapter && singleSelectedChapter.dpps.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1.5">
                Specific DPP Sheet (Optional)
              </label>
              <select
                value={selectedDppId}
                onChange={(e) => setSelectedDppId(e.target.value)}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] focus:border-[#8B7CFF] focus:outline-none"
              >
                <option value="">All DPPs in {singleSelectedChapter.title}</option>
                {singleSelectedChapter.dpps.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.verifiedCount} verified / {d.questionCount} total)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Question count, duration, marking */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-white/[0.08]">
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1">
                Questions
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={questionCount}
                onChange={(e) => setQuestionCount(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F4F5FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1">
                Duration (min)
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F4F5FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1">
                Correct Marks
              </label>
              <input
                type="number"
                value={markingScheme.correct}
                onChange={(e) =>
                  setMarkingScheme((m) => ({ ...m, correct: Number(e.target.value) }))
                }
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#35C98A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1">
                Incorrect Marks
              </label>
              <input
                type="number"
                value={markingScheme.incorrect}
                onChange={(e) =>
                  setMarkingScheme((m) => ({ ...m, incorrect: Number(e.target.value) }))
                }
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F16C78]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs text-[#F4F5FA] cursor-pointer">
              <input
                type="checkbox"
                checked={allowUnverifiedPractice}
                onChange={(e) => setAllowUnverifiedPractice(e.target.checked)}
                className="accent-[#8B7CFF]"
              />
              Include UNVERIFIED questions (Unscored Practice Mode)
            </label>

            <label className="flex items-center gap-2 text-xs text-[#F4F5FA] cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleOrder}
                onChange={(e) => setShuffleOrder(e.target.checked)}
                className="accent-[#8B7CFF]"
              />
              Randomize question order (off preserves PDF order)
            </label>
          </div>
        </div>

        {/* Summary & Launch Card */}
        <div className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#131722] p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#8B7CFF]" />
              <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
                Test Blueprint Summary
              </h3>
            </div>

            <div className="rounded-lg border border-white/[0.08] bg-[#0B0D12] divide-y divide-white/[0.06] text-xs">
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Matching Pool</span>
                <span className="font-mono-num font-semibold text-[#F4F5FA]">
                  {matchingPool.length} questions
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Test Questions</span>
                <span className="font-mono-num font-semibold text-[#42B8F5]">
                  {effectiveCount}
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Duration</span>
                <span className="font-mono-num text-[#F4F5FA]">{durationMinutes} mins</span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-[#9299AA]">Marking Scheme</span>
                <span className="font-mono-num text-[#F4F5FA]">
                  +{markingScheme.correct} / {markingScheme.incorrect} / {markingScheme.unanswered}
                </span>
              </div>
            </div>

            {effectiveCount === 0 ? (
              <div className="flex items-start gap-2 rounded-lg border border-[#F5B94C]/30 bg-[#F5B94C]/10 p-3 text-xs text-[#F5B94C]">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  No questions match your current filters. Try selecting DPP source or enabling Unscored Practice Mode for Class Questions.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-lg border border-[#35C98A]/25 bg-[#35C98A]/10 p-3 text-xs text-[#35C98A]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {allowUnverifiedPractice
                    ? 'Unverified items will not affect scored marks.'
                    : 'All selected questions have verified PDF answer keys.'}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={effectiveCount === 0}
            onClick={handleLaunch}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#8B7CFF] px-5 py-3 text-sm font-semibold text-[#0B0D12] hover:bg-[#9D90FF] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Play className="h-4 w-4" />
            Start CBT Exam ({effectiveCount} Qs)
          </button>
        </div>
      </div>
    </div>
  );
};
