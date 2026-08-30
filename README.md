# Personal Gemini Journal 📓✨

A secure, private, AI-powered reflective journal that combines **Google Authentication**, **Firestore User Data Isolation**, **Server-Side Gemini AI integration**, and **Multi-Mode Reflection Tools**.

---

## 🌟 Application Features

1. **Strict User Data Isolation**:
   - Every journal session, message, and AI summary is stored strictly under `users/{uid}/sessions/{sessionId}`.
   - Enforced by production Firestore Security Rules: `request.auth.uid == userId`.
   - User A can never query, read, modify, or delete User B's journal entries.

2. **Server-Side Gemini AI Security**:
   - Zero Gemini API keys are exposed to client JavaScript.
   - All AI interactions pass through authenticated Express server endpoints (`/api/ai/chat`, `/api/ai/summarize`).
   - Every server-side request verifies the client's Firebase JWT ID Token using the Firebase Admin SDK to derive the caller's true UID.

3. **5 Specialized AI Reflection Modes**:
   - 🧠 **Reflect**: Deep, exploratory psychological questioning to uncover root causes and emotions.
   - 📄 **Summarize**: Synthesizes session topics, key themes, decisions, and next steps into structured JSON.
   - 💡 **Brainstorm**: Explores creative angles, alternatives, and distinct perspectives.
   - 🎯 **Action Plan**: Translates scattered thoughts into prioritized, phased (immediate/short/long-term) execution roadmaps.
   - 💬 **Ask Gemini**: Empathetic, open-ended dialogue and journaling companion.
   - 📜 **Controlled Personal Memory**: Securely cross-references summaries from the user's *own* past reflections when explicitly enabled (never cross-contaminates with other users).

4. **Search, Tags & Favorites**:
   - Instant search across session titles, tags, and AI summary themes.
   - Tag taxonomy system (`#Career`, `#Mindset`, `#Goals`, `#Reflection`).
   - Star favorite breakthrough entries.

5. **Personal Journal Insights**:
   - Private frequency activity chart (past 7 days) rendered using Recharts.
   - Monthly velocity tracking, favorite counts, and topic distribution metrics.

6. **Automated Live Security Audit Suite**:
   - In-app interactive security testing panel that actively runs test cases against the live Firestore instance and backend API.

---

## 🛡️ Agentic Threat Modeling & Countermeasures

| Threat Zone | Identified Attack Vector / Scenario | Countermeasure & Implementation |
| :--- | :--- | :--- |
| **1. Input Surfaces** | Malformed JSON payloads, oversized prompt injection, adversarial system overrides | Strict **Zod schema validation** (`chatRequestSchema`, `summarizeRequestSchema`), character bounds, defensive null-safe destructuring, and explicit system role pinning. |
| **2. Planning & Reasoning** | System instruction bypass, jailbreaks trying to access other user sessions | Clear immutable system instructions prepended to every model call instructing Gemini that it is an introspective journal companion bound strictly to the current session. |
| **3. Tool & Execution Sink** | Server-Side Request Forgery (SSRF), privilege escalation, shell injection | Zero shell execution in runtime; zero dynamic `eval()`; only strongly-typed HTTP calls to Gemini via official `@google/genai` TypeScript SDK. |
| **4. Memory & State** | Cross-user data leakage, unauthorized read/write to other user reflection archives | **Owner-bound Firestore Security Rules** (`request.auth.uid == userId`) ensuring only the authenticated author can query or modify their subcollections. |
| **5. Inter-System Comm** | Gemini API key extraction from browser bundles, forged identity claims | API key exclusively resides server-side in Node.js runtime (`process.env.GEMINI_API_KEY`); client requests authenticated via Firebase ID Token verified by `firebase-admin/auth`. |

---

## 🏗️ Architecture Diagram

```text
                     Client Browser
                           │
                           ▼
                 ┌───────────────────┐
                 │  React 19 + Vite  │
                 └─────────┬─────────┘
                           │
                    Google Sign-In
                           │
                           ▼
                 ┌───────────────────┐
                 │   Firebase Auth   │
                 └─────────┬─────────┘
                           │
                       User UID
                           │
            ┌──────────────┴──────────────┐
            ▼                             ▼
  ┌───────────────────┐         ┌───────────────────┐
  │  Cloud Firestore  │         │  Secure Express   │
  │ (users/{uid}/...) │         │  Backend Server   │
  └───────────────────┘         └─────────┬─────────┘
                                          │ Verify JWT Token
                                          ▼
                                ┌───────────────────┐
                                │  Gemini Flash API │
                                │ (Server-side key) │
                                └───────────────────┘
```

---

## 🔒 Firestore Security Rules

Deployed to protect all user documents:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // User profile isolation
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      
      // User journal sessions isolation
      match /sessions/{sessionId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
        
        // User journal session messages isolation
        match /messages/{messageId} {
          allow read, write: if request.auth != null && request.auth.uid == userId;
        }
      }
    }
    
    // Explicit denial for all other global paths
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 🔑 Environment Variables & Secret Configuration

Copy `.env.example` to your operational environment:

```bash
# Server-side Secrets (Never expose to browser)
GEMINI_API_KEY="your-gemini-api-key"

# Client-side Public Config (Firebase Web App)
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_APP_ID="your-app-id"
VITE_FIREBASE_API_KEY="your-firebase-web-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_FIREBASE_DATABASE_ID="your-database-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
```

### Google Cloud Secret Manager Setup

```bash
# Create and populate secret in Google Cloud Secret Manager
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Grant Cloud Run service account access
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 🚀 Local Development

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start Full-Stack Development Server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

3. **Build for Production**:
   ```bash
   npm run build
   ```

4. **Start Production Server**:
   ```bash
   npm run start
   ```

---

## ☁️ Google Cloud Run Deployment

Deploy with automatic container build and verification labels:

```bash
# Deploy service to Cloud Run
gcloud run deploy personal-gemini-journal \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest

# Register required campaign verification label
gcloud run services update personal-gemini-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## 🧪 Security & Verification Walkthrough

Execute the following test cases in the app's built-in **"Security Audit & Test"** modal:

1. **User Data Isolation Test**:
   - Attempt to read `/users/victim_alien_uid/sessions/fake`.
   - *Expected Result*: Firestore permission denied error.
2. **Unauthenticated API Access Test**:
   - Send `POST /api/ai/chat` without a Bearer token.
   - *Expected Result*: HTTP 401 Unauthorized.
3. **Forged Token Test**:
   - Send `POST /api/ai/chat` with invalid Bearer token.
   - *Expected Result*: HTTP 401 Token verification failed.
4. **Client Key Leakage Test**:
   - Inspect client window and bundle properties for `GEMINI_API_KEY`.
   - *Expected Result*: Key is null / undefined in browser scope.
5. **Input Validation Test**:
   - Send malformed schema payload to backend API.
   - *Expected Result*: HTTP 400 Bad Request with Zod validation details.
