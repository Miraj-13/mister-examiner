import React, { useState } from 'react';
import {
  RotateCcw,
  Trash2,
  Play,
  Trophy,
  GraduationCap,
} from 'lucide-react';
import { QuizGeneratorView } from './components/QuizGeneratorView';
import { MockTestView } from './components/MockTestView';
import { TestResultView } from './components/TestResultView';
import { Quiz, TestResult } from './types';
import {
  getStoredQuizzes,
  saveQuiz,
  deleteQuiz,
  getStoredResults,
  saveTestResult,
  getStoredProfile,
  saveProfile,
  resetAllData,
} from './utils/storage';

export default function App() {
  const [quizzes, setQuizzes] = useState<Quiz[]>(getStoredQuizzes());
  const [results, setResults] = useState<TestResult[]>(getStoredResults());
  const [studentName, setStudentName] = useState<string>(() => {
    const profile = getStoredProfile();
    return profile.name && profile.name !== 'Student' ? profile.name : '';
  });

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [latestResult, setLatestResult] = useState<TestResult | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleStudentNameChange = (name: string) => {
    setStudentName(name);
    const profile = getStoredProfile();
    profile.name = name;
    saveProfile(profile);
  };

  const handleQuizGenerated = (newQuiz: Quiz) => {
    saveQuiz(newQuiz);
    setQuizzes(getStoredQuizzes());
    setLatestResult(null);
    setActiveQuiz(newQuiz);
  };

  const handleStartQuiz = (quiz: Quiz) => {
    setLatestResult(null);
    setActiveQuiz(quiz);
  };

  const handleDeleteQuiz = (quizId: string) => {
    const updated = deleteQuiz(quizId);
    setQuizzes(updated);
  };

  const handleCompleteTest = (result: TestResult) => {
    saveTestResult(result);
    setResults(getStoredResults());
    setActiveQuiz(null);
    setLatestResult(result);
  };

  const handleResetAll = () => {
    resetAllData();
    setQuizzes([]);
    setResults([]);
    setStudentName('');
    setActiveQuiz(null);
    setLatestResult(null);
    setConfirmReset(false);
  };

  // Sort completed results for the Leaderboard: highest NTA marks first, then fastest time
  const leaderboardEntries = [...results].sort((a, b) => {
    const marksA =
      a.marksObtained !== undefined ? a.marksObtained : a.correctCount * 4 - a.incorrectCount;
    const marksB =
      b.marksObtained !== undefined ? b.marksObtained : b.correctCount * 4 - b.incorrectCount;
    if (marksB !== marksA) return marksB - marksA;
    return a.timeSpentSeconds - b.timeSpentSeconds;
  });

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header: Mister Examiner in Titanium Grey & Champagne Gold */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <div
            onClick={() => {
              setActiveQuiz(null);
              setLatestResult(null);
            }}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-700 text-amber-400 shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg sm:text-xl font-bold tracking-tight text-zinc-100">
                Mister <span className="text-amber-400">Examiner</span>
              </span>
              <p className="text-xs text-zinc-400 hidden sm:flex items-center gap-1.5">
                <span>Official NTA Pattern Portal</span>
                <span aria-hidden="true">·</span>
                <span className="text-zinc-300 font-medium">+4 / -1 Marking</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {(activeQuiz || latestResult) && (
              <button
                type="button"
                onClick={() => {
                  setActiveQuiz(null);
                  setLatestResult(null);
                }}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
              >
                Home
              </button>
            )}

            {/* Reset All Data Button */}
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 hover:border-zinc-700 hover:text-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-300 transition cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
                <span>Reset All Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs">
                <span className="text-zinc-300 font-semibold">Reset all?</span>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="rounded-lg bg-rose-600 px-2.5 py-0.5 font-bold text-white hover:bg-rose-500 cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-zinc-800 px-2.5 py-0.5 font-semibold text-zinc-300 hover:bg-zinc-700 cursor-pointer"
                >
                  No
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
        {activeQuiz ? (
          <MockTestView
            quiz={activeQuiz}
            studentName={studentName || 'Candidate'}
            onCompleteTest={handleCompleteTest}
            onCancelTest={() => setActiveQuiz(null)}
          />
        ) : latestResult ? (
          (() => {
            const matchedQuiz = quizzes.find((q) => q.id === latestResult.quizId);
            return (
              <TestResultView
                result={latestResult}
                quiz={matchedQuiz}
                onRetakeTest={() => {
                  if (matchedQuiz) handleStartQuiz(matchedQuiz);
                }}
                onBackToDashboard={() => setLatestResult(null)}
              />
            );
          })()
        ) : (
          <div className="space-y-8">
            {/* 01. Upload Question PDF & Start Mock Test */}
            <QuizGeneratorView
              studentName={studentName}
              onChangeStudentName={handleStudentNameChange}
              onQuizGenerated={handleQuizGenerated}
            />

            {/* 02. Live Leaderboard */}
            <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-6 sm:p-8 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-zinc-100 tracking-tight">
                    02. Live Leaderboard ({leaderboardEntries.length})
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Ranked by NTA Marks (+4 Right / -1 Wrong) and completion speed
                  </p>
                </div>
                <Trophy className="h-5 w-5 text-amber-400 shrink-0" />
              </div>

              {leaderboardEntries.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-zinc-800 rounded-xl space-y-1">
                  <p className="text-xs font-semibold text-zinc-300">
                    No scores on the Leaderboard yet
                  </p>
                  <p className="text-xs text-zinc-500">
                    Complete a mock test above and your NTA score will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {leaderboardEntries.map((entry, idx) => {
                    const rank = idx + 1;
                    const marks =
                      entry.marksObtained !== undefined
                        ? entry.marksObtained
                        : entry.correctCount * 4 - entry.incorrectCount;
                    const maxMarks =
                      entry.maxMarks !== undefined
                        ? entry.maxMarks
                        : entry.totalQuestions * 4;

                    return (
                      <div
                        key={entry.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 transition ${
                          rank === 1
                            ? 'border-amber-500/40 bg-zinc-950'
                            : 'border-zinc-800 bg-zinc-950/70'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                              rank === 1
                                ? 'bg-amber-500 text-zinc-950'
                                : rank === 2
                                ? 'bg-zinc-300 text-zinc-950'
                                : rank === 3
                                ? 'bg-amber-700 text-zinc-100'
                                : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
                            }`}
                          >
                            #{rank}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 text-sm">
                              <span className="font-bold text-zinc-100">
                                {entry.studentName || 'Candidate'}
                              </span>
                              <span className="text-zinc-600" aria-hidden="true">·</span>
                              <span className="text-xs text-zinc-400">
                                {entry.quizTitle}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-0.5 flex flex-wrap items-center gap-2 tabular-nums">
                              <span className="text-emerald-400 font-medium">
                                Right: {entry.correctCount} (+{entry.correctCount * 4})
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-rose-400 font-medium">
                                Wrong: {entry.incorrectCount} (-{entry.incorrectCount})
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {Math.floor(entry.timeSpentSeconds / 60)}m {entry.timeSpentSeconds % 60}s
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3.5 self-end sm:self-auto">
                          <div className="text-right tabular-nums">
                            <p className="text-base font-bold text-zinc-100">
                              {marks} <span className="text-xs font-normal text-zinc-500">/ {maxMarks}</span>
                            </p>
                            <span className="text-[11px] font-medium text-amber-400">
                              NTA Marks
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setLatestResult(entry)}
                            className="rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition cursor-pointer"
                          >
                            Scorecard
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 03. Saved Question PDFs */}
            <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-6 sm:p-8 space-y-5 shadow-2xl">
              <div className="border-b border-zinc-800 pb-4">
                <h2 className="text-xl font-bold text-zinc-100 tracking-tight">
                  03. Saved Question PDFs ({quizzes.length})
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Retake any uploaded PDF mock test with shuffled question order
                </p>
              </div>

              {quizzes.length === 0 ? (
                <p className="text-xs text-zinc-400 py-6 text-center border border-dashed border-zinc-800 rounded-xl">
                  No uploaded PDFs yet. Upload your question PDF above to start a mock test.
                </p>
              ) : (
                <div className="space-y-3">
                  {quizzes.map((quiz) => (
                    <div
                      key={quiz.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4"
                    >
                      <div>
                        <h3 className="font-bold text-zinc-100 text-sm">{quiz.quizTitle}</h3>
                        <p className="text-xs text-zinc-400 flex flex-wrap items-center gap-1.5 mt-1 tabular-nums">
                          <span>{quiz.questions.length} Questions</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-400 font-medium">
                            {quiz.difficulty || 'Medium'} Difficulty
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Max Marks: {quiz.questions.length * 4}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={() => handleStartQuiz(quiz)}
                          className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 transition cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5 fill-zinc-950" />
                          <span>Start NTA Test</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuiz(quiz.id)}
                          className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:text-rose-400 transition cursor-pointer"
                          title="Delete Test"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
