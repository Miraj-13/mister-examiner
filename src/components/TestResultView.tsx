import React, { useEffect } from 'react';
import {
  RotateCcw,
  Home,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { TestResult, Quiz } from '../types';
import { MathText } from './MathText';

interface TestResultViewProps {
  result: TestResult;
  quiz?: Quiz;
  onRetakeTest: () => void;
  onBackToDashboard: () => void;
}

export const TestResultView: React.FC<TestResultViewProps> = ({
  result,
  quiz,
  onRetakeTest,
  onBackToDashboard,
}) => {
  useEffect(() => {
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.6 },
    });
  }, []);

  const marksObtained =
    result.marksObtained !== undefined
      ? result.marksObtained
      : result.correctCount * 4 - result.incorrectCount;
  const maxMarks =
    result.maxMarks !== undefined ? result.maxMarks : result.totalQuestions * 4;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* NTA Score Card */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8 text-center space-y-6 shadow-2xl">
        <div>
          <p className="text-xs font-semibold text-amber-400">
            Official NTA Scorecard · Added to Leaderboard
          </p>
          <h1 className="text-2xl font-bold text-zinc-100 mt-1.5">{result.quizTitle}</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Candidate: <strong className="text-zinc-200">{result.studentName || 'Candidate'}</strong>
          </p>
        </div>

        {/* Big NTA Marks Circle */}
        <div className="inline-flex h-32 w-32 flex-col items-center justify-center rounded-full border-2 border-amber-500/50 bg-zinc-950 shadow-inner tabular-nums">
          <span className="text-3xl font-extrabold text-zinc-100">
            {marksObtained} <span className="text-base font-semibold text-zinc-500">/ {maxMarks}</span>
          </span>
          <span className="text-[11px] font-semibold text-amber-400 mt-0.5">
            NTA Marks
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center pt-1 tabular-nums">
          <div className="rounded-xl bg-zinc-950 p-3.5 border border-zinc-800">
            <p className="text-lg font-bold text-zinc-100">
              {result.correctCount} <span className="text-xs text-emerald-400">(+{result.correctCount * 4})</span>
            </p>
            <span className="text-xs text-zinc-400">Right (+4)</span>
          </div>
          <div className="rounded-xl bg-zinc-950 p-3.5 border border-zinc-800">
            <p className="text-lg font-bold text-zinc-100">
              {result.incorrectCount} <span className="text-xs text-rose-400">(-{result.incorrectCount})</span>
            </p>
            <span className="text-xs text-zinc-400">Wrong (-1)</span>
          </div>
          <div className="rounded-xl bg-zinc-950 p-3.5 border border-zinc-800">
            <p className="text-lg font-bold text-zinc-100">{result.unattemptedCount}</p>
            <span className="text-xs text-zinc-400">Unattempted (0)</span>
          </div>
          <div className="rounded-xl bg-zinc-950 p-3.5 border border-zinc-800">
            <p className="text-lg font-bold text-zinc-100">
              {Math.floor(result.timeSpentSeconds / 60)}m {result.timeSpentSeconds % 60}s
            </p>
            <span className="text-xs text-zinc-400">Time Taken</span>
          </div>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          {quiz && (
            <button
              type="button"
              onClick={onRetakeTest}
              className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 px-5 py-2.5 text-xs font-semibold text-zinc-100 transition cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-amber-400" />
              <span>Retake Mock Test</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToDashboard}
            className="flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2.5 text-xs font-bold text-zinc-950 transition cursor-pointer"
          >
            <Home className="h-4 w-4" />
            <span>View Leaderboard & Home</span>
          </button>
        </div>
      </div>

      {/* Answer Review with NTA Marks per Question */}
      {quiz ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 space-y-5 shadow-2xl">
          <h2 className="text-base font-bold text-zinc-100 border-b border-zinc-800 pb-3">
            NTA Answer Key & Review ({quiz.questions.length} Questions)
          </h2>

          <div className="space-y-4 divide-y divide-zinc-800">
            {quiz.questions.map((q, idx) => {
              const userChoice = result.userAnswers[q.id];
              const isUnattempted = userChoice === undefined;
              const isCorrect = userChoice === q.correctAnswerIndex;
              const selectedText = !isUnattempted ? q.options[userChoice] : 'Unattempted';
              const correctText = q.options[q.correctAnswerIndex];

              return (
                <div key={q.id} className="pt-4 first:pt-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-zinc-100">
                      {idx + 1}. <MathText text={q.question} />
                    </p>
                    <div className="shrink-0 flex items-center gap-2 text-xs tabular-nums">
                      <span className="font-mono text-[11px] text-amber-400/90">
                        PDF {q.pdfQuestionNumber || `Q.${idx + 1}`}
                      </span>
                      <span className="text-zinc-600" aria-hidden="true">·</span>
                      <span
                        className={`font-bold ${
                          isCorrect
                            ? 'text-emerald-400'
                            : isUnattempted
                            ? 'text-zinc-500'
                            : 'text-rose-400'
                        }`}
                      >
                        {isCorrect ? '+4 Marks' : isUnattempted ? '0 Marks' : '-1 Mark'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div
                      className={`rounded-xl p-3 border ${
                        isCorrect
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          : isUnattempted
                          ? 'border-zinc-800 bg-zinc-950 text-zinc-400'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                      }`}
                    >
                      <span className="block text-[11px] text-zinc-400 font-semibold mb-0.5">
                        Candidate Answer
                      </span>
                      <span>
                        <MathText text={selectedText} />
                      </span>
                    </div>
                    <div className="rounded-xl p-3 border border-emerald-500/30 bg-emerald-500/10 text-emerald-200">
                      <span className="block text-[11px] text-zinc-400 font-semibold mb-0.5">
                        Correct Answer
                      </span>
                      <span>
                        <MathText text={correctText} />
                      </span>
                    </div>
                  </div>

                  {q.explanation && (
                    <p className="text-xs text-zinc-400 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                      <strong className="text-zinc-300">Explanation: </strong>
                      <MathText text={q.explanation} />
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-center text-xs text-zinc-400 shadow-2xl">
          This saved PDF test was deleted from Saved Question PDFs, so full answer review and retake are unavailable.
        </div>
      )}
    </div>
  );
};
