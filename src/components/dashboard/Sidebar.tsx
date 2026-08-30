import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Star, 
  Sparkles, 
  Tag, 
  BookOpen, 
  LogOut, 
  Settings, 
  BarChart3, 
  ShieldCheck, 
  Trash2,
  Calendar,
  Layers,
  ChevronRight,
  Menu,
  X,
  Compass,
  Volume2
} from 'lucide-react';
import type { JournalSession, JournalStats, MoodResonance } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { SoundscapePlayer } from '../common/SoundscapePlayer';

interface SidebarProps {
  sessions: JournalSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onOpenSettings: () => void;
  onOpenInsights: () => void;
  onOpenSecurityModal: () => void;
  onOpenOracle?: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  showOnlyFavorites: boolean;
  onToggleFavorites: () => void;
  stats: JournalStats;
  currentView: 'journal' | 'insights' | 'settings';
}

const MOOD_COLORS: Record<string, { label: string; bg: string; text: string; dot: string }> = {
  serene: { label: 'Serene', bg: 'bg-teal-950/60', text: 'text-teal-300', dot: 'bg-teal-400' },
  inspired: { label: 'Inspired', bg: 'bg-amber-950/60', text: 'text-amber-300', dot: 'bg-amber-400' },
  focused: { label: 'Focused', bg: 'bg-indigo-950/60', text: 'text-indigo-300', dot: 'bg-indigo-400' },
  contemplative: { label: 'Contemplative', bg: 'bg-purple-950/60', text: 'text-purple-300', dot: 'bg-purple-400' },
  energized: { label: 'Energized', bg: 'bg-orange-950/60', text: 'text-orange-300', dot: 'bg-orange-400' },
  overwhelmed: { label: 'Overwhelmed', bg: 'bg-rose-950/60', text: 'text-rose-300', dot: 'bg-rose-400' },
  gratitude: { label: 'Gratitude', bg: 'bg-emerald-950/60', text: 'text-emerald-300', dot: 'bg-emerald-400' },
};

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onOpenSettings,
  onOpenInsights,
  onOpenSecurityModal,
  onOpenOracle,
  searchQuery,
  onSearchChange,
  selectedTag,
  onSelectTag,
  showOnlyFavorites,
  onToggleFavorites,
  stats,
  currentView,
}) => {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState<MoodResonance | null>(null);

  // Extract unique tags
  const allTags = Array.from(
    new Set(sessions.flatMap((s) => s.tags || []))
  ).filter(Boolean);

  // Filter sessions
  const filteredSessions = sessions.filter((session) => {
    if (showOnlyFavorites && !session.isFavorite) return false;
    if (selectedTag && !session.tags?.includes(selectedTag)) return false;
    if (selectedMood && session.mood !== selectedMood) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = session.title?.toLowerCase().includes(q);
      const matchTags = session.tags?.some((t) => t.toLowerCase().includes(q));
      const matchSummary = session.summary?.topic?.toLowerCase().includes(q) ||
        session.summary?.keyThemes?.some(th => th.toLowerCase().includes(q));
      const matchSnippet = session.lastMessageSnippet?.toLowerCase().includes(q);
      return matchTitle || matchTags || matchSummary || matchSnippet;
    }
    return true;
  });

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#12100d] border-r border-[#262018] text-stone-300">
      {/* Brand Header */}
      <div className="p-4 border-b border-[#262018] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-stone-950 font-bold shadow-md shadow-amber-500/10">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xs text-amber-200 tracking-wider">GEMINI SANCTUARY</h1>
            <p className="text-[10px] text-stone-500 font-mono">User-Isolated Sanctuary</p>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-1.5 text-stone-400 hover:text-stone-100 rounded-lg"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Action Button */}
      <div className="p-3 space-y-2">
        <button
          id="sidebar-new-entry-btn"
          onClick={() => {
            onNewSession();
            setMobileOpen(false);
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-stone-950 font-semibold text-xs transition-all shadow-md shadow-amber-500/15 hover:shadow-amber-500/25 active:scale-[0.98] cursor-pointer"
        >
          <Plus className="w-4 h-4 text-stone-950" />
          <span>New Journal Reflection</span>
        </button>

        {onOpenOracle && (
          <button
            id="sidebar-open-oracle-btn"
            onClick={() => {
              onOpenOracle();
              setMobileOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg bg-stone-900/80 hover:bg-stone-800 border border-stone-800 text-amber-300/90 text-xs font-medium transition-all cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span>Contemplative Oracle Cards</span>
          </button>
        )}
      </div>

      {/* Navigation shortcuts */}
      <div className="px-3 py-1 space-y-1 text-xs">
        <button
          id="nav-insights-btn"
          onClick={() => {
            onOpenInsights();
            setMobileOpen(false);
          }}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-colors cursor-pointer ${
            currentView === 'insights'
              ? 'bg-stone-800/90 text-amber-300 font-semibold border border-amber-500/30'
              : 'hover:bg-stone-800/40 text-stone-400 hover:text-stone-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-4 h-4 text-amber-400" />
            <span className="font-serif">Insights & Trajectory</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-900 text-stone-400 border border-stone-800 font-mono">
            {stats.totalSessions}
          </span>
        </button>

        <button
          id="nav-favorites-btn"
          onClick={onToggleFavorites}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-colors cursor-pointer ${
            showOnlyFavorites
              ? 'bg-amber-950/40 text-amber-300 border border-amber-800/60 font-semibold'
              : 'hover:bg-stone-800/40 text-stone-400 hover:text-stone-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Star className={`w-4 h-4 ${showOnlyFavorites ? 'fill-amber-400 text-amber-400' : 'text-stone-400'}`} />
            <span className="font-serif">Starred Wisdom</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-900 text-stone-400 border border-stone-800 font-mono">
            {stats.favoriteCount}
          </span>
        </button>

        <button
          id="nav-security-audit-btn"
          onClick={() => {
            onOpenSecurityModal();
            setMobileOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-emerald-400/90 hover:bg-emerald-950/30 hover:text-emerald-300 transition-colors cursor-pointer font-serif"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Security Audit & Test</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="px-3 pt-2 pb-1">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
          <input
            id="sidebar-search-input"
            type="text"
            placeholder="Search reflections, tags..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#0c0b09] border border-[#2a241b] rounded-xl text-stone-200 placeholder-stone-500 focus:outline-none focus:border-amber-500/50 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300 text-xs"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Tags Filter */}
      {allTags.length > 0 && (
        <div className="px-3 py-2 border-b border-[#231e17]">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1 font-display"><Tag className="w-3 h-3" /> Taxonomy</span>
            {selectedTag && (
              <button
                onClick={() => onSelectTag(null)}
                className="text-[10px] text-amber-400 hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto pr-1">
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => onSelectTag(selectedTag === tag ? null : tag)}
                className={`text-[10px] px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                  selectedTag === tag
                    ? 'bg-amber-400 text-stone-950 font-semibold'
                    : 'bg-stone-900/90 text-stone-400 hover:bg-stone-800 hover:text-stone-200 border border-stone-800'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Journal History Session List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-500 flex items-center justify-between">
          <span className="flex items-center gap-1 font-display"><BookOpen className="w-3 h-3" /> Archives ({filteredSessions.length})</span>
          {showOnlyFavorites && <span className="text-[9px] text-amber-400">Favorites</span>}
        </div>

        {filteredSessions.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-stone-500 font-serif italic">
            {searchQuery || selectedTag || showOnlyFavorites
              ? 'No matching reflections found.'
              : 'Your sanctuary is quiet. Click "New Journal Reflection" above to begin.'}
          </div>
        ) : (
          filteredSessions.map((session) => {
            const isActive = currentView === 'journal' && activeSessionId === session.id;
            const moodMeta = session.mood ? MOOD_COLORS[session.mood] : null;

            return (
              <button
                key={session.id}
                id={`session-item-${session.id}`}
                onClick={() => {
                  onSelectSession(session.id);
                  setMobileOpen(false);
                }}
                className={`w-full text-left p-2.5 rounded-xl transition-all flex flex-col gap-1 cursor-pointer border ${
                  isActive
                    ? 'bg-[#1e1a14] border-amber-500/40 text-stone-100 shadow-md shadow-amber-500/5'
                    : 'bg-transparent border-transparent hover:bg-stone-900/60 text-stone-300'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="font-serif font-medium text-xs truncate flex-1 text-stone-200">
                    {session.title || 'Untitled Reflection'}
                  </span>
                  {session.isFavorite && (
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0 mt-0.5" />
                  )}
                </div>

                {session.lastMessageSnippet && (
                  <p className="text-[10px] text-stone-500 line-clamp-1">
                    {session.lastMessageSnippet}
                  </p>
                )}

                <div className="flex items-center justify-between text-[9px] text-stone-500 pt-0.5">
                  <span className="font-mono">{new Date(session.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  <div className="flex items-center gap-1.5">
                    {moodMeta && (
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] ${moodMeta.bg} ${moodMeta.text}`}>
                        <span className={`w-1 h-1 rounded-full ${moodMeta.dot}`} />
                        {moodMeta.label}
                      </span>
                    )}
                    {session.tags && session.tags.length > 0 && (
                      <span className="text-amber-500/70 font-mono">#{session.tags[0]}</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* User Footer Profile & Ambience Controller */}
      <div className="p-3 border-t border-[#262018] bg-[#0e0c0a] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt="Avatar"
              className="w-7 h-7 rounded-lg object-cover border border-amber-500/30 shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[11px] font-bold text-amber-300 shrink-0">
              {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-serif font-medium text-stone-200 truncate leading-tight">
              {user?.displayName || user?.email?.split('@')[0] || 'User'}
            </p>
            <p className="text-[9px] text-emerald-400/90 font-mono">● Isolated</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <SoundscapePlayer />
          
          <button
            id="sidebar-settings-btn"
            onClick={() => {
              onOpenSettings();
              setMobileOpen(false);
            }}
            className="p-1.5 text-stone-400 hover:text-stone-200 hover:bg-stone-800/80 rounded-lg transition-colors cursor-pointer"
            title="Settings & Privacy"
          >
            <Settings className="w-4 h-4" />
          </button>
          
          <button
            id="sidebar-logout-btn"
            onClick={logout}
            className="p-1.5 text-stone-400 hover:text-rose-400 hover:bg-stone-800/80 rounded-lg transition-colors cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:block w-72 h-screen shrink-0 sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile toggle button */}
      <div className="md:hidden fixed top-3 left-3 z-50">
        <button
          id="mobile-sidebar-toggle-btn"
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-xl bg-[#14120e] border border-[#2b251d] text-stone-200 shadow-xl"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5 text-amber-400" />
        </button>
      </div>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] h-full shadow-2xl z-10 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
