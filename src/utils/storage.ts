import { Quiz, TestResult, UserProfile } from '../types';

const QUIZZES_KEY = 'mocktest_clean_v2_quizzes';
const RESULTS_KEY = 'mocktest_clean_v2_results';
const PROFILE_KEY = 'mocktest_clean_v2_profile';

// Clean up any legacy pre-seeded keys automatically
function clearLegacyStorage() {
  localStorage.removeItem('preppulse_quizzes');
  localStorage.removeItem('preppulse_results');
  localStorage.removeItem('preppulse_profile');
}
clearLegacyStorage();

export const INITIAL_USER_PROFILE: UserProfile = {
  name: 'Student',
  email: '',
  avatar: '',
  xp: 0,
  level: 1,
  levelTitle: 'Learner',
  tokens: 0,
  streakCount: 0,
  lastStreakDate: '',
  claimedToday: false,
  unlockedThemes: ['default'],
  currentTheme: 'default',
  unlockedAvatars: ['default'],
  notificationEnabled: false,
  reminderTime: '20:00',
  dailyGoalMinutes: 20,
};

export function getStoredQuizzes(): Quiz[] {
  const data = localStorage.getItem(QUIZZES_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function saveQuiz(quiz: Quiz) {
  const existing = getStoredQuizzes();
  const updated = [quiz, ...existing];
  localStorage.setItem(QUIZZES_KEY, JSON.stringify(updated));
}

export function deleteQuiz(quizId: string): Quiz[] {
  const existing = getStoredQuizzes().filter((q) => q.id !== quizId);
  localStorage.setItem(QUIZZES_KEY, JSON.stringify(existing));
  return existing;
}

export function getStoredResults(): TestResult[] {
  const data = localStorage.getItem(RESULTS_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function saveTestResult(result: TestResult): UserProfile {
  const existingResults = getStoredResults();
  const updatedResults = [result, ...existingResults];
  localStorage.setItem(RESULTS_KEY, JSON.stringify(updatedResults));

  const profile = getStoredProfile();
  profile.xp += result.xpEarned;
  profile.tokens += result.tokensEarned;
  profile.level = Math.floor(profile.xp / 500) + 1;
  saveProfile(profile);
  return profile;
}

export function getStoredProfile(): UserProfile {
  const data = localStorage.getItem(PROFILE_KEY);
  if (!data) return { ...INITIAL_USER_PROFILE };
  try {
    return JSON.parse(data);
  } catch {
    return { ...INITIAL_USER_PROFILE };
  }
}

export function saveProfile(profile: UserProfile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function resetAllData() {
  clearLegacyStorage();
  localStorage.removeItem(QUIZZES_KEY);
  localStorage.removeItem(RESULTS_KEY);
  localStorage.removeItem(PROFILE_KEY);
}
