import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Send, 
  Star, 
  Trash2, 
  Tag as TagIcon, 
  Clock, 
  Brain, 
  FileText, 
  Lightbulb, 
  Target, 
  MessagesSquare, 
  History, 
  Check, 
  Edit2, 
  Share2,
  AlertCircle,
  RefreshCw,
  Copy,
  ChevronDown,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Compass,
  Download,
  Scale,
  Smile,
  ShieldCheck,
  CheckCircle2,
  Bookmark
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import type { 
  JournalSession, 
  JournalMessage, 
  GeminiMode, 
  SessionSummary, 
  MoodResonance, 
  PhilosophicalLens 
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { 
  addJournalMessage, 
  updateSessionMetadata, 
  deleteJournalSession,
  getUserPastSummaries 
} from '../../lib/firestore/service';
import { createSpeechRecognizer } from '../../lib/audio/speech';
import { speakReflection, stopSpeaking } from '../../lib/audio/speech';
import { ContemplativeOracleModal } from './ContemplativeOracleModal';

interface SessionViewProps {
  session: JournalSession;
  messages: JournalMessage[];
  onSessionDeleted: () => void;
  onSessionUpdated: (session: JournalSession) => void;
  onOpenSecurityModal: () => void;
}

const MODES: Array<{ id: GeminiMode; label: string; icon: any; description: string; hint: string }> = [
  { 
    id: 'reflect', 
    label: 'Reflect', 
    icon: Brain, 
    description: 'Deep thoughtful questions to explore emotions and root causes',
    hint: 'Share what you are feeling, experiencing, or working through today...'
  },
  { 
    id: 'summarize', 
    label: 'Summarize', 
    icon: FileText, 
    description: 'Structure takeaways, breakthroughs, and key decisions',
    hint: 'Request a synthesized summary of this entire session...'
  },
  { 
    id: 'brainstorm', 
    label: 'Brainstorm', 
    icon: Lightbulb, 
    description: 'Creative angles, alternatives, and ideas for your situation',
    hint: 'What topic or challenge would you like creative ideas and perspectives on?'
  },
  { 
    id: 'action_plan', 
    label: 'Action Plan', 
    icon: Target, 
    description: 'Practical, realistic, phased next steps to move forward',
    hint: 'What goal or dilemma would you like a practical step-by-step roadmap for?'
  },
  { 
    id: 'chat', 
    label: 'Ask Gemini', 
    icon: MessagesSquare, 
    description: 'Open-ended dialogue with empathetic guidance',
    hint: 'Ask anything or continue discussing your thoughts...'
  },
  { 
    id: 'memory_insights', 
    label: 'Past Memory', 
    icon: History, 
    description: 'Connect this thought with patterns in your own past reflections',
    hint: 'Ask Gemini to compare with your previous journal summaries...'
  },
];

const PHILOSOPHICAL_LENSES: Array<{ id: PhilosophicalLens; label: string; icon: any; author: string }> = [
  { id: 'stoic', label: 'Stoic Mentor', icon: Scale, author: 'Marcus Aurelius' },
  { id: 'empathetic', label: 'Empathetic Humanist', icon: Smile, author: 'Carl Rogers' },
  { id: 'strategic', label: 'Strategic Catalyst', icon: Target, author: 'First Principles' },
  { id: 'socratic', label: 'Socratic Inquirer', icon: Brain, author: 'Socrates' },
  { id: 'creative', label: 'Creative Muse', icon: Sparkles, author: 'Lateral Thinking' },
];

const MOODS: Array<{ id: MoodResonance; label: string; color: string; border: string; bg: string }> = [
  { id: 'serene', label: 'Serene', color: 'text-teal-300', border: 'border-teal-500/40', bg: 'bg-teal-950/40' },
  { id: 'inspired', label: 'Inspired', color: 'text-amber-300', border: 'border-amber-500/40', bg: 'bg-amber-950/40' },
  { id: 'focused', label: 'Focused', color: 'text-indigo-300', border: 'border-indigo-500/40', bg: 'bg-indigo-950/40' },
  { id: 'contemplative', label: 'Contemplative', color: 'text-purple-300', border: 'border-purple-500/40', bg: 'bg-purple-950/40' },
  { id: 'energized', label: 'Energized', color: 'text-orange-300', border: 'border-orange-500/40', bg: 'bg-orange-950/40' },
  { id: 'overwhelmed', label: 'Overwhelmed', color: 'text-rose-300', border: 'border-rose-500/40', bg: 'bg-rose-950/40' },
  { id: 'gratitude', label: 'Gratitude', color: 'text-emerald-300', border: 'border-emerald-500/40', bg: 'bg-emerald-950/40' },
];

export const SessionView: React.FC<SessionViewProps> = ({
  session,
  messages,
  onSessionDeleted,
  onSessionUpdated,
  onOpenSecurityModal,
}) => {
  const { user, getToken } = useAuth();
  const [inputText, setInputText] = useState('');
  const [selectedMode, setSelectedMode] = useState<GeminiMode>('reflect');
  const [selectedLens, setSelectedLens] = useState<PhilosophicalLens>(session.lens || 'stoic');
  const [selectedMood, setSelectedMood] = useState<MoodResonance | undefined>(session.mood);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Title editing state
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(session.title || '');

  // Tag editing state
  const [isEditingTags, setIsEditingTags] = useState(false);
  const [tagInput, setTagInput] = useState(session.tags?.join(', ') || '');

  // Controlled Personal Memory switch
  const [useMemoryContext, setUseMemoryContext] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [oracleOpen, setOracleOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Audio voice & speech synthesis state
  const [isRecording, setIsRecording] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const speechRecognizerRef = useRef<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setTitleInput(session.title || '');
    setTagInput(session.tags?.join(', ') || '');
    setSelectedMood(session.mood);
    setSelectedLens(session.lens || 'stoic');
    setErrorMessage(null);
    stopSpeaking();
    setPlayingMessageId(null);
  }, [session.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isProcessing]);

  // Handle Mood change
  const handleSelectMood = async (mood: MoodResonance) => {
    const newMood = selectedMood === mood ? undefined : mood;
    setSelectedMood(newMood);
    if (!user) return;
    try {
      await updateSessionMetadata(user.uid, session.id, { mood: newMood });
      onSessionUpdated({ ...session, mood: newMood });
    } catch (e) {
      console.error('Failed to update mood:', e);
    }
  };

  // Handle Lens change
  const handleSelectLens = async (lens: PhilosophicalLens) => {
    setSelectedLens(lens);
    if (!user) return;
    try {
      await updateSessionMetadata(user.uid, session.id, { lens });
      onSessionUpdated({ ...session, lens });
    } catch (e) {
      console.error('Failed to update lens:', e);
    }
  };

  // Toggle favorite
  const handleToggleFavorite = async () => {
    if (!user) return;
    try {
      const nextFav = !session.isFavorite;
      await updateSessionMetadata(user.uid, session.id, { isFavorite: nextFav });
      onSessionUpdated({ ...session, isFavorite: nextFav });
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    }
  };

  // Save title
  const handleSaveTitle = async () => {
    if (!user) return;
    const cleanTitle = titleInput.trim() || 'Untitled Reflection';
    try {
      await updateSessionMetadata(user.uid, session.id, { title: cleanTitle });
      onSessionUpdated({ ...session, title: cleanTitle });
      setIsEditingTitle(false);
    } catch (err) {
      console.error('Failed to update title:', err);
    }
  };

  // Save tags
  const handleSaveTags = async () => {
    if (!user) return;
    const cleanTags = tagInput
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);
    try {
      await updateSessionMetadata(user.uid, session.id, { tags: cleanTags });
      onSessionUpdated({ ...session, tags: cleanTags });
      setIsEditingTags(false);
    } catch (err) {
      console.error('Failed to update tags:', err);
    }
  };

  // Toggle voice dictation
  const handleToggleRecording = () => {
    if (isRecording) {
      if (speechRecognizerRef.current) {
        speechRecognizerRef.current.stop();
      }
      setIsRecording(false);
    } else {
      const recognizer = createSpeechRecognizer(
        (transcript, isFinal) => {
          setInputText((prev) => {
            const separator = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
            return prev + separator + transcript;
          });
        },
        (errorMsg) => {
          console.warn('Speech error:', errorMsg);
          setIsRecording(false);
        },
        () => {
          setIsRecording(false);
        }
      );
      speechRecognizerRef.current = recognizer;
      recognizer.start();
      setIsRecording(true);
    }
  };

  // Toggle audio speech reader on message
  const handleToggleSpeak = (msgId: string, content: string) => {
    if (playingMessageId === msgId) {
      stopSpeaking();
      setPlayingMessageId(null);
    } else {
      setPlayingMessageId(msgId);
      speakReflection(
        content,
        () => setPlayingMessageId(msgId),
        () => setPlayingMessageId(null)
      );
    }
  };

  // Copy message text
  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Export full session to Markdown
  const handleExportMarkdown = () => {
    const title = session.title || 'Journal Reflection';
    const dateStr = new Date(session.createdAt).toLocaleDateString();
    let md = `# ${title}\n*Date: ${dateStr}*\n*Mood: ${session.mood || 'Unassigned'}* | *Lens: ${session.lens || 'Stoic'}*\n*Tags: ${session.tags.join(', ')}*\n\n---\n\n`;
    
    if (session.summary) {
      md += `## Structured Executive Summary\n`;
      md += `**Topic**: ${session.summary.topic}\n\n`;
      if (session.summary.keyThemes?.length) {
        md += `### Key Themes\n` + session.summary.keyThemes.map(t => `- ${t}`).join('\n') + `\n\n`;
      }
      if (session.summary.decisions?.length) {
        md += `### Breakthroughs & Decisions\n` + session.summary.decisions.map(d => `- ${d}`).join('\n') + `\n\n`;
      }
      if (session.summary.nextSteps?.length) {
        md += `### Next Steps\n` + session.summary.nextSteps.map(s => `- ${s}`).join('\n') + `\n\n`;
      }
      md += `---\n\n## Full Reflection Dialogue\n\n`;
    }

    messages.forEach((m) => {
      const roleLabel = m.role === 'user' ? '### 👤 You' : `### ✨ Gemini (${m.mode || 'Reflection'})`;
      md += `${roleLabel}  \n*${new Date(m.timestamp).toLocaleTimeString()}*\n\n${m.content}\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]/gi, '_')}_${session.id.slice(0,6)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Send message to Gemini via authenticated server endpoint
  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputText;
    if (!textToSend.trim() || isProcessing || !user) return;

    setErrorMessage(null);
    setIsProcessing(true);

    try {
      // 1. Save user message to Firestore
      await addJournalMessage(user.uid, session.id, 'user', textToSend.trim(), selectedMode);

      // Auto-set title if currently default
      if (session.title === 'New Reflection' || !session.title) {
        const autoTitle = textToSend.trim().slice(0, 36) + (textToSend.length > 36 ? '...' : '');
        await updateSessionMetadata(user.uid, session.id, { title: autoTitle });
        onSessionUpdated({ ...session, title: autoTitle });
      }

      setInputText('');

      // 2. Fetch past summaries if user enabled personal memory context
      let pastSummariesContext: any[] = [];
      if (useMemoryContext || selectedMode === 'memory_insights') {
        const pastList = await getUserPastSummaries(user.uid, session.id, 5);
        pastSummariesContext = pastList.map((p) => ({
          title: p.title,
          topic: p.summary.topic,
          keyThemes: p.summary.keyThemes,
          nextSteps: p.summary.nextSteps,
        }));
      }

      // 3. Obtain fresh Firebase ID Token
      const token = await getToken();
      if (!token) {
        throw new Error('Authentication token is missing. Please sign in again.');
      }

      // 4. Call server-side protected Gemini API endpoint
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: session.id,
          mode: selectedMode,
          lens: selectedLens,
          mood: selectedMood,
          userMessage: textToSend.trim(),
          conversationHistory: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          pastSummariesContext: pastSummariesContext.length > 0 ? pastSummariesContext : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate response from Gemini.');
      }

      // 5. Persist Gemini response in Firestore subcollection
      await addJournalMessage(user.uid, session.id, 'gemini', data.reply, selectedMode, {
        modelUsed: data.modelUsed,
        usedHistoricalContext: pastSummariesContext.length > 0,
        lens: selectedLens,
      });

    } catch (err: any) {
      console.error('Chat error:', err);
      setErrorMessage(err.message || 'An unexpected error occurred while communicating with Gemini.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Generate Session Summary
  const handleGenerateSummary = async () => {
    if (messages.length === 0 || isSummarizing || !user) return;

    setErrorMessage(null);
    setIsSummarizing(true);

    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Authentication token is missing.');
      }

      const response = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: session.id,
          sessionTitle: session.title,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to synthesize session summary.');
      }

      // Update session with structured summary and suggested tags
      const currentTags = new Set(session.tags || []);
      if (Array.isArray(data.suggestedTags)) {
        data.suggestedTags.forEach((t: string) => currentTags.add(t));
      }
      const updatedTags = Array.from(currentTags);

      await updateSessionMetadata(user.uid, session.id, {
        summary: data.summary,
        tags: updatedTags,
      });

      onSessionUpdated({
        ...session,
        summary: data.summary,
        tags: updatedTags,
      });

    } catch (err: any) {
      console.error('Summarize error:', err);
      setErrorMessage(err.message || 'Failed to synthesize summary.');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0c0b09] text-stone-100 overflow-hidden sanctuary-bg relative">
      {/* Top Header Bar */}
      <header className="p-3 sm:p-4 border-b border-[#231f18] bg-[#0f0d0a]/90 backdrop-blur shrink-0 flex items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-3 min-w-0 pl-10 md:pl-0">
          {/* Title Editor */}
          {isEditingTitle ? (
            <div className="flex items-center gap-2">
              <input
                id="session-title-edit-input"
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                autoFocus
                className="px-2.5 py-1 text-sm font-serif font-bold bg-[#17140f] border border-amber-500/50 rounded-lg text-amber-200 focus:outline-none"
              />
              <button
                onClick={handleSaveTitle}
                className="p-1 text-xs text-amber-400 hover:text-amber-300 font-semibold"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0 group">
              <h2 
                onClick={() => setIsEditingTitle(true)}
                className="font-serif font-bold text-base sm:text-lg text-stone-100 truncate cursor-pointer hover:text-amber-300 transition-colors"
                title="Click to rename"
              >
                {session.title || 'Untitled Reflection'}
              </h2>
              <button
                onClick={() => setIsEditingTitle(true)}
                className="opacity-0 group-hover:opacity-100 p-1 text-stone-500 hover:text-stone-300 transition-opacity cursor-pointer"
                title="Edit title"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Isolation pill badge */}
          <div 
            onClick={onOpenSecurityModal}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-950/40 text-emerald-300 border border-emerald-800/40 hover:bg-emerald-900/40 transition-colors cursor-pointer"
            title="Click to view verified security rules"
          >
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            <span>UID Isolated</span>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Contemplative Oracle button */}
          <button
            id="session-oracle-btn"
            onClick={() => setOracleOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#17140f] hover:bg-[#221d16] border border-[#2e261c] text-amber-300 text-xs font-medium transition-all cursor-pointer shadow-sm"
            title="Open Contemplative Oracle prompts"
          >
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Oracle Spark</span>
          </button>

          {/* Star Favorite */}
          <button
            id="session-favorite-btn"
            onClick={handleToggleFavorite}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              session.isFavorite
                ? 'bg-amber-950/40 border-amber-500/50 text-amber-400 shadow-sm shadow-amber-500/10'
                : 'bg-[#17140f] border-[#2e261c] text-stone-400 hover:text-stone-200'
            }`}
            title={session.isFavorite ? 'Remove from favorites' : 'Star this reflection'}
          >
            <Star className={`w-4 h-4 ${session.isFavorite ? 'fill-amber-400' : ''}`} />
          </button>

          {/* Export Markdown */}
          <button
            id="session-export-btn"
            onClick={handleExportMarkdown}
            className="p-2 rounded-xl bg-[#17140f] hover:bg-[#221d16] border border-[#2e261c] text-stone-400 hover:text-stone-200 transition-colors cursor-pointer"
            title="Export as Markdown"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Delete button */}
          <button
            id="session-delete-btn"
            onClick={() => setDeleteConfirmOpen(true)}
            className="p-2 rounded-xl bg-[#17140f] hover:bg-rose-950/40 border border-[#2e261c] hover:border-rose-800 text-stone-400 hover:text-rose-300 transition-colors cursor-pointer"
            title="Delete this reflection"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mood Resonance & Philosophical Lens Toolbar */}
      <div className="px-4 py-2 border-b border-[#201c15] bg-[#0e0c0a]/60 backdrop-blur flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Mood Resonance Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-stone-500 font-display shrink-0">
            Resonance:
          </span>
          {MOODS.map((m) => {
            const isSelected = selectedMood === m.id;
            return (
              <button
                key={m.id}
                id={`mood-select-${m.id}`}
                onClick={() => handleSelectMood(m.id)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-all cursor-pointer shrink-0 ${
                  isSelected
                    ? `${m.bg} ${m.border} ${m.color} shadow-sm shadow-amber-500/10 scale-105`
                    : 'bg-transparent border-transparent text-stone-500 hover:text-stone-300 hover:bg-stone-900/60'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Philosophical Lens Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-stone-500 font-display">
            Lens:
          </span>
          <select
            id="philosophical-lens-select"
            value={selectedLens}
            onChange={(e) => handleSelectLens(e.target.value as PhilosophicalLens)}
            className="bg-[#17140f] border border-[#2e261c] text-amber-200/90 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-amber-500/50 cursor-pointer font-serif"
          >
            {PHILOSOPHICAL_LENSES.map((lens) => (
              <option key={lens.id} value={lens.id}>
                {lens.label} ({lens.author})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Conversation & Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 max-w-4xl mx-auto w-full">
        {/* Executive Summary Card (if generated) */}
        {session.summary && session.summary.topic && (
          <div className="p-5 rounded-2xl bg-[#15120e] border border-[#332a1e] shadow-lg text-stone-200">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-800/80">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-400" />
                <h3 className="font-serif font-bold text-sm text-stone-100">Synthesized Reflection Summary</h3>
              </div>
              <span className="text-[10px] font-mono text-stone-500">
                {new Date(session.summary.generatedAt || session.updatedAt).toLocaleDateString()}
              </span>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div>
                <span className="font-semibold text-amber-300 font-display">Core Topic: </span>
                <span className="text-stone-300">{session.summary.topic}</span>
              </div>

              {session.summary.keyThemes && session.summary.keyThemes.length > 0 && (
                <div>
                  <span className="font-semibold text-amber-300 font-display block mb-1">Key Themes:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {session.summary.keyThemes.map((th, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-stone-900 text-stone-300 border border-stone-800 text-[11px]">
                        • {th}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {session.summary.decisions && session.summary.decisions.length > 0 && (
                <div>
                  <span className="font-semibold text-amber-300 font-display block mb-1">Breakthroughs & Decisions:</span>
                  <ul className="list-disc list-inside space-y-0.5 text-stone-300 pl-1">
                    {session.summary.decisions.map((dec, i) => (
                      <li key={i}>{dec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {session.summary.nextSteps && session.summary.nextSteps.length > 0 && (
                <div>
                  <span className="font-semibold text-amber-300 font-display block mb-1">Action Horizons:</span>
                  <ul className="list-disc list-inside space-y-0.5 text-stone-300 pl-1">
                    {session.summary.nextSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty state when no messages */}
        {messages.length === 0 && (
          <div className="py-12 sm:py-16 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/5">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-serif font-bold text-stone-100">Your Reflection Space</h3>
            <p className="mt-2 text-xs sm:text-sm text-stone-400 leading-relaxed font-light">
              Speak or write whatever is on your mind. Gemini will guide your inquiry through your chosen philosophical lens with zero judgment.
            </p>

            {/* Quick starter prompts */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
              <button
                onClick={() => handleSendMessage('What is the root cause of the friction I am feeling today, and what is within my control?')}
                className="p-3 rounded-xl bg-[#14120e] hover:bg-[#1f1a14] border border-[#2b251d] text-xs text-stone-300 hover:text-amber-200 transition-all cursor-pointer"
              >
                <span className="font-semibold block text-amber-400 mb-0.5 font-display">Stoic Check-in</span>
                "What is within my direct control today?"
              </button>
              <button
                onClick={() => handleSendMessage('Help me break down my current dilemma into first principles and clear next actions.')}
                className="p-3 rounded-xl bg-[#14120e] hover:bg-[#1f1a14] border border-[#2b251d] text-xs text-stone-300 hover:text-amber-200 transition-all cursor-pointer"
              >
                <span className="font-semibold block text-amber-400 mb-0.5 font-display">Strategic Clarity</span>
                "Help me deconstruct my current dilemma."
              </button>
            </div>
          </div>
        )}

        {/* Message Feed */}
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isPlaying = playingMessageId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} group animate-in fade-in duration-200`}
            >
              {/* Message Header info */}
              <div className="flex items-center gap-2 mb-1 px-1 text-[11px] text-stone-500">
                <span className="font-medium text-stone-400 font-serif">
                  {isUser ? 'You' : `Gemini (${msg.mode || 'Reflection'})`}
                </span>
                <span>•</span>
                <span className="font-mono">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                {msg.metadata?.modelUsed && (
                  <span className="text-[10px] font-mono text-amber-500/70">
                    [{msg.metadata.modelUsed}]
                  </span>
                )}
              </div>

              {/* Message Bubble */}
              <div
                className={`relative max-w-2xl p-4 sm:p-5 rounded-2xl transition-all shadow-sm ${
                  isUser
                    ? 'bg-[#231d16] border border-[#3d3224] text-stone-100 rounded-tr-none'
                    : 'bg-[#15130f] border border-[#2a241b] text-stone-200 rounded-tl-none markdown-body'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed font-normal">
                    {msg.content}
                  </p>
                ) : (
                  <div>
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                )}

                {/* Message action tools */}
                <div className="mt-2.5 pt-2 border-t border-stone-800/40 flex items-center justify-between gap-2 text-[11px] text-stone-500">
                  <div className="flex items-center gap-2">
                    {!isUser && (
                      <button
                        onClick={() => handleToggleSpeak(msg.id, msg.content)}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                          isPlaying
                            ? 'bg-amber-500/20 text-amber-300 font-medium'
                            : 'hover:text-stone-300 hover:bg-stone-800/60'
                        }`}
                        title={isPlaying ? 'Stop reading' : 'Listen to reflection (TTS)'}
                      >
                        {isPlaying ? <VolumeX className="w-3.5 h-3.5 text-amber-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>{isPlaying ? 'Pause' : 'Listen'}</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleCopyText(msg.id, msg.content)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:text-stone-300 hover:bg-stone-800/60 transition-colors cursor-pointer"
                      title="Copy content"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isProcessing && (
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#14120e] border border-[#2b251d] max-w-sm text-xs text-stone-400 animate-pulse">
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
            <span className="font-serif">Gemini is synthesizing with {selectedLens} lens...</span>
          </div>
        )}

        {/* Error Notification */}
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium">{errorMessage}</p>
              <button
                onClick={() => handleSendMessage()}
                className="mt-2 text-xs font-semibold text-rose-300 underline hover:text-white cursor-pointer"
              >
                Retry Request
              </button>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Controls Footer */}
      <footer className="p-3 sm:p-4 border-t border-[#231f18] bg-[#0e0c0a] shrink-0 z-30 max-w-4xl mx-auto w-full">
        {/* Mode Selector Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2 border-b border-[#231e17]">
          {MODES.map((m) => {
            const Icon = m.icon;
            const isSelected = selectedMode === m.id;
            return (
              <button
                key={m.id}
                id={`mode-tab-${m.id}`}
                onClick={() => setSelectedMode(m.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-400 text-stone-950 font-bold shadow-md shadow-amber-500/10'
                    : 'bg-[#17140f] border border-[#2a241b] text-stone-400 hover:text-stone-200 hover:bg-[#201b14]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}

          {/* Summarize button shortcut */}
          <button
            id="session-summarize-btn"
            onClick={handleGenerateSummary}
            disabled={messages.length === 0 || isSummarizing}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold whitespace-nowrap transition-all disabled:opacity-40 cursor-pointer"
            title="Synthesize structured takeaways and action items"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{isSummarizing ? 'Synthesizing...' : 'Synthesize Summary'}</span>
          </button>
        </div>

        {/* Text Input Area */}
        <div className="relative rounded-2xl bg-[#14120e] border border-[#2b251d] focus-within:border-amber-500/50 shadow-lg transition-all">
          <textarea
            ref={textareaRef}
            id="journal-input-textarea"
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isRecording
                ? 'Listening to your voice... (speak freely)'
                : MODES.find((m) => m.id === selectedMode)?.hint || 'Write your thought...'
            }
            className="w-full bg-transparent px-4 pt-3 pb-12 text-sm text-stone-100 placeholder-stone-500 focus:outline-none resize-none leading-relaxed font-sans"
          />

          {/* Bottom input action toolbar */}
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              {/* Mic Dictation Button */}
              <button
                id="voice-dictation-btn"
                type="button"
                onClick={handleToggleRecording}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                  isRecording
                    ? 'bg-rose-950/60 border-rose-500 text-rose-300 animate-mic-pulse'
                    : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
                title={isRecording ? 'Stop voice dictation' : 'Start voice dictation'}
              >
                {isRecording ? <MicOff className="w-3.5 h-3.5 text-rose-400" /> : <Mic className="w-3.5 h-3.5 text-amber-400" />}
                <span>{isRecording ? 'Recording...' : 'Voice'}</span>
              </button>

              {/* Personal memory checkbox */}
              <label className="hidden sm:flex items-center gap-1.5 text-stone-400 hover:text-stone-200 cursor-pointer text-[11px]">
                <input
                  type="checkbox"
                  checked={useMemoryContext}
                  onChange={(e) => setUseMemoryContext(e.target.checked)}
                  className="rounded border-stone-700 bg-stone-900 text-amber-500 focus:ring-0 cursor-pointer"
                />
                <span>Include Past Insights Context</span>
              </label>
            </div>

            {/* Send Button */}
            <button
              id="journal-send-btn"
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!inputText.trim() || isProcessing}
              className="flex items-center justify-center p-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold transition-all disabled:opacity-40 disabled:hover:bg-amber-400 cursor-pointer shadow-md shadow-amber-500/20"
              title="Send to Gemini (Enter)"
            >
              <Send className="w-4 h-4 text-stone-950" />
            </button>
          </div>
        </div>
      </footer>

      {/* Contemplative Oracle Modal */}
      <ContemplativeOracleModal
        isOpen={oracleOpen}
        onClose={() => setOracleOpen(false)}
        onSelectPrompt={(promptText) => handleSendMessage(promptText)}
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="p-6 rounded-2xl bg-[#17140f] border border-stone-800 max-w-sm w-full text-stone-200 space-y-4">
            <h3 className="font-serif font-bold text-base text-stone-100">Delete this reflection?</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              This will permanently delete this journal entry and all its messages from your private Firestore database.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 text-xs font-medium text-stone-400 hover:text-stone-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="confirm-delete-session-btn"
                onClick={async () => {
                  if (!user) return;
                  await deleteJournalSession(user.uid, session.id);
                  setDeleteConfirmOpen(false);
                  onSessionDeleted();
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-xl cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
