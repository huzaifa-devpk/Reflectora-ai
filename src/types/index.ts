export type GeminiMode = 'reflect' | 'summarize' | 'brainstorm' | 'action_plan' | 'chat' | 'memory_insights';

export type MoodResonance = 'serene' | 'inspired' | 'focused' | 'contemplative' | 'energized' | 'overwhelmed' | 'gratitude';

export type PhilosophicalLens = 'stoic' | 'socratic' | 'empathetic' | 'strategic' | 'creative';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: number;
  lastLoginAt: number;
}

export interface JournalMessage {
  id: string;
  role: 'user' | 'gemini';
  content: string;
  timestamp: number;
  mode?: GeminiMode;
  metadata?: {
    modelUsed?: string;
    actionType?: string;
    usedHistoricalContext?: boolean;
    tokenCountEstimate?: number;
    lens?: PhilosophicalLens;
  };
}

export interface SessionSummary {
  topic: string;
  keyThemes: string[];
  decisions: string[];
  nextSteps: string[];
  rawText?: string;
  generatedAt: number;
}

export interface JournalSession {
  id: string;
  userId: string;
  title: string;
  summary?: SessionSummary;
  tags: string[];
  isFavorite: boolean;
  mood?: MoodResonance;
  lens?: PhilosophicalLens;
  wordCount?: number;
  createdAt: number;
  updatedAt: number;
  messageCount?: number;
  lastMessageSnippet?: string;
}

export interface JournalStats {
  totalSessions: number;
  thisMonthSessions: number;
  favoriteCount: number;
  totalMessages: number;
  streakDays: number;
  latestEntryTime: number | null;
  tagsBreakdown: { tag: string; count: number }[];
  activityByDay: { date: string; count: number }[];
  moodDistribution?: { mood: MoodResonance; count: number; label: string; color: string }[];
}

export interface ChatApiRequest {
  sessionId: string;
  mode: GeminiMode;
  lens?: PhilosophicalLens;
  mood?: MoodResonance;
  userMessage?: string;
  conversationHistory?: Array<{ role: 'user' | 'gemini'; content: string }>;
  includePersonalMemory?: boolean;
  pastSummariesContext?: Array<{
    title: string;
    topic: string;
    keyThemes?: string[];
    nextSteps?: string[];
  }>;
}

export interface ChatApiResponse {
  success: boolean;
  reply: string;
  mode: GeminiMode;
  modelUsed: string;
  summary?: SessionSummary;
  suggestedTags?: string[];
  error?: string;
}

