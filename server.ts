import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { initializeApp, getApps, getApp, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { generateContentWithFallback } from './src/server/gemini';
import firebaseConfigJson from './firebase-applet-config.json';

// Initialize Firebase Admin lazily
let firebaseAdminApp: App | null = null;

function getFirebaseAdmin(): App {
  if (!firebaseAdminApp) {
    const existingApps = getApps();
    if (existingApps.length > 0 && existingApps[0]) {
      firebaseAdminApp = existingApps[0];
    } else {
      firebaseAdminApp = initializeApp({
        projectId: firebaseConfigJson.projectId || process.env.VITE_FIREBASE_PROJECT_ID,
      });
    }
  }
  return firebaseAdminApp;
}

// Interface for authenticated request
export interface AuthenticatedRequest extends Request {
  userUid?: string;
  userEmail?: string;
}

/**
 * Authentication Middleware: Extracts and validates Firebase ID Token
 * Ensures all protected routes derive user identity strictly from verified token
 */
async function authenticateFirebaseToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: Missing or malformed Bearer authorization token',
    });
    return;
  }

  const idToken = authHeader.split('Bearer ')[1]?.trim();
  if (!idToken) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: Empty token provided',
    });
    return;
  }

  try {
    const adminApp = getFirebaseAdmin();
    const auth = getAuth(adminApp);
    const decodedToken = await auth.verifyIdToken(idToken);
    
    if (!decodedToken || !decodedToken.uid) {
      res.status(401).json({ success: false, error: 'Unauthorized: Invalid token claims' });
      return;
    }

    req.userUid = decodedToken.uid;
    req.userEmail = decodedToken.email;
    next();
  } catch (err: any) {
    console.error('Firebase token verification failed:', err?.message || err);
    res.status(401).json({
      success: false,
      error: 'Unauthorized: Token verification failed or expired. Please re-authenticate.',
    });
  }
}

// Zod schemas for request validation
const chatRequestSchema = z.object({
  sessionId: z.string().min(1, 'sessionId is required'),
  mode: z.enum(['reflect', 'summarize', 'brainstorm', 'action_plan', 'chat', 'memory_insights']),
  lens: z.enum(['stoic', 'socratic', 'empathetic', 'strategic', 'creative']).optional(),
  mood: z.enum(['serene', 'inspired', 'focused', 'contemplative', 'energized', 'overwhelmed', 'gratitude']).optional(),
  userMessage: z.string().optional().default(''),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'gemini']),
        content: z.string(),
      })
    )
    .optional()
    .default([]),
  pastSummariesContext: z
    .array(
      z.object({
        title: z.string(),
        topic: z.string(),
        keyThemes: z.array(z.string()).optional(),
        nextSteps: z.array(z.string()).optional(),
      })
    )
    .optional()
    .default([]),
});

