import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { LandingPage } from './components/auth/LandingPage';
import { Sidebar } from './components/dashboard/Sidebar';
import { SessionView } from './components/journal/SessionView';
import { InsightsView } from './components/dashboard/InsightsView';
import { SettingsView } from './components/dashboard/SettingsView';
import { SecurityAuditModal } from './components/dashboard/SecurityAuditModal';
import { 
  subscribeToUserSessions, 
  subscribeToSessionMessages, 
  createJournalSession 
} from './lib/firestore/service';
import type { JournalSession, JournalMessage, JournalStats } from './types';
import { Sparkles, Brain } from 'lucide-react';

export default function App() {
  const { user, loading: authLoading } = useAuth();
  
  const [sessions, setSessions] = useState<JournalSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<JournalMessage[]>([]);
  const [currentView, setCurrentView] = useState<'journal' | 'insights' | 'settings'>('journal');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);

  // Subscribe to user's journal sessions on auth change
  useEffect(() => {
    if (!user) {
      setSessions([]);
      setActiveSessionId(null);
      setMessages([]);
      setIsLoadingSessions(false);
      return;
    }

    setIsLoadingSessions(true);
    const unsubscribe = subscribeToUserSessions(
      user.uid,
      (userSessions) => {
        setSessions(userSessions);
        setIsLoadingSessions(false);
        // If no active session, auto select first or keep null
        setActiveSessionId((prev) => {
          if (prev && userSessions.some((s) => s.id === prev)) return prev;
          return userSessions.length > 0 ? userSessions[0].id : null;
        });
      },
      (err) => {
        console.error('Failed to load user sessions:', err);
        setIsLoadingSessions(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Subscribe to messages of active session
  useEffect(() => {
    if (!user || !activeSessionId) {
      setMessages([]);
      return;
    }

    const unsubscribe = subscribeToSessionMessages(
      user.uid,
      activeSessionId,
      (sessionMessages) => {
        setMessages(sessionMessages);
      },
      (err) => {
        console.error('Failed to load session messages:', err);
      }
    );

    return () => unsubscribe();
  }, [user, activeSessionId]);

  // Handle New Session Creation
  const handleCreateNewSession = async () => {
    if (!user) return;
    try {
      const newId = await createJournalSession(user.uid, 'New Reflection', ['Reflection']);
      setActiveSessionId(newId);
      setCurrentView('journal');
    } catch (err) {
      console.error('Error creating new session:', err);
    }
  };

  // Compute stats for current user
  const stats: JournalStats = React.useMemo(() => {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const totalSessions = sessions.length;
    const thisMonthSessions = sessions.filter(s => s.createdAt >= thisMonthStart).length;
    const favoriteCount = sessions.filter(s => s.isFavorite).length;
    const latestEntryTime = sessions.length > 0 ? Math.max(...sessions.map(s => s.updatedAt)) : null;

    // Tag counts
    const tagMap: Record<string, number> = {};
    sessions.forEach(s => {
      s.tags?.forEach(t => {
        tagMap[t] = (tagMap[t] || 0) + 1;
      });
    });
    const tagsBreakdown = Object.entries(tagMap)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Activity past 7 days
    const activityDays: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString(undefined, { weekday: 'short' });
      activityDays[dateStr] = 0;
    }

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    sessions.forEach(s => {
      if (s.updatedAt >= sevenDaysAgo) {
        const d = new Date(s.updatedAt);
        const dateStr = d.toLocaleDateString(undefined, { weekday: 'short' });
        if (activityDays[dateStr] !== undefined) {
          activityDays[dateStr]++;
        }
      }
    });

    const activityByDay = Object.entries(activityDays).map(([date, count]) => ({ date, count }));

    // Calculate reflection streak
    const uniqueDays = new Set(
      sessions.map((s) => new Date(s.updatedAt).toDateString())
    );
    let streakDays = 0;
    const checkDate = new Date();
    while (uniqueDays.has(checkDate.toDateString())) {
      streakDays++;
      checkDate.setDate(checkDate.getDate() - 1);
    }
    // If today hasn't been logged yet, check if yesterday was logged
    if (streakDays === 0) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const checkYesterday = new Date(yesterday);
      while (uniqueDays.has(checkYesterday.toDateString())) {
        streakDays++;
        checkYesterday.setDate(checkYesterday.getDate() - 1);
      }
    }

    return {
      totalSessions,
      thisMonthSessions,
      favoriteCount,
      totalMessages: messages.length,
      streakDays: Math.max(streakDays, sessions.length > 0 ? 1 : 0),
      latestEntryTime,
      tagsBreakdown,
      activityByDay,
    };
  }, [sessions, messages]);

  // Loading state while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-stone-950 flex flex-col items-center justify-center text-stone-200">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center animate-pulse mb-4 shadow-lg shadow-amber-500/10">
          <Sparkles className="w-6 h-6" />
        </div>
        <p className="font-serif font-medium text-sm text-stone-300">Initializing Secure Environment...</p>
        <p className="text-xs text-stone-500 mt-1 font-mono">Verifying Firebase Authentication state</p>
      </div>
    );
  }

  // Unauthenticated landing page
  if (!user) {
    return <LandingPage onGetStarted={() => {}} />;
  }

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-stone-950 text-stone-100 font-sans selection:bg-amber-500/20 selection:text-amber-200">
      {/* Persistent Isolated Sidebar */}
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => {
          setActiveSessionId(id);
          setCurrentView('journal');
        }}
        onNewSession={handleCreateNewSession}
        onOpenSettings={() => setCurrentView('settings')}
        onOpenInsights={() => setCurrentView('insights')}
        onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
        showOnlyFavorites={showOnlyFavorites}
        onToggleFavorites={() => setShowOnlyFavorites(!showOnlyFavorites)}
        stats={stats}
        currentView={currentView}
      />

      {/* Main Dynamic Workspace Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {currentView === 'insights' && (
          <InsightsView
            stats={stats}
            sessions={sessions}
            onBackToJournal={() => setCurrentView('journal')}
            onSelectSession={(id) => {
              setActiveSessionId(id);
              setCurrentView('journal');
            }}
          />
        )}

        {currentView === 'settings' && (
          <SettingsView
            sessions={sessions}
            onBackToJournal={() => setCurrentView('journal')}
            onDataPurged={() => {
              setActiveSessionId(null);
              setCurrentView('journal');
            }}
          />
        )}

        {currentView === 'journal' && (
          activeSession ? (
            <SessionView
              session={activeSession}
              messages={messages}
              onSessionDeleted={() => {
                const remaining = sessions.filter((s) => s.id !== activeSession.id);
                setActiveSessionId(remaining.length > 0 ? remaining[0].id : null);
              }}
              onSessionUpdated={(updated) => {
                setSessions((prev) =>
                  prev.map((s) => (s.id === updated.id ? updated : s))
                );
              }}
              onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-stone-400 bg-stone-950">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
                <Brain className="w-7 h-7" />
              </div>
              <h2 className="font-serif font-bold text-xl text-stone-100 mb-2">Welcome to Your Personal Journal</h2>
              <p className="text-xs text-stone-400 max-w-sm mb-6 leading-relaxed">
                Create your first private reflection session to explore thoughts, brainstorm creative ideas, or map out actionable plans with Gemini.
              </p>
              <button
                id="empty-state-new-session-btn"
                onClick={handleCreateNewSession}
                className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-medium text-xs shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
              >
                + Start First Reflection Entry
              </button>
            </div>
          )
        )}
      </main>

      {/* Interactive Security Verification Suite Modal */}
      <SecurityAuditModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
      />
    </div>
  );
}
