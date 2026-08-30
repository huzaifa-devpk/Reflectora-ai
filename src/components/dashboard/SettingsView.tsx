import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Trash2, 
  LogOut, 
  User, 
  ArrowLeft, 
  Lock, 
  AlertTriangle, 
  Download, 
  CheckCircle2, 
  ExternalLink 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { deleteAllUserData } from '../../lib/firestore/service';
import type { JournalSession } from '../../types';

interface SettingsViewProps {
  sessions: JournalSession[];
  onBackToJournal: () => void;
  onDataPurged: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  sessions,
  onBackToJournal,
  onDataPurged,
}) => {
  const { user, logout } = useAuth();
  const [purgeConfirmText, setPurgeConfirmText] = useState('');
  const [isPurging, setIsPurging] = useState(false);
  const [purgeError, setPurgeError] = useState<string | null>(null);
  const [purgeSuccess, setPurgeSuccess] = useState(false);

  const handleExportData = () => {
    const exportObject = {
      user: {
        uid: user?.uid,
        email: user?.email,
        displayName: user?.displayName,
      },
      exportedAt: new Date().toISOString(),
      sessionsCount: sessions.length,
      sessions,
    };

    const blob = new Blob([JSON.stringify(exportObject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `personal-gemini-journal-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePurgeAllData = async () => {
    if (!user || purgeConfirmText !== 'DELETE') return;
    setIsPurging(true);
    setPurgeError(null);

    try {
      await deleteAllUserData(user.uid);
      setPurgeSuccess(true);
      setTimeout(() => {
        onDataPurged();
      }, 1500);
    } catch (err: any) {
      console.error('Failed to purge data:', err);
      setPurgeError(err.message || 'Failed to purge your data.');
    } finally {
      setIsPurging(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen bg-stone-950 text-stone-100 overflow-y-auto">
      {/* Header */}
      <header className="p-4 border-b border-stone-800 bg-stone-900/60 backdrop-blur shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-3 pl-10 md:pl-0">
          <button
            onClick={onBackToJournal}
            className="p-1.5 rounded-lg bg-stone-800 text-stone-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="font-serif font-bold text-lg text-stone-100">Account & Privacy Settings</h2>
            <p className="text-xs text-stone-500">Manage your identity, data sovereignty, and security posture</p>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-3xl mx-auto p-4 sm:p-8 space-y-8 w-full">
        {/* User Identity Profile */}
        <div className="p-6 rounded-2xl bg-stone-900/80 border border-stone-800 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-stone-800">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center text-lg font-bold">
              {user?.displayName ? user.displayName[0].toUpperCase() : 'U'}
            </div>
            <div>
              <h3 className="font-serif font-semibold text-base text-stone-100">
                {user?.displayName || 'Authenticated User'}
              </h3>
              <p className="text-xs text-stone-400 font-mono">{user?.email || 'Google Sign-In'}</p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-stone-800/60">
              <span className="text-stone-400">Authenticated UID:</span>
              <span className="font-mono text-stone-300 select-all">{user?.uid}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-stone-800/60">
              <span className="text-stone-400">Authentication Provider:</span>
              <span className="text-stone-300">Firebase Auth (Google Federated Identity)</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-stone-400">Isolation Scope:</span>
              <span className="text-emerald-400 font-medium">100% User-Scoped Database Path</span>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={logout}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-stone-200 bg-stone-800 hover:bg-stone-700 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out of Account</span>
            </button>
          </div>
        </div>

        {/* Data Export Sovereignty */}
        <div className="p-6 rounded-2xl bg-stone-900/80 border border-stone-800 space-y-3">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-amber-400" />
            <h3 className="font-serif font-semibold text-base text-stone-100">Data Sovereignty & Export</h3>
          </div>
          <p className="text-xs text-stone-400 leading-relaxed">
            Download an offline JSON copy of all your journal sessions, AI summaries, and reflection messages at any time.
          </p>
          <div className="pt-2">
            <button
              onClick={handleExportData}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export My Journal Data ({sessions.length} sessions)</span>
            </button>
          </div>
        </div>

        {/* Privacy & Zero Leakage Guarantees */}
        <div className="p-6 rounded-2xl bg-stone-900/80 border border-stone-800 space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-400" />
            <h3 className="font-serif font-semibold text-base text-stone-100">Privacy & Security Enforcement</h3>
          </div>
          <div className="space-y-2 text-xs text-stone-400 leading-relaxed">
            <p className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Firestore Security Rules:</strong> Direct database queries are protected by <code className="text-stone-300 font-mono">request.auth.uid == userId</code> path rules.</span>
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Server-Side Token Verification:</strong> All Gemini API requests pass through an authenticated backend route using Firebase Admin SDK to decode JWT claims.</span>
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>No Shared Collections:</strong> Journal entries are stored under individual user subcollections (<code className="text-stone-300 font-mono">users/{'{uid}'}/sessions</code>).</span>
            </p>
          </div>
        </div>

        {/* GDPR / Purge Data Section */}
        <div className="p-6 rounded-2xl bg-red-950/20 border border-red-900/60 space-y-4">
          <div className="flex items-center gap-2 text-red-400">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-serif font-semibold text-base">Danger Zone: Delete All Journal Data</h3>
          </div>
          <p className="text-xs text-stone-400 leading-relaxed">
            Permanently erase your user profile and all journal reflections, messages, and AI summaries from Cloud Firestore. This operation is immediate and irreversible.
          </p>

          {purgeSuccess ? (
            <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs">
              All journal entries successfully erased.
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {purgeError && (
                <div className="p-2.5 rounded-lg bg-red-950/80 border border-red-800 text-red-300 text-xs">
                  {purgeError}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  id="purge-confirm-input"
                  type="text"
                  placeholder="Type DELETE to confirm"
                  value={purgeConfirmText}
                  onChange={(e) => setPurgeConfirmText(e.target.value)}
                  className="px-3 py-2 text-xs bg-stone-950 border border-red-900/80 rounded-lg text-stone-200 focus:outline-none focus:border-red-500 w-48 font-mono"
                />
                <button
                  id="purge-all-data-btn"
                  onClick={handlePurgeAllData}
                  disabled={purgeConfirmText !== 'DELETE' || isPurging}
                  className="px-4 py-2 text-xs font-semibold bg-red-700 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-40 disabled:hover:bg-red-700 cursor-pointer"
                >
                  {isPurging ? 'Purging...' : 'Permanently Delete All Data'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
