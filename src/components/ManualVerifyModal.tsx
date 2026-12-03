import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { OptionLetter, QuestionRecord, VerificationStatus } from '../types/domain';
import { QuestionImageViewer } from './QuestionImageViewer';

export interface ManualVerifyPayload {
  questionType: QuestionRecord['questionType'];
  correctOption: OptionLetter | null;
  numericAnswer: number | null;
  answerUnit: string | null;
  solutionText: string;
  verificationStatus: VerificationStatus;
  userNotes: string;
}

interface ManualVerifyModalProps {
  question: QuestionRecord;
  onClose: () => void;
  onSave: (questionId: string, payload: ManualVerifyPayload) => Promise<void>;
}

export const ManualVerifyModal: React.FC<ManualVerifyModalProps> = ({
  question,
  onClose,
  onSave,
}) => {
  const initialMode: 'mcq' | 'numerical' =
    question.questionType === 'numerical' ||
    (question.numericAnswer !== undefined && question.numericAnswer !== null && !question.correctOption)
      ? 'numerical'
      : 'mcq';

  const [answerMode, setAnswerMode] = useState<'mcq' | 'numerical'>(initialMode);
  const [selectedOption, setSelectedOption] = useState<OptionLetter | ''>(
    question.correctOption ?? ''
  );
  const [numericInput, setNumericInput] = useState<string>(
    question.numericAnswer !== undefined && question.numericAnswer !== null
      ? String(question.numericAnswer)
      : ''
  );
  const [answerUnit, setAnswerUnit] = useState<string>(question.answerUnit ?? '');
  const [solutionText, setSolutionText] = useState(question.solutionText ?? '');
  const [userNotes, setUserNotes] = useState(question.userNotes ?? '');
  const [saving, setSaving] = useState(false);

  const parsedNum = numericInput.trim() !== '' ? Number(numericInput.trim()) : null;
  const hasValidNum = parsedNum !== null && Number.isFinite(parsedNum);
  const hasValidKey = answerMode === 'mcq' ? selectedOption !== '' : hasValidNum;

  const handleSave = async (markVerified: boolean) => {
    setSaving(true);
    try {
      const opt = answerMode === 'mcq' && selectedOption !== '' ? selectedOption : null;
      const numVal = answerMode === 'numerical' && hasValidNum ? parsedNum : null;
      const status: VerificationStatus =
        markVerified && ((answerMode === 'mcq' && opt) || (answerMode === 'numerical' && numVal !== null))
          ? 'VERIFIED'
          : 'UNVERIFIED';

      await onSave(question.id, {
        questionType: answerMode,
        correctOption: opt,
        numericAnswer: numVal,
        answerUnit: answerMode === 'numerical' && answerUnit.trim() ? answerUnit.trim() : null,
        solutionText,
        verificationStatus: status,
        userNotes,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-xl border border-white/[0.1] bg-[#131722] overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div>
            <h3 className="text-base font-semibold text-[#F4F5FA]">
              Verify Answer Key & Solution · {question.originalQuestionNumber}
            </h3>
            <p className="text-xs text-[#9299AA] mt-0.5">
              {question.chapterTitle} · {question.sourceKind === 'class_question' ? 'Class Questions' : question.dppTitle} · Pages {question.sourcePageNumbers.join(', ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9299AA] hover:bg-white/[0.06] hover:text-[#F4F5FA] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7">
            <QuestionImageViewer
              imageUrls={question.imageUrls}
              altPrefix={`${question.chapterTitle} ${question.originalQuestionNumber}`}
              compact
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-2">
                Question Answer Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAnswerMode('mcq')}
                  className={`rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    answerMode === 'mcq'
                      ? 'border-[#8B7CFF] bg-[#8B7CFF]/20 text-[#F4F5FA]'
                      : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                  }`}
                >
                  MCQ (A / B / C / D)
                </button>
                <button
                  type="button"
                  onClick={() => setAnswerMode('numerical')}
                  className={`rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    answerMode === 'numerical'
                      ? 'border-[#42B8F5] bg-[#42B8F5]/20 text-[#F4F5FA]'
                      : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                  }`}
                >
                  Numerical Value
                </button>
              </div>
            </div>

            {answerMode === 'mcq' ? (
              <div>
                <label className="block text-xs font-medium text-[#9299AA] mb-2">
                  Correct Option Mapping
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {(['A', 'B', 'C', 'D'] as OptionLetter[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedOption(opt)}
                      className={`rounded-lg border py-2 text-sm font-semibold transition-colors cursor-pointer ${
                        selectedOption === opt
                          ? 'border-[#8B7CFF] bg-[#8B7CFF]/20 text-[#F4F5FA]'
                          : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedOption('')}
                    className={`rounded-lg border py-2 text-xs font-medium transition-colors cursor-pointer ${
                      selectedOption === ''
                        ? 'border-[#F5B94C] bg-[#F5B94C]/15 text-[#F5B94C]'
                        : 'border-white/[0.08] bg-[#191F2D] text-[#9299AA] hover:text-[#F4F5FA]'
                    }`}
                  >
                    None
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-[#9299AA] mb-1.5">
                    Numeric Answer
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={numericInput}
                    onChange={(e) => setNumericInput(e.target.value)}
                    placeholder="e.g. 24 or 8.4"
                    className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 font-mono-num text-sm text-[#F4F5FA] placeholder-[#9299AA]/50 focus:border-[#42B8F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9299AA] mb-1.5">
                    Unit (opt.)
                  </label>
                  <input
                    type="text"
                    value={answerUnit}
                    onChange={(e) => setAnswerUnit(e.target.value)}
                    placeholder="g, kg..."
                    className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] placeholder-[#9299AA]/50 focus:border-[#42B8F5] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {question.rawAnswerKey && (
              <p className="text-xs text-[#9299AA]">
                PDF raw key detected:{' '}
                <span className="font-mono-num text-[#F4F5FA]">{question.rawAnswerKey}</span>
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1.5">
                Verified Solution / Explanation
              </label>
              <textarea
                rows={4}
                value={solutionText}
                onChange={(e) => setSolutionText(e.target.value)}
                placeholder="Enter step-by-step solution or note from class..."
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] placeholder-[#9299AA]/50 focus:border-[#8B7CFF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9299AA] mb-1.5">
                Personal Revision Note
              </label>
              <textarea
                rows={2}
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                placeholder="Common trap, formula reminder, or mistake note..."
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5FA] placeholder-[#9299AA]/50 focus:border-[#8B7CFF] focus:outline-none"
              />
            </div>

            {!hasValidKey && (
              <div className="flex items-start gap-2 rounded-lg border border-[#F5B94C]/30 bg-[#F5B94C]/10 p-3 text-xs text-[#F5B94C]">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Questions without a valid answer remain UNVERIFIED and are excluded from scored CBT tests.</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.08] px-5 py-3.5 bg-[#0B0D12]/60">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/[0.08] px-4 py-2 text-xs font-medium text-[#9299AA] hover:text-[#F4F5FA] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="rounded-lg border border-white/[0.1] bg-[#191F2D] px-4 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] cursor-pointer"
          >
            Save as Unverified
          </button>
          <button
            type="button"
            disabled={saving || !hasValidKey}
            onClick={() => handleSave(true)}
            className="flex items-center gap-1.5 rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#9D90FF] disabled:opacity-40 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            Save & Mark Verified
          </button>
        </div>
      </div>
    </div>
  );
};
