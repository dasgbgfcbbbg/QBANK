import { useCallback, useEffect, useMemo, useState } from 'react';
import { Layout } from './components/Layout';
import { CbtExamRunner } from './components/CbtExamRunner';
import { DashboardPage } from './pages/DashboardPage';
import { SubjectHubPage } from './pages/SubjectHubPage';
import { PracticePage, type PracticeFilterState } from './pages/PracticePage';
import { CbtTestsPage } from './pages/CbtTestsPage';
import { CalculationPracticePage } from './pages/CalculationPracticePage';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { PerformancePage } from './pages/PerformancePage';
import { RevisionPage } from './pages/RevisionPage';
import { TestHistoryPage } from './pages/TestHistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  appendActivityLog,
  ensureSeededDatabase,
  loadAllWorkspaceData,
  recordQuestionPracticeAttempt,
  saveCalcRound,
  saveChapterRevision,
  saveTestAttempt,
  upsertQuestionUserState,
} from './db/indexedDb';
import { loadPreferences, savePreferences } from './db/preferences';
import type { ManualVerifyPayload } from './components/ManualVerifyModal';
import {
  checkQuestionNumericAnswer,
  isNumericalQuestion,
} from './utils/numericCheck';
import type {
  CalcRound,
  ChapterMeta,
  ChapterRevisionEntry,
  ExtractionReport,
  NavPage,
  PracticeActivityLog,
  QuestionRecord,
  TestAttempt,
  TestConfig,
  UserPreferences,
} from './types/domain';

