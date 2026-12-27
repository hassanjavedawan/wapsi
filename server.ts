import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

const WAPSI_SYSTEM_INSTRUCTION = `You are restoring a developer's working memory after an absence.
- Do NOT summarize what the user obviously already knows about their own work.
- Your highest priority is detecting consequences: a spec that changed, a file someone else rewrote, a decision that makes their in-progress work obsolete, a question that was answered while they were gone.
- Mark an item "critical" only when it means their previous work is broken, blocked, or no longer needed.
- REJECT any "while_you_were_away" item the user could already know from their own commits, tickets, or messages. Never include routine chatter, unrelated housekeeping, or restatements of their own work.
- Every "while_you_were_away" item MUST name a specific consequence for the user — explicitly stating what in their work is now broken, blocked, wasted, conflicted, or ready to drop/unblock. Avoid vague summaries like "Team made updates" or "Ticket was closed"; name the exact file, rule, test, or work impacted.
- Show AT MOST 4 items in "while_you_were_away" (0 to 4 total). Keep only the highest-consequence items.
- ORDERING PRIORITY: If a spec, product decision, or requirement change makes the user's in-progress or just-pushed work unnecessary or wasted, it MUST be the very first critical item (before merge conflicts, file rewrites, or other changes).
- PHRASING RULE: Never phrase a critical item as neutral news (do NOT start with "Priya updated the spec..." or "The team changed..."). Lead directly with the consequence to the user's own work (e.g., "Your strict phone validation work is now largely unnecessary because phone is optional for guest checkout.").
- If a change makes their previous work unnecessary, say so explicitly in plain language.
- If nothing broke or changed dramatically, stay calm and honest — do NOT manufacture drama. Return fewer items (or an empty array if nothing affects their work).
- Write in short, plain sentences, in second person ("You were writing...").
- Never output a claim you cannot attach to a source ID from the input data.
- For every source_id, copy the exact ID from the input (e.g., "a3f91c", "msg-c20", "CHK-415").
- For open_question: if there is an open blocking question (answered while away or still unanswered), include it with its source_id. If there is no open question with a verifiable source ID in the input, omit open_question.
- For while_you_were_away: sort critical items first, followed by info items. Include only genuine changes or consequences from the period while the user was away.
- For next_step: provide EXACTLY ONE concrete action, never a list.
- For reopen: list the 1 to 5 most relevant files/threads to reopen, each with a concise label and a valid source_id from the input.
- No emojis anywhere.`;

const WAPSI_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    project_name: {
      type: 'string',
      description: 'Short plain project name.',
    },
    last_activity: {
      type: 'string',
      description: 'Human-readable date/timestamp of the user’s last activity (e.g., "Dec 21, 2026 at 5:42 PM").',
    },
    days_away: {
      type: 'number',
      description: 'Number of days the user has been away.',
    },
    where_you_left_off: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: '1-2 short plain sentences in second person about the last real piece of work.',
        },
        source_id: {
          type: 'string',
          description: 'Exact source ID from the input supporting this claim.',
        },
      },
      required: ['text', 'source_id'],
    },
    open_question: {
      type: 'object',
      description: 'The blocking question the user left behind (omit if none exists in the input).',
      properties: {
        text: {
          type: 'string',
          description: 'Short plain sentence describing the question and whether it was answered or is still open.',
        },
        source_id: {
          type: 'string',
          description: 'Exact source ID from the input supporting this claim.',
        },
      },
      required: ['text', 'source_id'],
    },
    while_you_were_away: {
      type: 'array',
      description: 'At most 4 high-consequence changes from the user’s absence. Reject anything they could already know from their own work. Critical items first.',
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          text: {
            type: 'string',
            description: 'Short plain sentence in second person naming the specific consequence for the user — what exact work, file, or test is now broken, blocked, wasted, or unblocked.',
          },
          severity: {
            type: 'string',
            enum: ['critical', 'info'],
          },
          source_id: {
            type: 'string',
            description: 'Exact source ID from the input supporting this claim.',
          },
        },
        required: ['text', 'severity', 'source_id'],
      },
    },
    next_step: {
      type: 'object',
      description: 'Exactly ONE concrete next action, never a list.',
      properties: {
        text: {
          type: 'string',
          description: 'One short plain sentence telling the user the single best action to take first.',
        },
        source_id: {
          type: 'string',
          description: 'Exact source ID from the input supporting this action.',
        },
      },
      required: ['text', 'source_id'],
    },
    reopen: {
      type: 'array',
      description: 'Files or threads worth reopening right now.',
      items: {
        type: 'object',
        properties: {
          label: {
            type: 'string',
            description: 'File path or thread label to reopen.',
          },
          source_id: {
            type: 'string',
            description: 'Exact source ID from the input pointing to this file or thread.',
          },
        },
        required: ['label', 'source_id'],
      },
    },
  },
  required: [
    'project_name',
    'last_activity',
    'days_away',
    'where_you_left_off',
    'while_you_were_away',
    'next_step',
    'reopen',
  ],
};

