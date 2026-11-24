import React from 'react';
import {
  Flame,
  Gift,
  Coins,
  Award,
  Zap,
  Sparkles,
  Palette,
  Shield,
  CheckCircle2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UserProfile } from '../types';

interface RewardsViewProps {
  profile: UserProfile;
  onClaimDailyReward: () => void;
  onUnlockTheme: (themeId: string, cost: number) => void;
}

export const RewardsView: React.FC<RewardsViewProps> = ({
  profile,
  onClaimDailyReward,
  onUnlockTheme,
}) => {
  const handleClaim = () => {
    confetti({
      particleCount: 90,
      spread: 80,
      origin: { y: 0.6 },
    });
    onClaimDailyReward();
  };

  const themes = [
    {
      id: 'neon-cyber',
      name: 'Neon Cyberpunk Theme',
      cost: 100,
      preview: 'bg-gradient-to-r from-purple-600 to-pink-600',
      description: 'Vibrant neon violet theme for night sessions.',
    },
    {
      id: 'emerald-forest',
      name: 'Emerald Mastery Theme',
      cost: 150,
      preview: 'bg-gradient-to-r from-emerald-600 to-teal-600',
      description: 'Soothing emerald green focus theme.',
    },
    {
      id: 'sunset-gold',
      name: 'Titan Gold Theme',
      cost: 250,
      preview: 'bg-gradient-to-r from-amber-500 to-orange-600',
      description: 'Prestige gold theme unlocked for top scholars.',
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
          <Gift className="h-4 w-4 text-amber-400" />
          <span>Gamified Rewards & Prestige Store</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">Streak Rewards & Level Badges</h1>
        <p className="text-slate-300 text-sm max-w-xl">
          Maintain your monthly study streak, earn PrepCoins for every completed mock test, and redeem exclusive themes & badges!
        </p>
      </div>

      {/* Streak Hero Card */}
      <div className="rounded-3xl border border-amber-500/30 bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-400">
            <Flame className="h-5 w-5 fill-amber-400 text-amber-500 animate-pulse" />
            <span>Monthly Streak Progress</span>
          </div>
          <h2 className="text-3xl font-black text-white">{profile.streakCount} Day Active Streak</h2>
          <p className="text-slate-300 text-xs max-w-md">
            Complete at least 1 mock test or study session daily to keep your fire burning and double your token gains!
          </p>
        </div>

        <button
          onClick={handleClaim}
          disabled={profile.claimedToday}
          className={`shrink-0 rounded-2xl px-6 py-3.5 text-xs font-extrabold shadow-xl transition ${
            profile.claimedToday
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              : 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:brightness-110 active:scale-95'
          }`}
        >
          {profile.claimedToday ? 'Daily Bonus Claimed ✓' : 'Claim Today (+50 XP, +20 Coins) 🎉'}
        </button>
      </div>

      {/* Level & XP Progression Status */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/30">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Level {profile.level}: {profile.levelTitle}</h3>
              <p className="text-xs text-slate-400">Total Experience Earned: {profile.xp} XP</p>
            </div>
          </div>

          <span className="text-xs font-bold text-indigo-400">Next Rank at {profile.level * 500} XP</span>
        </div>

        <div className="h-3 w-full rounded-full bg-slate-950 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-indigo-500 to-violet-500 transition-all duration-500"
            style={{ width: `${((profile.xp % 500) / 500) * 100}%` }}
          />
        </div>
      </div>

      {/* Rewards Store */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Coins className="h-5 w-5 text-amber-400" />
          <h2 className="text-lg font-bold text-white">Token Store (Balance: {profile.tokens} PrepCoins)</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {themes.map((t) => {
            const isUnlocked = profile.unlockedThemes.includes(t.id);
            const canAfford = profile.tokens >= t.cost;

            return (
              <div
                key={t.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4 flex flex-col justify-between shadow-lg"
              >
                <div className="space-y-3">
                  <div className={`h-24 w-full rounded-xl ${t.preview} p-3 flex items-end justify-between shadow-inner`}>
                    <Palette className="h-6 w-6 text-white" />
                    <span className="rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-white">
                      Theme Pack
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-100 text-sm">{t.name}</h3>
                  <p className="text-xs text-slate-400">{t.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-xs font-bold text-amber-400">
                    <Coins className="h-4 w-4" />
                    {t.cost} Tokens
                  </span>

                  {isUnlocked ? (
                    <span className="flex items-center gap-1 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-400 border border-emerald-500/30">
                      Unlocked ✓
                    </span>
                  ) : (
                    <button
                      onClick={() => onUnlockTheme(t.id, t.cost)}
                      disabled={!canAfford}
                      className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                        canAfford
                          ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Unlock
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
