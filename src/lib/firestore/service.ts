import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/client';
import type { JournalSession, JournalMessage, UserProfile, SessionSummary } from '../../types';

// Utility to recursively strip undefined fields from objects before saving to Firestore
export function sanitizePayload<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Save or update user profile upon login
 */
export async function syncUserProfile(user: { uid: string; email: string | null; displayName: string | null; photoURL: string | null }): Promise<void> {
  if (!user.uid) return;
  const userRef = doc(db, 'users', user.uid);
  const now = Date.now();
  
  const existing = await getDoc(userRef);
  if (!existing.exists()) {
    const profile: UserProfile = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      createdAt: now,
      lastLoginAt: now,
    };
    await setDoc(userRef, sanitizePayload(profile));
  } else {
    await updateDoc(userRef, sanitizePayload({
      displayName: user.displayName,
      photoURL: user.photoURL,
      lastLoginAt: now,
    }));
  }
}

/**
 * Subscribe to all sessions of current user
 */
export function subscribeToUserSessions(
  uid: string,
  onData: (sessions: JournalSession[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const sessionsCol = collection(db, 'users', uid, 'sessions');
  const q = query(sessionsCol, orderBy('updatedAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const sessions: JournalSession[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: uid,
          title: data.title || 'Untitled Session',
          summary: data.summary || undefined,
          tags: Array.isArray(data.tags) ? data.tags : [],
          isFavorite: Boolean(data.isFavorite),
          mood: data.mood || undefined,
          lens: data.lens || undefined,
          wordCount: typeof data.wordCount === 'number' ? data.wordCount : undefined,
          createdAt: Number(data.createdAt) || Date.now(),
          updatedAt: Number(data.updatedAt) || Date.now(),
          messageCount: data.messageCount || 0,
          lastMessageSnippet: data.lastMessageSnippet || '',
        };
      });
      onData(sessions);
    },
    (err) => {
      console.error('Firestore subscribeToUserSessions error:', err);
      onError(err);
    }
  );
}

/**
 * Create a new journal session
 */
export async function createJournalSession(
  uid: string,
  title: string = 'New Reflection',
  tags: string[] = ['Reflection'],
  mood?: string,
  lens?: string
): Promise<string> {
  const sessionsCol = collection(db, 'users', uid, 'sessions');
  const sessionDoc = doc(sessionsCol);
  const now = Date.now();

  const newSession: JournalSession = {
    id: sessionDoc.id,
    userId: uid,
    title: title.trim() || 'New Reflection',
    tags,
    isFavorite: false,
    mood: mood as any,
    lens: lens as any,
    createdAt: now,
    updatedAt: now,
    messageCount: 0,
    lastMessageSnippet: '',
  };

  await setDoc(sessionDoc, sanitizePayload(newSession));
  return sessionDoc.id;
}

/**
 * Update session metadata (title, tags, favorite, summary, mood, lens)
 */
export async function updateSessionMetadata(
  uid: string,
  sessionId: string,
  updates: Partial<Pick<JournalSession, 'title' | 'tags' | 'isFavorite' | 'summary' | 'lastMessageSnippet' | 'messageCount' | 'mood' | 'lens' | 'wordCount'>>
): Promise<void> {
  const sessionDoc = doc(db, 'users', uid, 'sessions', sessionId);
  const payload = {
    ...updates,
    updatedAt: Date.now(),
  };
  await updateDoc(sessionDoc, sanitizePayload(payload));
}

/**
 * Delete a session and its subcollection messages
 */
export async function deleteJournalSession(uid: string, sessionId: string): Promise<void> {
  // Delete subcollection messages first
  const messagesCol = collection(db, 'users', uid, 'sessions', sessionId, 'messages');
  const msgSnap = await getDocs(messagesCol);
  const deletePromises = msgSnap.docs.map((d) => deleteDoc(d.ref));
  await Promise.all(deletePromises);

  // Delete session document
  const sessionDoc = doc(db, 'users', uid, 'sessions', sessionId);
  await deleteDoc(sessionDoc);
}

/**
 * Subscribe to messages of a specific session
 */
export function subscribeToSessionMessages(
  uid: string,
  sessionId: string,
  onData: (messages: JournalMessage[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const messagesCol = collection(db, 'users', uid, 'sessions', sessionId, 'messages');
  const q = query(messagesCol, orderBy('timestamp', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const messages: JournalMessage[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          role: data.role === 'user' ? 'user' : 'gemini',
          content: data.content || '',
          timestamp: Number(data.timestamp) || Date.now(),
          mode: data.mode,
          metadata: data.metadata,
        };
      });
      onData(messages);
    },
    (err) => {
      console.error('Firestore subscribeToSessionMessages error:', err);
      onError(err);
    }
  );
}

/**
 * Add a message to a session and update session messageCount / snippet
 */
export async function addJournalMessage(
  uid: string,
  sessionId: string,
  role: 'user' | 'gemini',
  content: string,
  mode?: string,
  metadata?: any
): Promise<string> {
  const messagesCol = collection(db, 'users', uid, 'sessions', sessionId, 'messages');
  const msgDoc = doc(messagesCol);
  const now = Date.now();

  const message: JournalMessage = {
    id: msgDoc.id,
    role,
    content,
    timestamp: now,
    mode: mode as any,
    metadata,
  };

  await setDoc(msgDoc, sanitizePayload(message));

  // Update session updatedAt and snippet
  const sessionDoc = doc(db, 'users', uid, 'sessions', sessionId);
  const snippet = content.slice(0, 80) + (content.length > 80 ? '...' : '');
  
  await updateDoc(sessionDoc, sanitizePayload({
    updatedAt: now,
    lastMessageSnippet: snippet,
  }));

  return msgDoc.id;
}

/**
 * Delete a single message from a session
 */
export async function deleteJournalMessage(
  uid: string,
  sessionId: string,
  messageId: string
): Promise<void> {
  const msgDoc = doc(db, 'users', uid, 'sessions', sessionId, 'messages', messageId);
  await deleteDoc(msgDoc);
}

/**
 * Delete all journal data for current user (GDPR / Privacy Compliance)
 */
export async function deleteAllUserData(uid: string): Promise<void> {
  const sessionsCol = collection(db, 'users', uid, 'sessions');
  const sessionsSnap = await getDocs(sessionsCol);
  
  for (const sessionDoc of sessionsSnap.docs) {
    await deleteJournalSession(uid, sessionDoc.id);
  }

  const userRef = doc(db, 'users', uid);
  await deleteDoc(userRef);
}

/**
 * Retrieve summaries from user's other sessions for controlled personal memory
 */
export async function getUserPastSummaries(uid: string, excludeSessionId?: string, limitCount = 6): Promise<Array<{ title: string; summary: SessionSummary; updatedAt: number }>> {
  const sessionsCol = collection(db, 'users', uid, 'sessions');
  const q = query(sessionsCol, orderBy('updatedAt', 'desc'));
  const snap = await getDocs(q);
  
  const results: Array<{ title: string; summary: SessionSummary; updatedAt: number }> = [];
  for (const d of snap.docs) {
    if (d.id === excludeSessionId) continue;
    const data = d.data();
    if (data.summary && data.summary.topic) {
      results.push({
        title: data.title || 'Untitled Reflection',
        summary: data.summary,
        updatedAt: Number(data.updatedAt) || 0,
      });
      if (results.length >= limitCount) break;
    }
  }
  return results;
}