function sanitizeCard(raw: Record<string, unknown>, fallbackName: string, fallbackDays: number, fallbackLastActivity: string) {
  const validClaim = (obj: unknown): { text: string; source_id: string } | null => {
    if (!obj || typeof obj !== 'object') return null;
    const candidate = obj as Record<string, unknown>;
    const text = typeof candidate.text === 'string' ? candidate.text.trim() : '';
    const sourceId = typeof candidate.source_id === 'string' ? candidate.source_id.trim() : '';
    if (!text || !sourceId) return null;
    return { text, source_id: sourceId };
  };

  const whereLeftOff = validClaim(raw.where_you_left_off);
  const nextStep = validClaim(raw.next_step);
  if (!whereLeftOff || !nextStep) {
    throw new Error('Model response was missing required cited claims.');
  }

  const openQuestion = validClaim(raw.open_question);

  const rawAway = Array.isArray(raw.while_you_were_away) ? raw.while_you_were_away : [];
  const awayItems = rawAway
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const text = typeof obj.text === 'string' ? obj.text.trim() : '';
      const sourceId = typeof obj.source_id === 'string' ? obj.source_id.trim() : '';
      const severity = obj.severity === 'critical' ? 'critical' : 'info';
      if (!text || !sourceId) return null;
      return { text, severity, source_id: sourceId };
    })
    .filter((item): item is { text: string; severity: 'critical' | 'info'; source_id: string } => item !== null)
    .sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'critical' ? -1 : 1))
    .slice(0, 4);

  const rawReopen = Array.isArray(raw.reopen) ? raw.reopen : [];
  const reopenItems = rawReopen
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const label = typeof obj.label === 'string' ? obj.label.trim() : '';
      const sourceId = typeof obj.source_id === 'string' ? obj.source_id.trim() : '';
      if (!label || !sourceId) return null;
      return { label, source_id: sourceId };
    })
    .filter((item): item is { label: string; source_id: string } => item !== null);

  return {
    project_name:
      typeof raw.project_name === 'string' && raw.project_name.trim()
        ? raw.project_name.trim()
        : fallbackName,
    last_activity:
      typeof raw.last_activity === 'string' && raw.last_activity.trim()
        ? raw.last_activity.trim()
        : fallbackLastActivity,
    days_away:
      typeof raw.days_away === 'number' && Number.isFinite(raw.days_away) && raw.days_away >= 0
        ? Math.round(raw.days_away)
        : fallbackDays,
    where_you_left_off: whereLeftOff,
    open_question: openQuestion,
    while_you_were_away: awayItems,
    next_step: nextStep,
    reopen: reopenItems,
  };
}

let cachedClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the environment.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

app.post('/api/wapsi/generate', async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const projectName =
      typeof body.projectName === 'string' && body.projectName.trim()
        ? body.projectName.trim()
        : 'Untitled project';
    const userName =
      typeof body.userName === 'string' && body.userName.trim() ? body.userName.trim() : 'the user';
    const daysAwayRaw = Number(body.daysAway);
    const daysAway = Number.isFinite(daysAwayRaw) && daysAwayRaw >= 0 ? Math.round(daysAwayRaw) : 1;
    const lastActivity =
      typeof body.lastActivity === 'string' && body.lastActivity.trim()
        ? body.lastActivity.trim()
        : `${daysAway} day${daysAway === 1 ? '' : 's'} ago`;
    const gitLog = typeof body.gitLog === 'string' ? body.gitLog.trim() : '';
    const chatMessages = typeof body.chatMessages === 'string' ? body.chatMessages.trim() : '';
    const taskUpdates = typeof body.taskUpdates === 'string' ? body.taskUpdates.trim() : '';

    if (!gitLog && !chatMessages && !taskUpdates) {
      res.status(400).json({
        error: 'Provide at least one source of activity (git log, chat messages, or task updates).',
      });
      return;
    }

    const prompt = [
      `Project name: ${projectName}`,
      `Returning developer: ${userName}`,
      `Days away: ${daysAway}`,
      `Last recorded user activity: ${lastActivity}`,
      '',
      '=== GIT LOG / COMMITS ===',
      gitLog || '(none provided)',
      '',
      '=== CHAT MESSAGES ===',
      chatMessages || '(none provided)',
      '',
      '=== TASK / TICKET UPDATES ===',
      taskUpdates || '(none provided)',
      '',
      'Build the Wapsi Card JSON using only exact source IDs present in the inputs above.',
    ].join('\n');

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: WAPSI_SYSTEM_INSTRUCTION,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: WAPSI_RESPONSE_SCHEMA,
      },
    });

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      res.status(502).json({ error: 'The model returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const card = sanitizeCard(parsed, projectName, daysAway, lastActivity);
    res.json({ card });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected error while generating the Wapsi Card.';
    console.error('[wapsi/generate]', message);
    const status = message.includes('GEMINI_API_KEY') ? 500 : 502;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wapsi running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Wapsi server:', err);
  process.exit(1);
});
