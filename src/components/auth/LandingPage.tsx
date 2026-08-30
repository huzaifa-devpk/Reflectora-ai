import React, { useState } from 'react';
import { 
  Sparkles, 
  Shield, 
  Lock, 
  Brain, 
  ArrowRight, 
  CheckCircle2, 
  Flame, 
  CloudRain, 
  Disc, 
  Volume2, 
  BookOpen, 
  Compass, 
  KeyRound, 
  Scale, 
  Target 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { soundscape, type SoundscapeType } from '../../lib/audio/soundscape';

interface LandingPageProps {
  onGetStarted: () => void;
  onExploreDemoLogin?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = () => {
  const { loginWithGoogle, loading, error } = useAuth();
  const [demoAudio, setDemoAudio] = useState<SoundscapeType>('off');

  const toggleSoundscapeDemo = (type: SoundscapeType) => {
    if (demoAudio === type) {
      soundscape.stop();
      setDemoAudio('off');
    } else {
      soundscape.play(type);
      setDemoAudio(type);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0b09] text-stone-100 flex flex-col sanctuary-bg selection:bg-amber-500/25 selection:text-amber-200">
      {/* Top Header */}
      <header className="border-b border-[#231f18] bg-[#0c0b09]/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 text-stone-950">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-base tracking-wider text-amber-200">GEMINI SANCTUARY</span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-full font-mono">
                Isolated Journal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              id="landing-header-signin-btn"
              onClick={loginWithGoogle}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-stone-200 bg-stone-900/90 hover:bg-stone-800 border border-stone-700/80 rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-sm"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"/>
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"/>
                <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.2-2.1.4-2.8L1.9 6.3C.7 8.7 0 10.3 0 12s.7 3.3 1.9 5.7l3.7-2.9z"/>
                <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16c1.8 3.7 5.6 7 10.1 7z"/>
              </svg>
              <span>{loading ? 'Connecting...' : 'Sign In with Google'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero */}
      <main className="flex-1 flex flex-col justify-center max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-800 text-red-300 text-xs max-w-md mx-auto">
            {error}
          </div>
        )}

        {/* Security badge pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#181510] border border-[#332a1e] text-xs font-medium text-amber-300/90 mx-auto mb-8 shadow-sm">
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span>Zero-Knowledge Isolation & Server-Side Gemini Architecture</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-serif font-bold tracking-tight text-stone-100 max-w-4xl mx-auto leading-[1.1]">
          Turn Amorphous Thought Into <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-300">Structured Wisdom.</span>
        </h1>

        <p className="mt-6 text-base sm:text-xl text-stone-400 max-w-2xl mx-auto font-light leading-relaxed">
          An intimate, sanctuary-grade reflective journal pairing classical philosophical lenses with cutting-edge Gemini reasoning — anchored in zero-compromise security rules.
        </p>

        {/* Primary CTA */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            id="landing-hero-google-login-btn"
            onClick={loginWithGoogle}
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 text-base font-bold text-stone-950 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 rounded-2xl shadow-xl shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"/>
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"/>
              <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.2-2.1.4-2.8L1.9 6.3C.7 8.7 0 10.3 0 12s.7 3.3 1.9 5.7l3.7-2.9z"/>
              <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16c1.8 3.7 5.6 7 10.1 7z"/>
            </svg>
            <span>{loading ? 'Authenticating with Google...' : 'Enter Your Sanctuary'}</span>
            <ArrowRight className="w-4 h-4 text-stone-950" />
          </button>
        </div>

        <p className="mt-4 text-xs text-stone-500 font-mono">
          Federated Google Auth • Isolated Firestore documents • Zero client API keys
        </p>

        {/* Interactive Soundscape Sampler */}
        <div className="mt-14 p-4 rounded-2xl bg-[#14120e] border border-[#2b251d] max-w-xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2.5 text-xs text-stone-300">
            <Volume2 className="w-4 h-4 text-amber-400" />
            <span className="font-serif italic">Try Sanctuary Ambience:</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleSoundscapeDemo('rain')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer ${
                demoAudio === 'rain'
                  ? 'bg-sky-950/60 border-sky-500/60 text-sky-200'
                  : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200'
              }`}
            >
              <CloudRain className="w-3.5 h-3.5 text-sky-400" />
              <span>Rain</span>
            </button>
            <button
              onClick={() => toggleSoundscapeDemo('hearth')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer ${
                demoAudio === 'hearth'
                  ? 'bg-amber-950/60 border-amber-500/60 text-amber-200'
                  : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>Hearth</span>
            </button>
            <button
              onClick={() => toggleSoundscapeDemo('zen')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer ${
                demoAudio === 'zen'
                  ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                  : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200'
              }`}
            >
              <Disc className="w-3.5 h-3.5 text-emerald-400" />
              <span>432Hz</span>
            </button>
          </div>
        </div>

        {/* 3 Pillars Grid */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="p-6 rounded-2xl bg-[#14120e] border border-[#2b251d] shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4 border border-amber-500/20">
              <Scale className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-stone-100 mb-2">Philosophical Lenses</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              Examine dilemmas through Stoicism (Marcus Aurelius), Socratic Inquiry, Empathetic Humanism (Carl Rogers), or Strategic First Principles.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#14120e] border border-[#2b251d] shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4 border border-amber-500/20">
              <Brain className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-stone-100 mb-2">Resilient Gemini Engine</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              Backed by Gemini 3.6 Flash with automated fallback laddering, structured summarization, voice dictation, and speech synthesis audio playback.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#14120e] border border-[#2b251d] shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4 border border-amber-500/20">
              <KeyRound className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-stone-100 mb-2">Owner-Bound Isolation</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              Every document is strictly locked to your unique Firebase UID with server-enforced Firestore Security Rules and backend JWT verification.
            </p>
          </div>
        </div>

        {/* Security Architecture Verification Box */}
        <div className="mt-16 p-8 rounded-3xl bg-[#14120e] border border-[#2a241b] text-left">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-serif font-semibold text-stone-200">Enforced Cloud Security Standard</h2>
              <p className="text-xs text-stone-400">Zero-trust boundary between client, database, and AI service</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-4 bg-[#0c0b09] rounded-xl border border-[#262118]">
              <div className="text-amber-400 font-sans font-medium mb-1">Firestore Document Ownership:</div>
              <p className="text-stone-300">users/{'{uid}'}/sessions/{'{id}'} ➔ allow read, write: if request.auth.uid == uid</p>
            </div>
            <div className="p-4 bg-[#0c0b09] rounded-xl border border-[#262118]">
              <div className="text-amber-400 font-sans font-medium mb-1">Backend Token Verification:</div>
              <p className="text-stone-300">Authorization: Bearer {'{JWT}'} ➔ Firebase Admin SDK verifyIdToken()</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#231f18] py-8 text-center text-xs text-stone-500">
        <p>Personal Gemini Sanctuary • End-to-End User Isolated Cloud Architecture</p>
      </footer>
    </div>
  );
};
