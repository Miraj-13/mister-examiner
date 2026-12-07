import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  X,
  Eraser,
  Shuffle,
} from 'lucide-react';
import { Quiz, Question, TestResult } from '../types';
import { MathText } from './MathText';

interface MockTestViewProps {
  quiz: Quiz;
  studentName: string;
  onCompleteTest: (result: TestResult) => void;
  onCancelTest: () => void;
}

function shuffleArray<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const MockTestView: React.FC<MockTestViewProps> = ({
  quiz,
  studentName,
  onCompleteTest,
  onCancelTest,
}) => {
  const [questions, setQuestions] = useState<Question[]>(() => shuffleArray(quiz.questions));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
  const [startTime] = useState(Date.now());

  const totalSecondsAllocated = Math.max(60, questions.length * 60);
  const [secondsRemaining, setSecondsRemaining] = useState(totalSecondsAllocated);
  const hasSubmittedRef = useRef(false);

  const currentQ = questions[currentIndex];

  const handleShuffleOrder = () => {
    setQuestions((prev) => shuffleArray(prev));
    setCurrentIndex(0);
  };

  const handleSelectOption = (optionIndex: number) => {
    setUserAnswers((prev) => ({
      ...prev,
      [currentQ.id]: optionIndex,
    }));
  };

  const handleClearResponse = () => {
    setUserAnswers((prev) => {
      const updated = { ...prev };
      delete updated[currentQ.id];
      return updated;
    });
  };

  const toggleFlag = () => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [currentQ.id]: !prev[currentQ.id],
    }));
  };

  const handleSubmitTest = () => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;

    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;

    const subjectBreakdown: Record<string, { total: number; correct: number }> = {};

    questions.forEach((q) => {
      const tag = q.subjectTag || 'Uploaded PDF';
      if (!subjectBreakdown[tag]) {
        subjectBreakdown[tag] = { total: 0, correct: 0 };
      }
      subjectBreakdown[tag].total += 1;

      const userChoice = userAnswers[q.id];
      if (userChoice === undefined) {
        unattemptedCount += 1;
      } else if (userChoice === q.correctAnswerIndex) {
        correctCount += 1;
        subjectBreakdown[tag].correct += 1;
      } else {
        incorrectCount += 1;
      }
    });

    // NTA Marking System: +4 for Right, -1 for Wrong, 0 for Unattempted
    const marksObtained = correctCount * 4 - incorrectCount * 1;
    const maxMarks = questions.length * 4;
    const scorePercentage = Math.max(0, Math.round((marksObtained / maxMarks) * 100));

    const result: TestResult = {
      id: `res-${Date.now()}`,
      studentName: studentName.trim() || 'Candidate',
      quizId: quiz.id,
      quizTitle: quiz.quizTitle,
      examCategory: quiz.examCategory,
      marksObtained,
      maxMarks,
      scorePercentage,
      totalQuestions: questions.length,
      correctCount,
      incorrectCount,
      unattemptedCount,
      timeSpentSeconds,
      timestamp: new Date().toISOString(),
      userAnswers,
      subjectBreakdown,
      xpEarned: Math.max(0, marksObtained * 5),
      tokensEarned: correctCount * 2,
    };

    onCompleteTest(result);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (secondsRemaining === 0) {
      handleSubmitTest();
    }
  }, [secondsRemaining]);

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const pdfQLabel = currentQ.pdfQuestionNumber || `Q.${currentIndex + 1}`;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top NTA Exam Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onCancelTest}
            className="flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-zinc-100 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Exit</span>
          </button>
          <div>
            <h1 className="text-sm sm:text-base font-bold text-zinc-100 line-clamp-1">
              {quiz.quizTitle}
            </h1>
            <p className="text-xs text-zinc-400 flex flex-wrap items-center gap-1.5 mt-0.5">
              <span>Candidate: <strong className="text-zinc-200">{studentName || 'Candidate'}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Difficulty: <strong className="text-amber-400">{quiz.difficulty || 'Medium'}</strong></span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Max Marks: {questions.length * 4}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleShuffleOrder}
            className="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 hover:bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-300 transition cursor-pointer"
            title="Shuffle Question Order"
          >
            <Shuffle className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Shuffle</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-xs font-bold text-amber-400 tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            <span>
              {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSubmitTest}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 shadow transition cursor-pointer"
          >
            <CheckCircle className="h-4 w-4" />
            <span>Submit Test</span>
          </button>
        </div>
      </div>

      {/* Question Area + NTA Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 space-y-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3.5">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="font-bold text-zinc-100 tabular-nums">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400 font-semibold">+4 Right</span>
              <span aria-hidden="true">·</span>
              <span className="text-rose-400 font-semibold">-1 Wrong</span>
            </div>

            <div className="flex items-center gap-2">
              {userAnswers[currentQ.id] !== undefined && (
                <button
                  type="button"
                  onClick={handleClearResponse}
                  className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:text-rose-300 transition cursor-pointer"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Clear Response</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleFlag}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  flaggedQuestions[currentQ.id]
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                <span>{flaggedQuestions[currentQ.id] ? 'Marked' : 'Mark Review'}</span>
              </button>
            </div>
          </div>

          {/* Question Box with Small PDF Question Number in Top-Right Corner */}
          <div className="relative rounded-xl border border-zinc-800 bg-zinc-950/80 p-5 pt-11">
            <div className="absolute top-2.5 right-3 flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-mono font-bold text-amber-400 tabular-nums shadow-sm">
              <span>PDF Q.No: {pdfQLabel}</span>
            </div>
            <p className="text-base sm:text-lg font-semibold text-zinc-100 leading-relaxed whitespace-pre-line">
              <MathText text={currentQ.question} />
            </p>
          </div>

          <div className="space-y-3">
            {currentQ.options.map((option, idx) => {
              const isSelected = userAnswers[currentQ.id] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectOption(idx)}
                  className={`flex w-full items-center gap-3.5 rounded-xl border p-4 text-left text-sm font-medium transition cursor-pointer ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/10 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      isSelected ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1 whitespace-pre-line">
                    <MathText text={option} />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom Prev / Next */}
          <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-semibold text-zinc-300 disabled:opacity-40 hover:bg-zinc-800 transition cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => prev + 1)}
                className="flex items-center gap-1.5 rounded-xl bg-zinc-200 hover:bg-white px-5 py-2 text-xs font-bold text-zinc-950 transition cursor-pointer"
              >
                <span>Save & Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitTest}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2 text-xs font-bold text-zinc-950 transition cursor-pointer"
              >
                <CheckCircle className="h-4 w-4" />
                <span>Finish & Submit</span>
              </button>
            )}
          </div>
        </div>

        {/* NTA Question Palette */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-4 h-fit">
          <div>
            <h3 className="text-xs font-bold text-zinc-200">Question Palette</h3>
            <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
              Answered: {Object.keys(userAnswers).length} / {questions.length}
            </p>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-4 gap-2">
            {questions.map((q, idx) => {
              const isAnswered = userAnswers[q.id] !== undefined;
              const isFlagged = flaggedQuestions[q.id];
              const isCurrent = idx === currentIndex;

              let style = 'bg-zinc-950 text-zinc-400 border-zinc-800';
              if (isCurrent) {
                style = 'ring-2 ring-amber-500 bg-zinc-800 text-zinc-100';
              } else if (isFlagged) {
                style = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
              } else if (isAnswered) {
                style = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  title={`PDF ${q.pdfQuestionNumber || `Q.${idx + 1}`}`}
                  className={`flex flex-col h-11 w-full items-center justify-center rounded-xl border tabular-nums transition cursor-pointer ${style}`}
                >
                  <span className="text-xs font-bold leading-none">{idx + 1}</span>
                  <span className="text-[9px] font-mono text-amber-400/90 mt-0.5 leading-none">
                    {q.pdfQuestionNumber || `Q.${idx + 1}`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-zinc-800 pt-3 space-y-1.5 text-[11px] text-zinc-400 tabular-nums">
            <div className="flex items-center justify-between">
              <span>Right Answer:</span>
              <span className="font-semibold text-emerald-400">+4 Marks</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Wrong Answer:</span>
              <span className="font-semibold text-rose-400">-1 Mark</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Unattempted:</span>
              <span className="font-semibold text-zinc-300">0 Marks</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
