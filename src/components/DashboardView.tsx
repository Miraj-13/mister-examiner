import React from 'react';
import {
  Flame,
  Zap,
  CheckCircle2,
  Trophy,
  ArrowRight,
  Brain,
  Sparkles,
  RotateCcw,
  BookOpen,
  Target,
  BarChart2,
  Clock,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UserProfile, TestResult, Quiz } from '../types';

interface DashboardViewProps {
  profile: UserProfile;
  results: TestResult[];
  quizzes: Quiz[];
  onStartQuiz: (quiz: Quiz) => void;
  onSelectTab: (tab: string) => void;
  onClaimDailyReward: () => void;
  onReviewResult: (result: TestResult) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  results,
  quizzes,
  onStartQuiz,
  onSelectTab,
  onClaimDailyReward,
  onReviewResult,
}) => {
  const totalTests = results.length;
  const avgScore =
    totalTests > 0
      ? Math.round(results.reduce((acc, r) => acc + r.scorePercentage, 0) / totalTests)
      : 0;

  const handleClaim = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
    onClaimDailyReward();
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Welcome & Daily Streak Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-r from-slate-900 via-indigo-950/80 to-slate-900 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 h-48 w-48 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
              <Flame className="h-4 w-4 fill-amber-400 text-amber-500" />
              <span>{profile.streakCount} Day Learning Streak Active</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Welcome back, <span className="text-indigo-400">{profile.name}</span>!
            </h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Ready to crush your daily goal? Upload your notes or pick an exam topic to generate a personalized practice mock test!
            </p>
          </div>

          {/* Daily Streak Claim Card */}
          <div className="shrink-0 rounded-2xl border border-slate-700/80 bg-slate-900/90 p-4 shadow-xl text-center md:w-64">
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-amber-400">
              <Zap className="h-4 w-4" />
              <span>Daily Check-in Bonus</span>
            </div>
            <p className="text-2xl font-black text-white mt-1">+50 XP & 20 Coins</p>
            <button
              onClick={handleClaim}
              disabled={profile.claimedToday}
              className={`mt-3 w-full rounded-xl px-4 py-2 text-xs font-bold shadow-md transition ${
                profile.claimedToday
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500 active:scale-95'
              }`}
            >
              {profile.claimedToday ? 'Claimed Today ✓' : 'Claim Daily Reward 🎉'}
            </button>
          </div>
        </div>
      </div>

      {/* Top Level Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Mock Tests Taken</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-2">{totalTests}</p>
          <span className="text-[11px] text-emerald-400 font-medium">Completed Sets</span>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Average Accuracy</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
              <BarChart2 className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-2">{avgScore}%</p>
          <span className="text-[11px] text-slate-400 font-medium">Overall Performance</span>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Streak Fire</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-2">{profile.streakCount} Days</p>
          <span className="text-[11px] text-amber-400 font-medium">Keep it going! 🔥</span>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Global Rank</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <Trophy className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-2">#5</p>
          <span className="text-[11px] text-indigo-400 font-medium">{profile.levelTitle}</span>
        </div>
      </div>

      {/* Recommended Practice Quizzes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">Recommended Practice Sets</h2>
          </div>
          <button
            onClick={() => onSelectTab('generator')}
            className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition"
          >
            <span>Custom Generator</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quizzes.slice(0, 3).map((quiz) => (
            <div
              key={quiz.id}
              className="group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 hover:border-indigo-500/50 hover:bg-slate-900 transition shadow-lg"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 text-[11px] font-bold text-indigo-400 border border-indigo-500/20">
                    {quiz.examCategory}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                      quiz.difficulty === 'Hard'
                        ? 'text-rose-400 bg-rose-500/10'
                        : 'text-amber-400 bg-amber-500/10'
                    }`}
                  >
                    {quiz.difficulty}
                  </span>
                </div>
                <h3 className="font-bold text-slate-100 group-hover:text-indigo-300 transition line-clamp-2">
                  {quiz.quizTitle}
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2">{quiz.summary}</p>
              </div>

              <div className="mt-5 flex items-center justify-between pt-3 border-t border-slate-800/80">
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
                    {quiz.questions.length} Qs
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    {quiz.estimatedTimeMinutes} min
                  </span>
                </div>
                <button
                  onClick={() => onStartQuiz(quiz)}
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-md hover:bg-indigo-500 transition active:scale-95"
                >
                  <span>Start</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent History Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">Recent Test Performance</h2>
          </div>
          <button
            onClick={() => onSelectTab('analytics')}
            className="text-xs font-bold text-indigo-400 hover:underline"
          >
            View Full Analytics →
          </button>
        </div>

        {results.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">
            No mock tests completed yet. Click "AI Quiz Builder" to start your first test!
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {results.slice(0, 5).map((res) => (
              <div
                key={res.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between py-3.5 gap-3 hover:bg-slate-800/30 px-3 rounded-xl transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-200 text-sm">{res.quizTitle}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400 font-semibold">
                      {res.examCategory}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {new Date(res.timestamp).toLocaleDateString()} • {res.correctCount}/{res.totalQuestions} Correct • Time: {Math.round(res.timeSpentSeconds / 60)} min
                  </p>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-auto">
                  <div className="text-right">
                    <p
                      className={`text-lg font-black ${
                        res.scorePercentage >= 80
                          ? 'text-emerald-400'
                          : res.scorePercentage >= 60
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {res.scorePercentage}%
                    </p>
                    <span className="text-[10px] font-bold text-slate-500">
                      +{res.xpEarned} XP
                    </span>
                  </div>
                  <button
                    onClick={() => onReviewResult(res)}
                    className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-indigo-500/50 hover:bg-slate-700 transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Review</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
