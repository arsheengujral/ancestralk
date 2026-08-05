import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { env, isAnthropicConfigured } from '@/lib/env';
import { modelFor } from '@/lib/models';
import { allowedToSpend } from '@/lib/apiAuth';
import { fieldGuide, FALLBACK_PLAN, type AssistantExtract, type AssistantTurn } from '@/lib/assistant';

/**
 * POST /api/assistant — one turn of the conversational profile builder (#21).
 * Body: { messages: {role:'user'|'assistant', content}[] }
 * Returns: { reply, extract, done } — the assistant's next message, any newly
 * extracted structured fields, and whether it's ready to finish.
 *
 * Uses Anthropic when configured; otherwise a deterministic guided interview so
 * the feature still works. Auth + size caps mirror the other AI routes (H4).
 */
export const runtime = 'nodejs';

interface Body {
  messages?: AssistantTurn[];
}

const MAX_TURNS = 40;
const MAX_CONTENT = 4000;

export async function POST(req: NextRequest) {
  if (!(await allowedToSpend())) {
    return NextResponse.json({ error: 'Sign in to use the assistant.' }, { status: 401 });
  }
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const messages: AssistantTurn[] = (body.messages ?? [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CONTENT) }));

  // ── Fallback: deterministic guided interview (no AI key) ──────────────────
  if (!isAnthropicConfigured()) {
    const answers = messages.filter((m) => m.role === 'user');
    const answered = answers.length;
    const extract: AssistantExtract = {};
    if (answered > 0 && answered <= FALLBACK_PLAN.length) {
      FALLBACK_PLAN[answered - 1].apply(answers[answered - 1].content, extract);
    }
    if (answered < FALLBACK_PLAN.length) {
      return NextResponse.json({ reply: FALLBACK_PLAN[answered].ask, extract, done: false });
    }
    return NextResponse.json({
      reply: "Thank you — that's a beautiful start. I've gathered the essentials. When you're ready, tap “Finish & review” and I'll turn this into their chapter.",
      extract,
      done: true,
    });
  }

  // ── AI-driven interview ───────────────────────────────────────────────────
  const system = `You are a warm, patient interviewer for Ancestralk, helping someone capture a family member's life story so it is never forgotten.

How to behave:
- Ask ONE question at a time. Keep each message warm, short, and human.
- Begin by finding out who this profile is FOR and their name, if not already known.
- Build gently on their answers with natural follow-ups. Never interrogate or list.
- NEVER invent facts. Only record what the user actually says.
- Over the whole conversation, try to cover (conversationally, not as a checklist): who it's for, name, birth year, where they're from, what they were known for, their work, values, what the family is proud of, a favourite memory, a few light favourites, major life events, and any social links.
- Once you have a solid basis (the basics plus several story answers), warmly offer to finish and set "done": true.

After EVERY message you write, output a line containing exactly ###DATA### and then, on the same or next line, a single JSON object:
{"extract": { ...fields you can now fill or update... }, "done": true|false}
Use ONLY the exact field ids below. Include only fields you are confident about from what the user said; omit the rest. Keep values concise.

${fieldGuide()}`;

  try {
    const client = new Anthropic({ apiKey: env.anthropicKey });
    const msg = await client.messages.create({
      model: modelFor('bioFull'),
      max_tokens: 700,
      system,
      messages: messages.length
        ? messages.map((m) => ({ role: m.role, content: m.content }))
        : [{ role: 'user', content: 'Please begin the interview.' }],
    });
    const text = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();

    // Split the conversational reply from the ###DATA### JSON trailer.
    const [replyRaw, dataRaw] = text.split('###DATA###');
    let extract: AssistantExtract = {};
    let done = false;
    if (dataRaw) {
      try {
        const parsed = JSON.parse(dataRaw.trim());
        extract = (parsed.extract ?? {}) as AssistantExtract;
        done = Boolean(parsed.done);
      } catch {
        /* malformed trailer — just skip extraction this turn */
      }
    }
    return NextResponse.json({ reply: (replyRaw || text).trim(), extract, done });
  } catch (err) {
    console.error('assistant failed:', err);
    return NextResponse.json(
      { reply: "Sorry — I had trouble just then. Could you say that again?", extract: {}, done: false },
      { status: 200 },
    );
  }
}
