import React from 'react';
import {
  LayoutDashboard,
  BrainCircuit,
  BarChart3,
  Trophy,
  MessageSquare,
  Gift,
  PlusCircle,
} from 'lucide-react';

interface NavigationProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
}

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'generator', label: 'AI Quiz Builder', icon: BrainCircuit, highlight: true },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'community', label: 'Community & Chat', icon: MessageSquare },
  { id: 'rewards', label: 'Streak & Shop', icon: Gift },
];

export const Sidebar: React.FC<NavigationProps> = ({ activeTab, onSelectTab }) => {
  return (
    <aside className="hidden lg:flex flex-col w-64 border-r border-slate-800/80 bg-slate-950/60 p-4 space-y-6 shrink-0 min-h-[calc(100vh-4rem)]">
      {/* Quick Action Button */}
      <button
        onClick={() => onSelectTab('generator')}
        className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:from-indigo-500 hover:to-violet-500 transition active:scale-[0.98]"
      >
        <PlusCircle className="h-5 w-5 transition-transform group-hover:rotate-90" />
        <span>Create Mock Test</span>
      </button>

      {/* Main Nav Items */}
      <nav className="flex-1 space-y-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 shadow-inner'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  isActive ? 'text-indigo-400' : 'text-slate-400'
                }`}
              />
              <span className="flex-1 text-left">{item.label}</span>
              {item.highlight && (
                <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300 border border-indigo-500/30">
                  AI
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Banner */}
      <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-b from-indigo-950/40 to-slate-900/60 p-3.5 text-center">
        <p className="text-xs font-semibold text-slate-200">Exam Target 2026</p>
        <p className="text-[11px] text-slate-400 mt-0.5">Customized adaptive practice tests for high score boosts.</p>
      </div>
    </aside>
  );
};

export const MobileNav: React.FC<NavigationProps> = ({ activeTab, onSelectTab }) => {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800/80 bg-slate-950/90 backdrop-blur-xl px-2 py-2">
      <div className="grid grid-cols-6 gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center rounded-xl py-1.5 transition ${
                isActive
                  ? 'text-indigo-400 bg-indigo-500/10 border border-indigo-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium tracking-tight mt-1 truncate max-w-full">
                {item.label.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
