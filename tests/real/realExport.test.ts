// @vitest-environment node
// Checks the parser against numbers counted by an independent script from a real export.
// Runs only where local/expected.json exists (it is git-ignored); everywhere else it is skipped.
import { existsSync, readFileSync } from 'node:fs';
import { loadExport } from '../../src/parse/loadExport';
import { availableYears, buildDeck } from '../../src/stats/deck';
import { calls, replySpeed, topPeople } from '../../src/stats/messages';
import { localDayKey, localHour, type Period } from '../../src/time';
import { fsSource } from './fsSource';

const FILE = 'local/expected.json';
const e = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null;
const ALL: Period = { kind: 'all' };

describe.skipIf(!e)('the reference export', () => {
  it('matches the independently counted numbers', async () => {
    const d = await loadExport(fsSource(e.exportPath));
    expect(d.likes).toHaveLength(e.likes); expect(d.likes.filter(l => l.isReel)).toHaveLength(e.reelLikes);
    expect(d.saves).toHaveLength(e.saves);
    expect(d.threads).toHaveLength(e.threads); expect(d.threads.filter(t => t.isGroup)).toHaveLength(e.groupThreads);
    const all = d.threads.flatMap(t => t.messages);
    expect(all).toHaveLength(e.messages); expect(all.filter(m => m.mine)).toHaveLength(e.sentMessages);
    expect(all.filter(m => m.mine && m.shareLink?.includes('/reel/'))).toHaveLength(e.reelsSentAllThreads);
    expect(topPeople(d, ALL)!.people[0]).toMatchObject({ sent: e.topOneToOneSent, total: e.topOneToOneTotal });
    const c = calls(d, ALL)!; expect(c.count + c.missed).toBe(e.callsIncludingMissed);
    expect(d.ownMedia.filter(m => m.kind === 'story')).toHaveLength(e.ownStories);
    expect(d.ownMedia.filter(m => m.kind === 'post')).toHaveLength(e.ownPosts);
    expect(d.following).toHaveLength(e.following); expect(d.followers).toHaveLength(e.followers);
    expect(d.comments).toHaveLength(e.comments);
    expect(d.notInterested).toHaveLength(e.notInterested);
    expect(localDayKey(Math.min(...d.notInterested))).toBe(e.notInterestedFirstDay);
    expect(d.videosWatched).toHaveLength(e.videosWatched);
    expect(replySpeed(d, ALL)!.yourMedianSec).toBe(e.medianReplySec);
    const likeHours = new Array(24).fill(0); d.likes.forEach(l => likeHours[localHour(l.ts)]++);
    expect(likeHours.indexOf(Math.max(...likeHours))).toBe(e.peakLikeHour);
    for (const p of [...availableYears(d).map(year => ({ kind: 'year', year }) as const), ALL]) expect(() => buildDeck(d, p)).not.toThrow();
  }, 120_000);
});
