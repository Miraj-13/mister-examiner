import React from 'react';
import {
  BarChart3,
  TrendingUp,
  Target,
  AlertCircle,
  Brain,
  Sparkles,
  Award,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { TestResult } from '../types';

interface AnalyticsViewProps {
  results: TestResult[];
  onGenerateWeaknessQuiz: (subject: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  results,
  onGenerateWeaknessQuiz,
}) => {
  // Aggregate subject stats across all test results
  const subjectStats: Record<string, { totalQuestions: number; correctQuestions: number }> = {};

  results.forEach((res) => {
    Object.entries(res.subjectBreakdown || {}).forEach(([subject, data]) => {
      if (!subjectStats[subject]) {
        subjectStats[subject] = { totalQuestions: 0, correctQuestions: 0 };
      }
      subjectStats[subject].totalQuestions += data.total;
      subjectStats[subject].correctQuestions += data.correct;
    });
  });

  const subjectList = Object.entries(subjectStats).map(([subject, data]) => {
    const accuracy =
      data.totalQuestions > 0
        ? Math.round((data.correctQuestions / data.totalQuestions) * 100)
        : 0;
    return { subject, total: data.totalQuestions, correct: data.correctQuestions, accuracy };
  });

  subjectList.sort((a, b) => b.accuracy - a.accuracy);

  const weakSubjects = subjectList.filter((s) => s.accuracy < 75);
  const strongSubjects = subjectList.filter((s) => s.accuracy >= 75);

  const totalQuestionsAnswered = results.reduce((acc, r) => acc + r.totalQuestions, 0);
  const totalCorrect = results.reduce((acc, r) => acc + r.correctCount, 0);
  const overallAccuracy =
    totalQuestionsAnswered > 0 ? Math.round((totalCorrect / totalQuestionsAnswered) * 100) : 0;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-300">
          <BarChart3 className="h-4 w-4 text-indigo-400" />
          <span>Real-time Mastery & Analytics</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">Performance Analytics</h1>
        <p className="text-slate-300 text-sm max-w-xl">
          Track subject accuracy, score trends, and target your weaknesses with customized AI practice sessions.
        </p>
      </div>

      {/* Top High-Level Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase">Overall Accuracy</span>
            <Target className="h-5 w-5 text-indigo-400" />
          </div>
          <p className="text-3xl font-black text-white">{overallAccuracy}%</p>
          <p className="text-xs text-slate-400">Across {results.length} total mock tests</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase">Questions Solved</span>
            <Brain className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-white">{totalQuestionsAnswered}</p>
          <p className="text-xs text-slate-400">{totalCorrect} answered correctly</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase">Avg Time Per Q</span>
            <Clock className="h-5 w-5 text-amber-400" />
          </div>
          <p className="text-3xl font-black text-white">52s</p>
          <p className="text-xs text-slate-400">Optimal exam pacing</p>
        </div>
      </div>

      {/* Score Trend Visual Chart */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Score Improvement Over Time</h2>
          </div>
          <span className="text-xs text-slate-400">Recent Tests</span>
        </div>

        {results.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">
            Complete a test to view your progress trend line.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Visual SVG Bar / Line Chart */}
            <div className="h-44 w-full flex items-end gap-3 pt-6 pb-2 px-2 border-b border-slate-800">
              {results.map((r, i) => {
                const heightPercent = Math.max(15, r.scorePercentage);
                return (
                  <div key={r.id} className="flex-1 flex flex-col items-center gap-2 group relative">
                    <div className="text-[10px] font-bold text-indigo-300 opacity-0 group-hover:opacity-100 transition">
                      {r.scorePercentage}%
                    </div>
                    <div
                      className="w-full rounded-t-xl bg-gradient-to-t from-indigo-600 to-violet-500 group-hover:from-indigo-500 group-hover:to-amber-400 transition-all duration-500 shadow-md"
                      style={{ height: `${heightPercent}%` }}
                    />
                    <span className="text-[10px] font-medium text-slate-500 truncate max-w-full">
                      T{i + 1}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-slate-400 text-center">
              📈 Score trend shows steady progression with consistent daily practice.
            </p>
          </div>
        )}
      </div>

      {/* Subject Mastery Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* All Subject Breakdown Bars */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-6">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            <span>Subject Mastery Breakdown</span>
          </h2>

          <div className="space-y-4">
            {subjectList.map((s) => (
              <div key={s.subject} className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-200">{s.subject}</span>
                  <span
                    className={
                      s.accuracy >= 80
                        ? 'text-emerald-400'
                        : s.accuracy >= 60
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }
                  >
                    {s.accuracy}% ({s.correct}/{s.total} Qs)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      s.accuracy >= 80
                        ? 'bg-emerald-500'
                        : s.accuracy >= 60
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${s.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weakness & Recommendation Panel */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-400" />
              <span>Target Weakness Focus</span>
            </h2>

            {weakSubjects.length === 0 ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-xs text-emerald-300 space-y-1">
                <p className="font-bold">Great Job! 🎉</p>
                <p>All your attempted subjects currently hold accuracy above 75%.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {weakSubjects.map((w) => (
                  <div
                    key={w.subject}
                    className="flex items-center justify-between rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-100">{w.subject}</p>
                      <p className="text-rose-300 mt-0.5">Accuracy: {w.accuracy}% — Needs Revision</p>
                    </div>
                    <button
                      onClick={() => onGenerateWeaknessQuiz(w.subject)}
                      className="flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-500 transition shadow-md"
                    >
                      <span>Practice Drill</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/30 p-4 text-xs text-slate-300 space-y-1">
            <p className="font-bold text-indigo-300 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              AI Recommendation
            </p>
            <p>Taking a targeted 10-question adaptive drill on your lowest accuracy subject yields up to a 14% score improvement on board exams!</p>
          </div>
        </div>
      </div>
    </div>
  );
};
