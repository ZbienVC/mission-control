// Guard rails for the routes that spend Anthropic API credit.
//
// What it does:
// - Counts model calls per day and refuses new work once the daily cap is hit.
// - Cleans and length-limits the text a person types before it goes to a model.
//
// What it does NOT do: the count lives in this server's memory. On Vercel each
// server copy has its own memory and it resets when the copy restarts, so this
// stops runaway loops and double clicks, not a determined attacker. The real
// hard stop is a monthly spend limit set in the Anthropic console.
//
// No imports on purpose, so it can be tested with plain `node --test`.

export const DEFAULT_DAILY_CALL_CAP = 60;
export const MAX_TOPIC_CHARS = 500;
export const MAX_PROJECT_CHARS = 100;

// AI_DAILY_CALL_CAP is optional. Missing or not a sensible number: use the default.
export function dailyCallCap(raw: string | undefined = process.env.AI_DAILY_CALL_CAP): number {
  if (raw === undefined || raw.trim() === '') return DEFAULT_DAILY_CALL_CAP;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : DEFAULT_DAILY_CALL_CAP;
}

let day = '';
let used = 0;

// Try to set aside `calls` model calls for today. Returns false when that would pass the cap.
export function reserveCalls(calls: number, cap: number = dailyCallCap(), now: Date = new Date()): boolean {
  const today = now.toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  if (used + calls > cap) return false;
  used += calls;
  return true;
}

export function callsUsedToday(): number { return used; }
export function resetForTests(): void { day = ''; used = 0; }

export type CleanTopic =
  | { ok: true; topic: string; project?: string }
  | { ok: false; error: string };

// Check what the person typed for an R&D session.
export function cleanTopicInput(body: unknown): CleanTopic {
  const b = (body && typeof body === 'object' ? body : {}) as { topic?: unknown; project?: unknown };
  if (typeof b.topic !== 'string' || !b.topic.trim()) return { ok: false, error: 'topic required' };
  const topic = b.topic.trim();
  if (topic.length > MAX_TOPIC_CHARS) return { ok: false, error: `topic is too long (max ${MAX_TOPIC_CHARS} characters)` };
  let project: string | undefined;
  if (b.project !== undefined && b.project !== null && b.project !== '') {
    if (typeof b.project !== 'string') return { ok: false, error: 'project must be text' };
    project = b.project.trim().slice(0, MAX_PROJECT_CHARS) || undefined;
  }
  return { ok: true, topic, project };
}
