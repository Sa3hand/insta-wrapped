import type { Message, Thread } from '../model';
import { INBOX } from './files';
import { isObj, num, objs, str, type Obj } from './shapes';
import type { ExportSource } from './source';

const MEDIA_KEYS = ['photos', 'videos', 'audio_files', 'gifs', 'sticker'] as const;

const hasMedia = (m: Obj) => MEDIA_KEYS.some(k => (Array.isArray(m[k]) ? (m[k] as unknown[]).length > 0 : isObj(m[k])));

function messageOf(m: Obj): Omit<Message, 'mine'> | null {
  const ts = num(m.timestamp_ms);
  const sender = str(m.sender_name);
  if (ts === undefined || sender === undefined) return null;
  const text = str(m.content);
  const link = isObj(m.share) && typeof m.share.link === 'string' && m.share.link ? m.share.link : undefined;
  const call = num(m.call_duration);
  return {
    ts,
    sender,
    ...(text ? { text } : {}),
    ...(link ? { shareLink: link } : {}),
    reactions: objs(m.reactions).flatMap(r => {
      const emoji = str(r.reaction), actor = str(r.actor);
      return emoji && actor ? [{ emoji, actor }] : [];
    }),
    ...(call !== undefined ? { callSeconds: call } : {}),
    ...(hasMedia(m) ? { hasMedia: true } : {}),
  };
}

/** The person in the most threads. A tie goes to your profile name, then your username (what accounts without a name show as), else the alphabetically first. */
function whoIsMe(threads: { participants: string[] }[], personalName?: string, username?: string): string {
  const counts = new Map<string, number>();
  for (const t of threads) for (const p of new Set(t.participants)) counts.set(p, (counts.get(p) ?? 0) + 1);
  const best = Math.max(0, ...counts.values());
  const tied = [...counts].filter(([, n]) => n === best).map(([name]) => name).sort();
  if (!tied.length) return personalName ?? '';
  if (personalName && tied.includes(personalName)) return personalName;
  return username && tied.includes(username) ? username : tied[0];
}

/**
 * Reads every inbox thread, merging message_N.json files of one thread in time order.
 * onFile is called once per file read, with ok=false for a file that couldn't be read.
 */
export async function parseThreads(
  src: ExportSource,
  personalName?: string,
  onFile?: (path: string, ok: boolean) => void,
  username?: string,
): Promise<{ threads: Thread[]; me: string }> {
  const raw = new Map<string, { title: string; participants: string[]; messages: Omit<Message, 'mine'>[] }>();
  const files = src.paths.filter(p => INBOX.test(p)).sort();
  for (const path of files) {
    const id = INBOX.exec(path)![1];
    try {
      const json: unknown = JSON.parse(await src.readText(path));
      if (!isObj(json)) throw new Error('not a thread');
      const t = raw.get(id) ?? { title: '', participants: [], messages: [] };
      if (!t.title) t.title = str(json.title) ?? '';
      if (!t.participants.length) t.participants = objs(json.participants).map(p => str(p.name) ?? '').filter(Boolean);
      for (const m of objs(json.messages)) { const msg = messageOf(m); if (msg) t.messages.push(msg); }
      raw.set(id, t);
      onFile?.(path, true);
    } catch {
      onFile?.(path, false);
    }
  }

  const me = whoIsMe([...raw.values()], personalName, username);
  const threads: Thread[] = [...raw].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([id, t]) => ({
    id,
    title: t.title || t.participants.filter(p => p !== me).join(', '),
    participants: t.participants,
    isGroup: t.participants.length > 2,
    messages: t.messages.sort((a, b) => a.ts - b.ts).map(m => ({ ...m, mine: m.sender === me })),
  }));
  return { threads, me };
}
