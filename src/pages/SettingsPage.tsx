import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  ShieldCheck,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  Wifi,
  WifiOff,
  FileCheck2,
} from 'lucide-react';
import type {
  ExtractionReport,
  QuestionRecord,
  UserPreferences,
} from '../types/domain';
import {
  exportBackupPayload,
  importBackupPayload,
  verifyDatabaseIntegrity,
} from '../db/indexedDb';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getImageManifest, precacheAllImagePacks } from '../utils/imagePackLoader';

interface SettingsPageProps {
  preferences: UserPreferences;
  onUpdatePreferences: (next: UserPreferences) => void;
  questions: QuestionRecord[];
  extractionReport: ExtractionReport;
  onDatabaseMutated: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  preferences,
  onUpdatePreferences,
  questions,
  extractionReport,
  onDatabaseMutated,
}) => {
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [integrityResult, setIntegrityResult] = useState<Awaited<
    ReturnType<typeof verifyDatabaseIntegrity>
  > | null>(null);
  const [cachingProgress, setCachingProgress] = useState<{
    running: boolean;
    done: number;
    total: number;
  }>({ running: false, done: 0, total: 0 });

  const handleExport = async () => {
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const payload = await exportBackupPayload();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `neet2027-prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg(
        `Exported backup with ${payload.questionUserStates.length} question states, ${payload.testAttempts.length} tests, and ${payload.calcRounds.length} calculation rounds.`
      );
    } catch (err) {
      setErrorMsg(String(err));
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importBackupPayload(parsed, restoreMode);
      await onDatabaseMutated();
      setStatusMsg(
        `Backup restored (${restoreMode}): ${res.importedStates} question states, ${res.importedTests} tests, ${res.importedCalcRounds} calculation rounds.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse backup file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRunIntegrity = async () => {
    const res = await verifyDatabaseIntegrity();
    setIntegrityResult(res);
  };

  const handlePrecacheImages = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const manifest = await getImageManifest();
      setCachingProgress({ running: true, done: 0, total: manifest.packs.length });
      const { totalPacks, totalImages } = await precacheAllImagePacks((done, total) => {
        setCachingProgress({ running: true, done, total });
      });
      setStatusMsg(
        `Cached all ${totalPacks} chapter image packs (${totalImages.toLocaleString()} original images across ${questions.length.toLocaleString()} questions) for 100% offline study.`
      );
    } catch (err) {
      setErrorMsg(`Offline image caching interrupted: ${String(err)}`);
    } finally {
      setCachingProgress((p) => ({ ...p, running: false }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <h2 className="font-display text-2xl font-bold text-[#F4F5FA]">Settings & Backups</h2>
        <p className="mt-1 text-sm text-[#9299AA]">
          Study preferences, offline image cache, JSON backup export/restore, database integrity verification, and PDF extraction report.
        </p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-[#35C98A]/30 bg-[#35C98A]/10 px-4 py-3 text-xs text-[#35C98A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-[#F16C78]/30 bg-[#F16C78]/10 px-4 py-3 text-xs text-[#F16C78]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Study Preferences */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
            Study & Test Preferences
          </h3>

          <div>
            <label className="block text-xs font-medium text-[#9299AA] mb-1.5">
              Daily Question Goal
            </label>
            <input
              type="number"
              min={5}
              max={500}
              value={preferences.dailyQuestionGoal}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  dailyQuestionGoal: Math.max(5, Number(e.target.value)),
                })
              }
              className="w-40 rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F4F5FA]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#9299AA] mb-1">Correct Marks</label>
              <input
                type="number"
                value={preferences.defaultMarkingScheme.correct}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    defaultMarkingScheme: {
                      ...preferences.defaultMarkingScheme,
                      correct: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#35C98A]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9299AA] mb-1">Incorrect Marks</label>
              <input
                type="number"
                value={preferences.defaultMarkingScheme.incorrect}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    defaultMarkingScheme: {
                      ...preferences.defaultMarkingScheme,
                      incorrect: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F16C78]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9299AA] mb-1">Unanswered</label>
              <input
                type="number"
                value={preferences.defaultMarkingScheme.unanswered}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    defaultMarkingScheme: {
                      ...preferences.defaultMarkingScheme,
                      unanswered: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F4F5FA]"
              />
            </div>
          </div>
        </div>

        {/* Offline PWA & Image Pre-Caching */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
              Offline Readiness & PWA
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                isOnline ? 'text-[#35C98A]' : 'text-[#F5B94C]'
              }`}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {isOnline ? 'Online' : 'Offline Mode'}
            </span>
          </div>

          <p className="text-xs text-[#9299AA]">
            Question metadata and user progress persist locally in IndexedDB. Pre-cache all extracted PDF images below to guarantee instant offline loading across every chapter.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={cachingProgress.running || !isOnline}
              onClick={handlePrecacheImages}
              className="flex items-center gap-2 rounded-lg bg-[#42B8F5] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#62C5F7] disabled:opacity-40 cursor-pointer"
            >
              <HardDrive className="h-4 w-4" />
              {cachingProgress.running
                ? `Caching ${cachingProgress.done} / ${cachingProgress.total}...`
                : 'Cache All Question Images Offline'}
            </button>

            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={install}
                className="rounded-lg border border-white/[0.1] bg-[#191F2D] px-4 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
              >
                Install Desktop / Mobile App
              </button>
            )}

            {isInstalled && (
              <span className="text-xs text-[#35C98A]">Installed as Standalone App</span>
            )}
          </div>

          {isIOS && !isInstalled && (
            <p className="text-xs text-[#9299AA]">
              On iOS Safari: tap Share then Add to Home Screen for offline launch.
            </p>
          )}
        </div>

        {/* Export / Restore Backup & Integrity */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
            Backup Export, Restore & Integrity
          </h3>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-2 rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#9D90FF] cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Export Backup (.json)
            </button>

            <button
              type="button"
              onClick={handleRunIntegrity}
              className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#191F2D] px-4 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-[#35C98A]" />
              Run Integrity Check
            </button>
          </div>

          <div className="border-t border-white/[0.08] pt-4 space-y-2.5">
            <div className="flex items-center gap-3 text-xs">
              <span className="text-[#9299AA]">Restore mode:</span>
              <label className="flex items-center gap-1.5 text-[#F4F5FA] cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                  className="accent-[#8B7CFF]"
                />
                Merge with existing
              </label>
              <label className="flex items-center gap-1.5 text-[#F4F5FA] cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'replace'}
                  onChange={() => setRestoreMode('replace')}
                  className="accent-[#8B7CFF]"
                />
                Replace user progress
              </label>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#0B0D12] px-4 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#191F2D] cursor-pointer"
            >
              <Upload className="h-4 w-4 text-[#42B8F5]" />
              Import Backup JSON
            </button>
          </div>

          {integrityResult && (
            <div className="rounded-lg border border-white/[0.08] bg-[#0B0D12] p-3.5 text-xs space-y-1 font-mono-num">
              <p className={integrityResult.ok ? 'text-[#35C98A]' : 'text-[#F5B94C]'}>
                Status: {integrityResult.ok ? 'ALL CHECKS PASSED' : 'ISSUES FOUND'}
              </p>
              <p className="text-[#9299AA]">
                Chapters: {integrityResult.totalChapters} · Questions: {integrityResult.totalQuestions} · Verified: {integrityResult.verifiedQuestions} · Unverified: {integrityResult.unverifiedQuestions}
              </p>
              <p className="text-[#9299AA]">
                Saved States: {integrityResult.savedUserStates} · Tests: {integrityResult.testAttempts} · Calc Rounds: {integrityResult.calcRounds}
              </p>
              {integrityResult.issues.map((iss, i) => (
                <p key={i} className="text-[#F16C78]">{iss}</p>
              ))}
            </div>
          )}
        </div>

        {/* Development Extraction & Validation Report */}
        <div className="rounded-xl border border-white/[0.08] bg-[#131722] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-[#42B8F5]" />
            <h3 className="font-display text-base font-semibold text-[#F4F5FA]">
              Integrated PDF Extraction Report
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono-num">
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">PDFs Processed</span>
              <span className="text-sm font-bold text-[#F4F5FA]">{extractionReport.totalPdfs}</span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">Pages Processed</span>
              <span className="text-sm font-bold text-[#F4F5FA]">
                {extractionReport.pagesProcessed}/{extractionReport.totalPages}
              </span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">Total Questions</span>
              <span className="text-sm font-bold text-[#8B7CFF]">{extractionReport.totalQuestions}</span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">Class Questions</span>
              <span className="text-sm font-bold text-[#F4F5FA]">{extractionReport.classQuestionCount}</span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">DPP Questions</span>
              <span className="text-sm font-bold text-[#42B8F5]">{extractionReport.dppQuestionCount}</span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">Mock Questions</span>
              <span className="text-sm font-bold text-[#8B7CFF]">
                {extractionReport.mockQuestionCount ?? 0}
              </span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">Images Extracted</span>
              <span className="text-sm font-bold text-[#F4F5FA]">{extractionReport.imagesExtracted}</span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">Keys Matched</span>
              <span className="text-sm font-bold text-[#35C98A]">{extractionReport.answerKeysMatched}</span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">Solutions Matched</span>
              <span className="text-sm font-bold text-[#35C98A]">{extractionReport.solutionsMatched}</span>
            </div>
            <div className="rounded-lg bg-[#0B0D12] p-3 border border-white/[0.06]">
              <span className="text-[#9299AA] block">Duplicates Flagged</span>
              <span className="text-sm font-bold text-[#F5B94C]">{extractionReport.duplicatesDetected}</span>
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto rounded-lg border border-white/[0.06] bg-[#0B0D12] divide-y divide-white/[0.06] text-xs">
            {extractionReport.byChapter.map((c) => (
              <div key={c.chapterId} className="px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[#F4F5FA] truncate">{c.title}</span>
                <span className="font-mono-num text-[#9299AA] shrink-0">
                  {c.classQuestions} Class · {c.dppSheets} DPPs ({c.dppQuestions} Qs)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
