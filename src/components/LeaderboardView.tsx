import React, { useState } from 'react';
import { Trophy, Flame, Award, Globe, Swords, Sparkles, Filter } from 'lucide-react';
import { LeaderboardUser, ExamCategory } from '../types';

interface LeaderboardViewProps {
  users: LeaderboardUser[];
  onChallengeUser: (userName: string, category: string) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  users,
  onChallengeUser,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [timeFilter, setTimeFilter] = useState<'all' | 'monthly' | 'weekly'>('monthly');

  const filteredUsers = users.filter((u) => {
    if (selectedCategory !== 'All' && u.examCategory !== selectedCategory) {
      return false;
    }
    return true;
  });

  const top3 = filteredUsers.slice(0, 3);
  const remaining = filteredUsers.slice(3);

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span>Real-Time Global Rankings</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">Global Student Leaderboard</h1>
        <p className="text-slate-300 text-sm max-w-xl">
          Compete with students worldwide, earn XP points by completing mock tests, keep your daily streaks alive, and rise up the global ranks!
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        {/* Category Selector */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          {['All', 'SAT/ACT', 'JEE/NEET', 'USMLE/Medical', 'Computer Science', 'Law/Bar Exam'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Time Period Filter */}
        <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800 shrink-0">
          {(['all', 'monthly', 'weekly'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setTimeFilter(period)}
              className={`rounded-lg px-3 py-1 text-xs font-bold capitalize transition ${
                timeFilter === period ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {period}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        {top3.map((u, i) => {
          const isGold = u.rank === 1;
          const isSilver = u.rank === 2;

          return (
            <div
              key={u.id}
              className={`relative flex flex-col items-center rounded-3xl border p-6 text-center shadow-xl transition-all hover:scale-[1.02] ${
                isGold
                  ? 'border-amber-500/50 bg-gradient-to-b from-amber-950/40 via-slate-900 to-slate-900 order-first md:order-none'
                  : isSilver
                  ? 'border-slate-400/30 bg-slate-900/90'
                  : 'border-amber-700/30 bg-slate-900/90'
              }`}
            >
              {/* Crown / Rank Badge */}
              <div
                className={`absolute -top-4 rounded-full px-3 py-1 text-xs font-black border shadow-lg ${
                  isGold
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : isSilver
                    ? 'bg-slate-300 text-slate-950 border-white'
                    : 'bg-amber-700 text-white border-amber-600'
                }`}
              >
                Rank #{u.rank}
              </div>

              <img
                src={u.avatar}
                alt={u.name}
                className="h-20 w-20 rounded-2xl border-2 border-amber-400 object-cover shadow-lg mt-2"
              />

              <h3 className="font-extrabold text-white text-base mt-3">{u.name}</h3>
              <p className="text-xs text-indigo-300 font-bold mt-0.5">{u.examCategory}</p>

              <div className="mt-4 flex items-center justify-center gap-3 text-xs font-bold text-slate-300">
                <span className="flex items-center gap-1 text-amber-400">
                  <Flame className="h-3.5 w-3.5" />
                  {u.streakDays}d Streak
                </span>
                <span className="flex items-center gap-1 text-indigo-400">
                  <Award className="h-3.5 w-3.5" />
                  {u.totalXp} XP
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-1 justify-center">
                {u.badges.map((b) => (
                  <span
                    key={b}
                    className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300 border border-slate-700"
                  >
                    {b}
                  </span>
                ))}
              </div>

              <button
                onClick={() => onChallengeUser(u.name, u.examCategory)}
                className="mt-5 flex items-center gap-1.5 rounded-xl bg-indigo-600/20 border border-indigo-500/30 px-4 py-2 text-xs font-bold text-indigo-300 hover:bg-indigo-600 hover:text-white transition w-full justify-center"
              >
                <Swords className="h-3.5 w-3.5 text-indigo-400" />
                <span>Challenge Student</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Leaderboard Table for Remaining Ranks */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl space-y-3">
        <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">
          Student Ranks (4 - {filteredUsers.length})
        </h2>

        <div className="divide-y divide-slate-800">
          {remaining.map((u) => {
            const isSelf = u.name.includes('(You)');

            return (
              <div
                key={u.id}
                className={`flex items-center justify-between py-3.5 px-3 rounded-xl transition ${
                  isSelf ? 'bg-indigo-600/15 border border-indigo-500/40' : 'hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  <span className="w-6 text-center font-black text-slate-400 text-sm">#{u.rank}</span>
                  <img src={u.avatar} alt={u.name} className="h-10 w-10 rounded-xl object-cover border border-slate-700" />
                  <div>
                    <p className="font-bold text-slate-100 text-sm flex items-center gap-2">
                      <span>{u.name}</span>
                      {isSelf && (
                        <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] text-indigo-300">
                          YOU
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-400">
                      {u.examCategory} • Lvl {u.level} • {u.accuracyRate}% Accuracy
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-black text-amber-400">{u.totalXp} XP</p>
                    <span className="text-[11px] text-slate-500">{u.streakDays}d streak</span>
                  </div>
                  <button
                    onClick={() => onChallengeUser(u.name, u.examCategory)}
                    className="hidden sm:flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-300 hover:border-indigo-500 hover:text-white transition"
                  >
                    <Swords className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Duel</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
