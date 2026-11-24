import React from 'react';
import { Flame, Coins, Bell, Moon, Sun, Shield, Award, Sparkles } from 'lucide-react';
import { UserProfile } from '../types';

interface HeaderProps {
  profile: UserProfile;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenNotifications: () => void;
  onOpenRewards: () => void;
  onSelectTab: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  darkMode,
  onToggleDarkMode,
  onOpenNotifications,
  onOpenRewards,
  onSelectTab,
}) => {
  const nextLevelXp = profile.level * 500;
  const currentLevelBaseXp = (profile.level - 1) * 500;
  const progressPercent = Math.min(
    100,
    Math.max(0, ((profile.xp - currentLevelBaseXp) / 500) * 100)
  );

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl transition-colors dark:border-slate-800 dark:bg-slate-950/90 light:bg-white/90 light:border-slate-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => onSelectTab('dashboard')}>
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-amber-500 p-0.5 shadow-lg shadow-indigo-500/20">
            <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-slate-950">
              <Sparkles className="h-5 w-5 text-indigo-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-white dark:text-white light:text-slate-900">
                Prep<span className="text-indigo-400">Pulse</span>
              </span>
              <span className="rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-indigo-400 border border-indigo-500/20 uppercase">
                AI Pro
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-400 hidden sm:block">
              Smart AI Mock Test & Practice Engine
            </p>
          </div>
        </div>

        {/* Center/Right Status Widgets */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Level & XP Widget */}
          <div
            onClick={() => onSelectTab('rewards')}
            className="hidden md:flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-1.5 cursor-pointer hover:border-indigo-500/40 transition"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Award className="h-4 w-4" />
            </div>
            <div className="text-left">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-200">
                <span>Lvl {profile.level}</span>
                <span className="text-[10px] font-normal text-slate-400">
                  {profile.xp} / {nextLevelXp} XP
                </span>
              </div>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-indigo-500 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Daily Streak Flame Counter */}
          <button
            onClick={onOpenRewards}
            className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-400 hover:bg-amber-500/20 transition shadow-sm"
            title="Daily Study Streak"
          >
            <Flame className="h-4 w-4 fill-amber-400 text-amber-500 animate-pulse" />
            <span>{profile.streakCount}d Streak</span>
          </button>

          {/* Token Coins Counter */}
          <button
            onClick={onOpenRewards}
            className="flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20 transition shadow-sm"
            title="PrepCoins Tokens"
          >
            <Coins className="h-4 w-4 text-amber-400" />
            <span>{profile.tokens}</span>
          </button>

          {/* Push Notification Trigger */}
          <button
            onClick={onOpenNotifications}
            className="relative rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-300 hover:border-slate-700 hover:text-white transition"
            title="Notification Settings & Reminders"
          >
            <Bell className="h-4 w-4" />
            {profile.notificationEnabled && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-2 ring-slate-950" />
            )}
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={onToggleDarkMode}
            className="rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-300 hover:border-slate-700 hover:text-white transition"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </button>

          {/* User Avatar */}
          <div className="relative pl-1">
            <img
              src={profile.avatar}
              alt={profile.name}
              className="h-9 w-9 rounded-xl border border-indigo-500/40 object-cover shadow-sm ring-2 ring-indigo-500/20"
            />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-slate-950">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
