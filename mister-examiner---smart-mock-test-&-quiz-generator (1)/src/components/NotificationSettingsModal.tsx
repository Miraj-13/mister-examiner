import React, { useState } from 'react';
import { Bell, X, Check, Clock, Sparkles, ShieldCheck } from 'lucide-react';
import { requestNotificationPermission, sendLocalNotification } from '../utils/notifications';
import { UserProfile } from '../types';

interface NotificationSettingsModalProps {
  profile: UserProfile;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onClose: () => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const [enabled, setEnabled] = useState(profile.notificationEnabled);
  const [reminderTime, setReminderTime] = useState(profile.reminderTime || '20:00');
  const [goalMinutes, setGoalMinutes] = useState(profile.dailyGoalMinutes || 20);
  const [testSent, setTestSent] = useState(false);

  const handleToggle = async () => {
    if (!enabled) {
      const granted = await requestNotificationPermission();
      if (granted) {
        setEnabled(true);
        onUpdateProfile({ notificationEnabled: true });
      } else {
        alert('Browser notification permissions were denied. Please enable them in your browser settings.');
      }
    } else {
      setEnabled(false);
      onUpdateProfile({ notificationEnabled: false });
    }
  };

  const handleSendTest = () => {
    sendLocalNotification('🔥 Daily Study Goal Reminder!', {
      body: `Time for your ${goalMinutes}-minute prep session on PrepPulse AI. Keep your ${profile.streakCount}-day streak alive!`,
    });
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3000);
  };

  const handleSave = () => {
    onUpdateProfile({
      notificationEnabled: enabled,
      reminderTime,
      dailyGoalMinutes: goalMinutes,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 rounded-full bg-slate-800 p-2 text-slate-400 hover:text-white transition"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-lg">Push Reminders & Daily Goal</h3>
            <p className="text-xs text-slate-400">Set daily study alerts to protect your streak</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Notification Permission Switch */}
          <div className="flex items-center justify-between rounded-2xl bg-slate-950 p-4 border border-slate-800">
            <div>
              <p className="text-xs font-bold text-slate-200">Push Notifications</p>
              <p className="text-[11px] text-slate-400">Receive daily study reminders</p>
            </div>
            <button
              onClick={handleToggle}
              className={`h-6 w-11 rounded-full p-1 transition-colors ${
                enabled ? 'bg-indigo-600' : 'bg-slate-800'
              }`}
            >
              <div
                className={`h-4 w-4 rounded-full bg-white transition-transform ${
                  enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Reminder Time */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Daily Reminder Time</label>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Daily Goal Minutes */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Daily Target Practice Time</label>
            <div className="grid grid-cols-4 gap-2">
              {[10, 20, 30, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setGoalMinutes(mins)}
                  className={`rounded-xl py-2 text-xs font-bold transition border ${
                    goalMinutes === mins
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          {/* Test Notification Trigger */}
          <button
            onClick={handleSendTest}
            className="w-full rounded-xl border border-indigo-500/30 bg-indigo-500/10 py-2.5 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20 transition flex items-center justify-center gap-1.5"
          >
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span>{testSent ? 'Notification Sent! Check your device ✓' : 'Send Test Notification'}</span>
          </button>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-lg"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