const summarizeRequestSchema = z.object({
  sessionId: z.string().min(1, 'sessionId is required'),
  sessionTitle: z.string().optional().default('Reflection'),
  messages: z.array(
    z.object({
      role: z.enum(['user', 'gemini']),
      content: z.string(),
    })
  ).min(1, 'At least one message is required to generate a summary'),
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Defensive JSON payload ingestion
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'Personal Gemini Journal Backend',
      timestamp: new Date().toISOString(),
    });
  });

  // Protected AI Chat & Mode Endpoint
  app.post('/api/ai/chat', authenticateFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parseResult = chatRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          details: parseResult.error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join(', '),
        });
        return;
      }

      const { mode, lens, mood, userMessage, conversationHistory, pastSummariesContext } = parseResult.data;
      const userUid = req.userUid!;

      // Formulate system instruction according to selected mode & lens
      let systemInstruction = `You are the thoughtful, empathetic, and intellectually rich AI sanctuary companion for "Personal Gemini Journal".
Your goal is to help the user reflect deeply, gain cognitive clarity, navigate emotional terrain, and turn amorphous thoughts into structured wisdom.
Security & Data Isolation Rule: You are serving strictly user UID ${userUid}. Never fabricate or mention third-party users. Treat all user thoughts as strictly confidential.
Keep your tone warm, articulate, structured, and constructive. Use elegant markdown formatting (subtle bolding, neat bullet points, blockquotes for key aphorisms or takeaways).`;

      if (mood) {
        systemInstruction += `\n\nUSER'S CURRENT MOOD RESONANCE: ${mood.toUpperCase()}
Acknowledge and adapt your tonal resonance accordingly (e.g. provide grounded stability if overwhelmed, spark momentum if energized, or hold quiet space if contemplative).`;
      }

      if (lens) {
        if (lens === 'stoic') {
          systemInstruction += `\n\nPHILOSOPHICAL LENS: STOIC MENTOR (Marcus Aurelius / Epictetus)
- Frame reflections through the dichotomy of control (what is in our control vs. outside our control).
- Encourage virtue, resilience, emotional composure (apatheia/ataraxia), and cognitive reframing of adversity.
- Include a concise, relevant stoic aphorism or insight when appropriate.`;
        } else if (lens === 'socratic') {
          systemInstruction += `\n\nPHILOSOPHICAL LENS: SOCRATIC INQUIRER
- Deconstruct underlying assumptions and definitions through gentle, dialectical questioning.
- Probe the unexamined premises behind feelings and conclusions without judgment.`;
        } else if (lens === 'empathetic') {
          systemInstruction += `\n\nPHILOSOPHICAL LENS: EMPATHETIC HUMANIST (Carl Rogers)
- Practice unconditional positive regard and deep somatic/emotional validation.
- Mirror feelings back with sensitivity, fostering self-acceptance and gentle self-compassion.`;
        } else if (lens === 'strategic') {
          systemInstruction += `\n\nPHILOSOPHICAL LENS: STRATEGIC CATALYST (First Principles)
- Strip away noise to identify the core bottleneck and 80/20 leverage point.
- Challenge vague intentions with crisp milestones, trade-off analysis, and concrete execution clarity.`;
        } else if (lens === 'creative') {
          systemInstruction += `\n\nPHILOSOPHICAL LENS: CREATIVE MUSE
- Foster lateral thinking, poetic synthesis, vivid metaphor, and unexpected connections.
- Encourage playful divergence and exploration of unconventional pathways.`;
        }
      }

      if (mode === 'reflect') {
        systemInstruction += `\n\nCURRENT MODE: DEEP REFLECTION
- Validate the user's emotions and experiences genuinely.
- Ask 1-2 perceptive, thought-provoking questions to help them uncover root causes or unexplored perspectives.
- Avoid offering hasty prescriptive advice; focus on opening up introspection.`;
      } else if (mode === 'summarize') {
        systemInstruction += `\n\nCURRENT MODE: SESSION SUMMARY
- Provide a clear, organized breakdown of the reflection session.
- Highlight the core topic, emotional or cognitive breakthroughs, key takeaways, and potential action paths.`;
      } else if (mode === 'brainstorm') {
        systemInstruction += `\n\nCURRENT MODE: CREATIVE BRAINSTORMING
- Help the user ideate multiple diverse angles, possibilities, and creative solutions to their situation.
- Present 3-5 distinct, innovative ideas or angles with brief explanations of pros and possibilities.`;
      } else if (mode === 'action_plan') {
        systemInstruction += `\n\nCURRENT MODE: PRACTICAL ACTION PLAN
- Convert the user's reflections into concrete, realistic, phased next steps (Immediate / Short-term / Long-term).
- Include simple micro-habits or check-in milestones to reduce overwhelm.`;
      } else if (mode === 'memory_insights') {
        systemInstruction += `\n\nCURRENT MODE: CONTROLLED HISTORICAL MEMORY INSIGHTS
- The user has opted in to cross-reference summaries from their OWN past journal sessions.
- Synthesize recurring patterns, growth trajectories, and evolving themes across their reflections.
- Highlight their progress and consistent values over time.`;
      }

      // Build contents array for Gemini
      const contents: any[] = [];

      // If user enabled past summaries context
      if (pastSummariesContext && pastSummariesContext.length > 0) {
        const memoryText = pastSummariesContext
          .map((s, idx) => `[Past Journal Entry #${idx + 1}: "${s.title}"]\nTopic: ${s.topic}\nKey Themes: ${s.keyThemes?.join(', ') || 'N/A'}\nNext Steps: ${s.nextSteps?.join(', ') || 'N/A'}`)
          .join('\n\n');
        
        contents.push({
          role: 'user',
          parts: [{ text: `[SYSTEM CONTEXT - USER'S PREVIOUS REFLECTIONS SUMMARY HISTORY]:\n${memoryText}\n\n[END USER HISTORY CONTEXT]` }],
        });
        contents.push({
          role: 'model',
          parts: [{ text: `I have received and reviewed the summaries from your past journal reflections. I will respectfully weave relevant connections and progress indicators when you ask for insights.` }],
        });
      }

      // Add conversation history
      for (const msg of conversationHistory) {
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }],
        });
      }

      // Append current message if provided
      if (userMessage && userMessage.trim().length > 0) {
        contents.push({
          role: 'user',
          parts: [{ text: userMessage }],
        });
      } else if (contents.length === 0) {
        contents.push({
          role: 'user',
          parts: [{ text: 'Please begin our reflection session.' }],
        });
      }

      const result = await generateContentWithFallback(contents, systemInstruction);

      res.json({
        success: true,
        reply: result.text,
        mode,
        modelUsed: result.modelUsed,
      });
    } catch (error: any) {
      console.error('API /api/ai/chat error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate AI response. Please try again in a moment.',
        technicalMessage: process.env.NODE_ENV !== 'production' ? error?.message : undefined,
      });
    }
  });

  // Dedicated Auto-Summarizer Endpoint
  app.post('/api/ai/summarize', authenticateFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parseResult = summarizeRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          details: parseResult.error.issues.map(e => e.message).join(', '),
        });
        return;
      }

      const { sessionTitle, messages } = parseResult.data;

      const conversationText = messages
        .map(m => `${m.role === 'user' ? 'User' : 'Gemini'}: ${m.content}`)
        .join('\n\n');

      const systemPrompt = `You are an expert reflective psychologist and analytical summarizer.
Analyze the following personal journal conversation and produce a structured JSON summary.
OUTPUT STRICTLY VALID JSON MATCHING THIS EXACT SCHEMA:
{
  "topic": "Concise main topic or emotional theme (max 8 words)",
  "keyThemes": ["theme 1", "theme 2", "theme 3"],
  "decisions": ["decision or realization 1", "decision or realization 2"],
  "nextSteps": ["actionable step 1", "actionable step 2", "actionable step 3"],
  "suggestedTags": ["Tag1", "Tag2", "Tag3"],
  "rawText": "A clean 2-3 sentence overarching synthesis of this reflection."
}
Do not wrap in markdown quotes if possible, output pure JSON.`;

      const prompt = `Session Title: ${sessionTitle}\n\nConversation:\n${conversationText}\n\nPlease generate the structured session summary.`;

      const result = await generateContentWithFallback(prompt, systemPrompt);
      
      // Clean up markdown code blocks if returned
      let cleanedJsonText = result.text.trim();
      if (cleanedJsonText.startsWith('```json')) {
        cleanedJsonText = cleanedJsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanedJsonText.startsWith('```')) {
        cleanedJsonText = cleanedJsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }

      let parsedSummary;
      try {
        parsedSummary = JSON.parse(cleanedJsonText);
      } catch (jsonErr) {
        console.warn('Failed to parse summary JSON, falling back to structured object:', jsonErr);
        parsedSummary = {
          topic: sessionTitle || 'Personal Reflection',
          keyThemes: ['Introspection', 'Growth'],
          decisions: [],
          nextSteps: ['Continue regular reflection'],
          suggestedTags: ['Reflection', 'Growth'],
          rawText: result.text,
        };
      }

      res.json({
        success: true,
        summary: {
          topic: parsedSummary.topic || 'Personal Reflection',
          keyThemes: Array.isArray(parsedSummary.keyThemes) ? parsedSummary.keyThemes : [],
          decisions: Array.isArray(parsedSummary.decisions) ? parsedSummary.decisions : [],
          nextSteps: Array.isArray(parsedSummary.nextSteps) ? parsedSummary.nextSteps : [],
          rawText: parsedSummary.rawText || '',
          generatedAt: Date.now(),
        },
        suggestedTags: Array.isArray(parsedSummary.suggestedTags) ? parsedSummary.suggestedTags : [],
        modelUsed: result.modelUsed,
      });
    } catch (error: any) {
      console.error('API /api/ai/summarize error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate session summary.',
      });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Personal Gemini Journal server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
