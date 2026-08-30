import React from 'react';
import { 
  BarChart3, 
  Sparkles, 
  Flame, 
  Calendar, 
  BookOpen, 
  Award, 
  Tag, 
  ArrowLeft,
  Lightbulb,
  CheckCircle2,
  Download,
  Printer,
  Scale,
  Brain
} from 'lucide-react';
import type { JournalSession, JournalStats } from '../../types';

interface InsightsViewProps {
  sessions: JournalSession[];
  stats: JournalStats;
  onBackToJournal: () => void;
  onSelectSession: (id: string) => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  sessions,
  stats,
  onBackToJournal,
  onSelectSession,
}) => {
  // Aggregate decisions across all sessions
  const allDecisions = sessions
    .filter((s) => s.summary?.decisions && s.summary.decisions.length > 0)
    .flatMap((s) => (s.summary?.decisions || []).map((d) => ({ text: d, sessionTitle: s.title, sessionId: s.id })));

  // Aggregate mood distribution
  const moodCounts: Record<string, number> = {};
  sessions.forEach((s) => {
    if (s.mood) {
      moodCounts[s.mood] = (moodCounts[s.mood] || 0) + 1;
    }
  });

  // Aggregate lens distribution
  const lensCounts: Record<string, number> = {};
  sessions.forEach((s) => {
    const lens = s.lens || 'stoic';
    lensCounts[lens] = (lensCounts[lens] || 0) + 1;
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0c0b09] text-stone-100 overflow-y-auto sanctuary-bg">
      {/* Top Header */}
      <header className="p-4 sm:p-6 border-b border-[#231f18] bg-[#0f0d0a]/90 backdrop-blur sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            id="insights-back-btn"
            onClick={onBackToJournal}
            className="p-2 rounded-xl bg-[#17140f] hover:bg-[#201b14] border border-[#2b251d] text-stone-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="font-serif font-bold text-lg text-stone-100">Introspective Insights & Trajectory</h2>
            <p className="text-xs text-stone-400">Synthesis across your private journal archives</p>
          </div>
        </div>

        <button
          id="insights-print-btn"
          onClick={handlePrint}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#17140f] hover:bg-[#221c15] border border-[#2b251d] text-xs font-semibold text-amber-300 transition-all cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Print Wisdom Report</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto p-4 sm:p-8 w-full space-y-8">
        {/* Core Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#14120e] border border-[#2b251d]">
            <div className="flex items-center gap-2 text-stone-400 text-xs mb-2">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Total Reflections</span>
            </div>
            <p className="text-2xl sm:text-3xl font-serif font-bold text-amber-200">
              {stats.totalSessions}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#14120e] border border-[#2b251d]">
            <div className="flex items-center gap-2 text-stone-400 text-xs mb-2">
              <Flame className="w-4 h-4 text-orange-400" />
              <span>Reflection Streak</span>
            </div>
            <p className="text-2xl sm:text-3xl font-serif font-bold text-orange-200">
              {stats.streakDays} <span className="text-xs font-normal text-stone-400">Days</span>
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#14120e] border border-[#2b251d]">
            <div className="flex items-center gap-2 text-stone-400 text-xs mb-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Starred Wisdom</span>
            </div>
            <p className="text-2xl sm:text-3xl font-serif font-bold text-amber-300">
              {stats.favoriteCount}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#14120e] border border-[#2b251d]">
            <div className="flex items-center gap-2 text-stone-400 text-xs mb-2">
              <Lightbulb className="w-4 h-4 text-emerald-400" />
              <span>Breakthroughs</span>
            </div>
            <p className="text-2xl sm:text-3xl font-serif font-bold text-emerald-200">
              {allDecisions.length}
            </p>
          </div>
        </div>

        {/* Mood Spectrum & Philosophical Lens Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Mood Resonance Spectrum */}
          <div className="p-6 rounded-2xl bg-[#14120e] border border-[#2b251d]">
            <h3 className="font-serif font-bold text-base text-stone-200 mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Mood Resonance Spectrum</span>
            </h3>
            {Object.keys(moodCounts).length === 0 ? (
              <p className="text-xs text-stone-500 font-serif italic py-6 text-center">
                Tag reflections with resonance gems (Serene, Inspired, Focused) to view distribution.
              </p>
            ) : (
              <div className="space-y-3">
                {Object.entries(moodCounts).map(([mood, count]) => {
                  const percent = Math.round((count / stats.totalSessions) * 100) || 0;
                  return (
                    <div key={mood} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="capitalize text-stone-300 font-medium">{mood}</span>
                        <span className="font-mono text-stone-400">{count} ({percent}%)</span>
                      </div>
                      <div className="w-full h-2 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
                        <div 
                          className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Philosophical Lenses Used */}
          <div className="p-6 rounded-2xl bg-[#14120e] border border-[#2b251d]">
            <h3 className="font-serif font-bold text-base text-stone-200 mb-4 flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-400" />
              <span>Inquiry Frameworks Applied</span>
            </h3>
            {Object.keys(lensCounts).length === 0 ? (
              <p className="text-xs text-stone-500 font-serif italic py-6 text-center">
                No inquiries recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {Object.entries(lensCounts).map(([lens, count]) => {
                  const percent = Math.round((count / stats.totalSessions) * 100) || 0;
                  return (
                    <div key={lens} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="capitalize text-stone-300 font-medium">{lens} Lens</span>
                        <span className="font-mono text-stone-400">{count} times</span>
                      </div>
                      <div className="w-full h-2 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
                        <div 
                          className="h-full bg-gradient-to-r from-indigo-500 to-purple-400 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Breakthroughs & Key Decisions Ledger */}
        <div className="p-6 rounded-2xl bg-[#14120e] border border-[#2b251d]">
          <h3 className="font-serif font-bold text-base text-stone-200 mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Recorded Decisions & Breakthroughs Ledger</span>
          </h3>

          {allDecisions.length === 0 ? (
            <p className="text-xs text-stone-500 font-serif italic py-6 text-center">
              Use "Synthesize Summary" on any reflection session to extract automated breakthroughs and key decisions.
            </p>
          ) : (
            <div className="divide-y divide-stone-800/80">
              {allDecisions.map((dec, i) => (
                <div key={i} className="py-3 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                    <p className="text-xs text-stone-200 leading-relaxed font-sans">{dec.text}</p>
                  </div>
                  <button
                    onClick={() => onSelectSession(dec.sessionId)}
                    className="text-[10px] font-serif text-amber-400/80 hover:text-amber-300 underline shrink-0 cursor-pointer"
                  >
                    {dec.sessionTitle}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
