export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Adaptive';

export type ExamCategory =
  | 'SAT/ACT'
  | 'JEE/NEET'
  | 'USMLE/Medical'
  | 'GRE/GMAT'
  | 'Computer Science'
  | 'Law/Bar Exam'
  | 'NCLEX Nursing'
  | 'General Knowledge';

export interface Question {
  id: string;
  pdfQuestionNumber?: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  subjectTag: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  hint?: string;
  estimatedTimeSeconds?: number;
}

export interface Quiz {
  id: string;
  quizTitle: string;
  examCategory: ExamCategory;
  summary: string;
  questions: Question[];
  createdAt: string;
  sourceMaterialSnippet?: string;
  difficulty: Difficulty;
  estimatedTimeMinutes: number;
}

export interface TestResult {
  id: string;
  studentName: string;
  quizId: string;
  quizTitle: string;
  examCategory: ExamCategory;
  marksObtained: number;
  maxMarks: number;
  scorePercentage: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  timeSpentSeconds: number;
  timestamp: string;
  userAnswers: Record<string, number>;
  subjectBreakdown: Record<string, { total: number; correct: number }>;
  xpEarned: number;
  tokensEarned: number;
}

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
  xp: number;
  level: number;
  levelTitle: string;
  tokens: number;
  streakCount: number;
  lastStreakDate: string;
  claimedToday: boolean;
  unlockedThemes: string[];
  currentTheme: string;
  unlockedAvatars: string[];
  notificationEnabled: boolean;
  reminderTime: string;
  dailyGoalMinutes: number;
}

export interface LeaderboardUser {
  id: string;
  rank: number;
  name: string;
  avatar: string;
  countryCode: string;
  level: number;
  totalXp: number;
  streakDays: number;
  badges: string[];
  examCategory: ExamCategory;
  accuracyRate: number;
}

export interface ForumPost {
  id: string;
  authorName: string;
  authorAvatar: string;
  authorBadge: string;
  title: string;
  content: string;
  examCategory: ExamCategory;
  tags: string[];
  votes: number;
  userVoted?: 'up' | 'down' | null;
  commentsCount: number;
  createdAt: string;
  sharedQuiz?: Quiz;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderName: string;
  senderAvatar: string;
  senderLevel: number;
  text: string;
  timestamp: string;
  sharedQuiz?: Quiz;
}