interface ActiveExamSession {
  config: TestConfig;
  questions: QuestionRecord[];
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());

  const [chapters, setChapters] = useState<ChapterMeta[]>([]);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [extractionReport, setExtractionReport] = useState<ExtractionReport | null>(null);
  const [testAttempts, setTestAttempts] = useState<TestAttempt[]>([]);
  const [calcRounds, setCalcRounds] = useState<CalcRound[]>([]);
  const [chapterRevisions, setChapterRevisions] = useState<Record<string, ChapterRevisionEntry>>({});
  const [activityLogs, setActivityLogs] = useState<PracticeActivityLog[]>([]);

  const [practiceFilter, setPracticeFilter] = useState<PracticeFilterState>({
    chapterId: '',
    sourceKind: 'all',
  });
  const [activeExam, setActiveExam] = useState<ActiveExamSession | null>(null);
  const [reviewAttemptId, setReviewAttemptId] = useState<string | null>(null);

  const reloadWorkspace = useCallback(async () => {
    const workspace = await loadAllWorkspaceData();
    setChapters(workspace.chapters);
    setQuestions(workspace.questions);
    setTestAttempts(workspace.testAttempts);
    setCalcRounds(workspace.calcRounds);
    setChapterRevisions(workspace.chapterRevisions);
    setActivityLogs(workspace.activityLogs);
    setPracticeFilter((prev) => {
      if (prev.chapterId && workspace.chapters.some((c) => c.id === prev.chapterId)) {
        return prev;
      }
      return {
        ...prev,
        chapterId: workspace.chapters[0]?.id ?? '',
      };
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const [chaptersMod, questionsMod, reportMod] = await Promise.all([
          import('./data/chapters.json'),
          import('./data/questions.json'),
          import('./data/extractionReport.json'),
        ]);
        const bundledChapters = (chaptersMod.default ?? chaptersMod) as ChapterMeta[];
        const bundledQuestions = (questionsMod.default ?? questionsMod) as QuestionRecord[];
        const bundledReport = (reportMod.default ?? reportMod) as ExtractionReport;

        await ensureSeededDatabase(bundledChapters, bundledQuestions);
        if (cancelled) return;
        setExtractionReport(bundledReport);
        await reloadWorkspace();
      } catch (err) {
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : 'Failed to initialize question bank.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [reloadWorkspace]);

  const questionMap = useMemo(() => {
    return new Map(questions.map((q) => [q.id, q]));
  }, [questions]);

  const handleUpdatePreferences = useCallback((next: UserPreferences) => {
    setPreferences(next);
    savePreferences(next);
  }, []);

  const handleToggleSidebar = useCallback(() => {
    setPreferences((prev) => {
      const next = { ...prev, sidebarCollapsed: !prev.sidebarCollapsed };
      savePreferences(next);
      return next;
    });
  }, []);

  const handleNavigate = useCallback((page: NavPage) => {
    if (page !== 'test-history') {
      setReviewAttemptId(null);
    }
    setActivePage(page);
  }, []);

  const handleContinuePractice = useCallback(() => {
    const recentAttempted = questions
      .filter((q) => typeof q.lastAttemptedAt === 'number')
      .sort((a, b) => (b.lastAttemptedAt ?? 0) - (a.lastAttemptedAt ?? 0))[0];

    if (recentAttempted) {
      const sameScope = questions.filter(
        (q) =>
          q.chapterId === recentAttempted.chapterId &&
          q.sourceKind === recentAttempted.sourceKind &&
          (!recentAttempted.dppId || q.dppId === recentAttempted.dppId)
      );
      const nextUnattempted =
        sameScope.find((q) => !q.lastAttemptedAt) ?? recentAttempted;
      setPracticeFilter({
        chapterId: recentAttempted.chapterId,
        sourceKind: recentAttempted.sourceKind,
        dppId: recentAttempted.dppId ?? undefined,
        initialQuestionId: nextUnattempted.id,
      });
    } else {
      const firstDppQuestion = questions.find(
        (q) => q.sourceKind === 'dpp' && q.verificationStatus === 'VERIFIED'
      );
      const fallbackChapterId = firstDppQuestion?.chapterId ?? chapters[0]?.id ?? '';
      setPracticeFilter({
        chapterId: fallbackChapterId,
        sourceKind: firstDppQuestion ? 'dpp' : 'all',
        dppId: firstDppQuestion?.dppId ?? undefined,
        initialQuestionId: firstDppQuestion?.id,
      });
    }
    setActivePage('practice');
  }, [chapters, questions]);

  const handleQuickStartChapter = useCallback(
    (chapterId: string, source: 'class_question' | 'dpp' | 'all') => {
      setPracticeFilter({
        chapterId,
        sourceKind: source,
      });
      setActivePage('practice');
    },
    []
  );

  const handleStartPracticeFromSubject = useCallback(
    (filter: {
      chapterId: string;
      sourceKind?: 'class_question' | 'dpp' | 'all';
      dppId?: string | null;
      onlyIncorrect?: boolean;
      onlyBookmarked?: boolean;
    }) => {
      setPracticeFilter({
        chapterId: filter.chapterId,
        sourceKind: filter.sourceKind ?? 'all',
        dppId: filter.dppId ?? undefined,
        onlyIncorrect: filter.onlyIncorrect,
        onlyBookmarked: filter.onlyBookmarked,
      });
      setActivePage('practice');
    },
    []
  );

  const handleStartChapterTest = useCallback(
    (chapterId: string, sourceKind: 'dpp' | 'class_question') => {
      const chapter = chapters.find((c) => c.id === chapterId);
      const preferred = questions.filter(
        (q) =>
          q.chapterId === chapterId &&
          q.sourceKind === sourceKind &&
          q.verificationStatus === 'VERIFIED'
      );
      const pool =
        preferred.length > 0
          ? preferred
          : questions.filter(
              (q) => q.chapterId === chapterId && q.verificationStatus === 'VERIFIED'
            );
      if (pool.length === 0) {
        setActivePage('cbt-tests');
        return;
      }
      const chosen = pool.slice(0, 45);
      const config: TestConfig = {
        id: `cfg_ch_${Date.now()}`,
        title: `${chapter?.title ?? 'Chapter'} — Chapter Test`,
        mode: 'chapter',
        subjects: chapter ? [chapter.subject] : ['Chemistry'],
        chapterIds: [chapterId],
        sourceFilter: chosen.every((q) => q.sourceKind === 'dpp')
          ? 'dpp'
          : chosen.every((q) => q.sourceKind === 'class_question')
          ? 'class_question'
          : 'combined',
        questionCount: chosen.length,
        durationMinutes: Math.max(15, chosen.length),
        markingScheme: preferences.defaultMarkingScheme,
        allowUnverifiedPractice: false,
      };
      setActiveExam({ config, questions: chosen });
    },
    [chapters, preferences.defaultMarkingScheme, questions]
  );

  const handleRecordPracticeAttempt = useCallback(
    async (question: QuestionRecord, result: 'correct' | 'incorrect') => {
      const updatedState = await recordQuestionPracticeAttempt(question.id, result);
      const log: PracticeActivityLog = {
        id: `act_p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        kind: 'practice',
        title: `${question.chapterTitle} · Q${question.originalQuestionNumber}`,
        detail: `${
          question.sourceKind === 'class_question'
            ? 'Class Question'
            : question.dppTitle ?? 'DPP'
        } answered ${result === 'correct' ? 'correctly' : 'incorrectly'}`,
        subject: question.subject,
        chapterId: question.chapterId,
      };
      await appendActivityLog(log);

      setQuestions((prev) =>
        prev.map((q) =>
          q.id === question.id
            ? {
                ...q,
                lastAttemptedAt: updatedState.lastAttemptedAt,
                lastResult: updatedState.lastResult,
                attemptCount: updatedState.attemptCount,
                incorrectCount: updatedState.incorrectCount,
              }
            : q
        )
      );
      setActivityLogs((prev) => [log, ...prev]);
    },
    []
  );

  const handleToggleBookmark = useCallback(async (question: QuestionRecord) => {
    const nextVal = !question.bookmarked;
    await upsertQuestionUserState(question.id, { bookmarked: nextVal });
    setQuestions((prev) =>
      prev.map((q) => (q.id === question.id ? { ...q, bookmarked: nextVal } : q))
    );
  }, []);

  const handleToggleDifficult = useCallback(async (question: QuestionRecord) => {
    const nextVal = !question.flaggedDifficult;
    await upsertQuestionUserState(question.id, { flaggedDifficult: nextVal });
    setQuestions((prev) =>
      prev.map((q) => (q.id === question.id ? { ...q, flaggedDifficult: nextVal } : q))
    );
  }, []);

  const handleSaveManualVerify = useCallback(
    async (questionId: string, payload: ManualVerifyPayload) => {
      await upsertQuestionUserState(questionId, {
        manualOverride: true,
        questionTypeOverride: payload.questionType,
        correctOptionOverride: payload.correctOption,
        numericAnswerOverride: payload.numericAnswer,
        answerUnitOverride: payload.answerUnit,
        solutionTextOverride: payload.solutionText,
        verificationStatusOverride: payload.verificationStatus,
        userNotes: payload.userNotes,
      });

      const q = questionMap.get(questionId);
      const keyLabel = payload.correctOption
        ? `Option ${payload.correctOption}`
        : payload.numericAnswer !== null
        ? payload.answerUnit
          ? `${payload.numericAnswer} ${payload.answerUnit}`
          : `${payload.numericAnswer}`
        : '';
      const log: PracticeActivityLog = {
        id: `act_v_${Date.now()}`,
        timestamp: Date.now(),
        kind: 'verification',
        title: q
          ? `${q.chapterTitle} · Q${q.originalQuestionNumber}`
          : 'Manual Key Verification',
        detail: `Marked ${payload.verificationStatus}${keyLabel ? ` (Key: ${keyLabel})` : ''}`,
        subject: q?.subject,
        chapterId: q?.chapterId,
      };
      await appendActivityLog(log);

      setQuestions((prev) =>
        prev.map((item) =>
          item.id === questionId
            ? {
                ...item,
                manualOverride: true,
                questionType: payload.questionType,
                correctOption: payload.correctOption,
                numericAnswer: payload.numericAnswer,
                answerUnit: payload.answerUnit,
                solutionText: payload.solutionText,
                verificationStatus: payload.verificationStatus,
                userNotes: payload.userNotes,
              }
            : item
        )
      );
      setActivityLogs((prev) => [log, ...prev]);
    },
    [questionMap]
  );

  const handleSubmitCbtAttempt = useCallback(
    async (attempt: TestAttempt) => {
      await saveTestAttempt(attempt);

      // Update per-question attempt metrics in IndexedDB for all answered verified items
      const statePatches: Array<{ id: string; result: 'correct' | 'incorrect' }> = [];
      for (const qId of attempt.questionIds) {
        const resp = attempt.responses[qId];
        const q = questionMap.get(qId);
        if (!resp || !q || q.verificationStatus !== 'VERIFIED') continue;
        const isNum = isNumericalQuestion(q);
        if (isNum) {
          const numResp = resp.numericResponse?.trim() ?? '';
          if (numResp && q.numericAnswer !== undefined && q.numericAnswer !== null) {
            const result = checkQuestionNumericAnswer(numResp, q.numericAnswer).isCorrect
              ? 'correct'
              : 'incorrect';
            await recordQuestionPracticeAttempt(qId, result);
            statePatches.push({ id: qId, result });
          }
        } else if (resp.selectedOption && q.correctOption) {
          const result = resp.selectedOption === q.correctOption ? 'correct' : 'incorrect';
          await recordQuestionPracticeAttempt(qId, result);
          statePatches.push({ id: qId, result });
        }
      }

      const log: PracticeActivityLog = {
        id: `act_t_${Date.now()}`,
        timestamp: attempt.completedAt,
        kind: 'cbt_test',
        title: attempt.title,
        detail: attempt.unscoredPractice
          ? `Completed unscored practice (${attempt.questionIds.length} Qs)`
          : `Scored ${attempt.totalScore}/${attempt.maxScore} (${attempt.accuracyPct}% accuracy)`,
      };
      await appendActivityLog(log);

      if (statePatches.length > 0) {
        const patchMap = new Map(statePatches.map((p) => [p.id, p.result]));
        setQuestions((prev) =>
          prev.map((q) => {
            const res = patchMap.get(q.id);
            if (!res) return q;
            return {
              ...q,
              lastAttemptedAt: attempt.completedAt,
              lastResult: res,
              attemptCount: (q.attemptCount ?? 0) + 1,
              incorrectCount: (q.incorrectCount ?? 0) + (res === 'incorrect' ? 1 : 0),
            };
          })
        );
      }

      setTestAttempts((prev) => [attempt, ...prev]);
      setActivityLogs((prev) => [log, ...prev]);
      setActiveExam(null);
      setReviewAttemptId(attempt.id);
      setActivePage('test-history');
    },
    [questionMap]
  );

  const handleSaveCalcRound = useCallback(async (round: CalcRound) => {
    await saveCalcRound(round);
    const log: PracticeActivityLog = {
      id: `act_c_${Date.now()}`,
      timestamp: round.completedAt,
      kind: 'calculation',
      title: `${round.subject} Calculation Drill`,
      detail: `${round.correctCount}/${round.totalProblems} correct (${round.accuracyPct}%) · Avg ${round.avgTimeSec}s/Q`,
      subject: round.subject,
    };
    await appendActivityLog(log);
    setCalcRounds((prev) => [round, ...prev]);
    setActivityLogs((prev) => [log, ...prev]);
  }, []);

  const handleSaveChapterRevision = useCallback(
    async (entry: ChapterRevisionEntry) => {
      await saveChapterRevision(entry);
      const ch = chapters.find((c) => c.id === entry.chapterId);
      const log: PracticeActivityLog = {
        id: `act_r_${Date.now()}`,
        timestamp: Date.now(),
        kind: 'revision',
        title: `${ch?.title ?? 'Chapter'} Revision`,
        detail: `Pass #${entry.revisionCount} · Confidence: ${entry.confidence}`,
        subject: ch?.subject,
        chapterId: entry.chapterId,
      };
      await appendActivityLog(log);
      setChapterRevisions((prev) => ({
        ...prev,
        [entry.chapterId]: entry,
      }));
      setActivityLogs((prev) => [log, ...prev]);
    },
    [chapters]
  );

  const handleOpenInPractice = useCallback(
    (
      questionId: string,
      listFilter: { chapterId: string; sourceKind: 'class_question' | 'dpp' | 'all' }
    ) => {
      setPracticeFilter({
        chapterId: listFilter.chapterId,
        sourceKind: listFilter.sourceKind,
        initialQuestionId: questionId,
      });
      setActivePage('practice');
    },
    []
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D12] text-[#F4F5FA] p-6">
        <div className="w-full max-w-md rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-3">
          <div className="h-5 w-40 rounded bg-[#191F2D] animate-pulse" />
          <p className="text-sm text-[#9299AA]">
            Preparing NEET 2027 offline question bank and original PDF assets...
          </p>
          <div className="h-2 w-full rounded bg-[#191F2D] overflow-hidden">
            <div className="h-full w-1/2 bg-[#8B7CFF] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (bootError || !extractionReport) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D12] text-[#F4F5FA] p-6">
        <div className="max-w-md rounded-xl border border-[#F16C78]/40 bg-[#131722] p-6 space-y-3">
          <h1 className="font-display text-lg font-semibold text-[#F16C78]">
            Initialization Error
          </h1>
          <p className="text-sm text-[#9299AA]">
            {bootError ?? 'Question bank extraction report could not be loaded.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Layout
      activePage={activePage}
      onNavigate={handleNavigate}
      sidebarCollapsed={preferences.sidebarCollapsed}
      onToggleSidebar={handleToggleSidebar}
      onContinuePractice={handleContinuePractice}
      hideChrome={Boolean(activeExam)}
    >
      {activeExam ? (
        <CbtExamRunner
          config={activeExam.config}
          questions={activeExam.questions}
          onSubmitAttempt={handleSubmitCbtAttempt}
          onCancelExit={() => setActiveExam(null)}
        />
      ) : (
        <>
          {activePage === 'dashboard' && (
            <DashboardPage
              chapters={chapters}
              questions={questions}
              testAttempts={testAttempts}
              calcRounds={calcRounds}
              chapterRevisions={chapterRevisions}
              activityLogs={activityLogs}
              preferences={preferences}
              onNavigate={handleNavigate}
              onContinuePractice={handleContinuePractice}
              onQuickStartChapter={handleQuickStartChapter}
            />
          )}

          {activePage === 'physics' && (
            <SubjectHubPage
              subject="Physics"
              chapters={chapters}
              questions={questions}
              onStartPractice={handleStartPracticeFromSubject}
              onStartChapterTest={handleStartChapterTest}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'chemistry' && (
            <SubjectHubPage
              subject="Chemistry"
              chapters={chapters}
              questions={questions}
              onStartPractice={handleStartPracticeFromSubject}
              onStartChapterTest={handleStartChapterTest}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'botany' && (
            <SubjectHubPage
              subject="Botany"
              chapters={chapters}
              questions={questions}
              onStartPractice={handleStartPracticeFromSubject}
              onStartChapterTest={handleStartChapterTest}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'zoology' && (
            <SubjectHubPage
              subject="Zoology"
              chapters={chapters}
              questions={questions}
              onStartPractice={handleStartPracticeFromSubject}
              onStartChapterTest={handleStartChapterTest}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'practice' && (
            <PracticePage
              chapters={chapters}
              questions={questions}
              filter={practiceFilter}
              onChangeFilter={setPracticeFilter}
              onRecordAttempt={handleRecordPracticeAttempt}
              onToggleBookmark={handleToggleBookmark}
              onToggleDifficult={handleToggleDifficult}
              onSaveManualVerify={handleSaveManualVerify}
            />
          )}

          {activePage === 'cbt-tests' && (
            <CbtTestsPage
              chapters={chapters}
              questions={questions}
              defaultMarkingScheme={preferences.defaultMarkingScheme}
              onLaunchTest={(config, selectedQuestions) =>
                setActiveExam({ config, questions: selectedQuestions })
              }
            />
          )}

          {activePage === 'calculation-practice' && (
            <CalculationPracticePage
              calcRounds={calcRounds}
              onSaveRound={handleSaveCalcRound}
            />
          )}

          {activePage === 'question-bank' && (
            <QuestionBankPage
              chapters={chapters}
              questions={questions}
              onToggleBookmark={handleToggleBookmark}
              onToggleDifficult={handleToggleDifficult}
              onSaveManualVerify={handleSaveManualVerify}
              onOpenInPractice={handleOpenInPractice}
            />
          )}

          {activePage === 'performance' && (
            <PerformancePage
              chapters={chapters}
              questions={questions}
              testAttempts={testAttempts}
              calcRounds={calcRounds}
            />
          )}

          {activePage === 'revision' && (
            <RevisionPage
              chapters={chapters}
              questions={questions}
              chapterRevisions={chapterRevisions}
              onSaveChapterRevision={handleSaveChapterRevision}
              onToggleBookmark={handleToggleBookmark}
              onToggleDifficult={handleToggleDifficult}
              onOpenInPractice={handleOpenInPractice}
            />
          )}

          {activePage === 'test-history' && (
            <TestHistoryPage
              key={reviewAttemptId ?? 'history-list'}
              testAttempts={testAttempts}
              questionMap={questionMap}
              initialSelectedAttemptId={reviewAttemptId}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              preferences={preferences}
              onUpdatePreferences={handleUpdatePreferences}
              questions={questions}
              extractionReport={extractionReport}
              onDatabaseMutated={reloadWorkspace}
            />
          )}
        </>
      )}
    </Layout>
  );
}
