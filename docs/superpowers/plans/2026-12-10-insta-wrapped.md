# Insta Wrapped (local) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single-file web page, published on GitHub Pages and also usable by double-click, that
makes no network requests. You drop in any Instagram JSON export, on a phone or a PC, and it shows a
tap-through Wrapped for any year or for all time.

**Architecture:** An `ExportSource` (a ZIP or a folder) feeds `loadExport`, which normalises the
export into one `ExportData` object in memory. Pure stat functions turn `ExportData` plus a
`Period` into typed card data. `buildDeck` orders and filters those cards. Preact screens render
them. A build-time CSP plus a single-file build guarantee the page makes no network requests.

**Tech Stack:** Vite 8, Preact 11 + `@preact/signals`, TypeScript 7, Vitest 5 (jsdom),
`vite-plugin-singlefile`, `@zip.js/zip.js`, `html-to-image`.

**Spec:** `docs/superpowers/specs/2026-12-10-insta-wrapped-design.md` (read it alongside this plan).

## Global Constraints

- Project root: the `insta-wrapped` folder on the owner's Desktop (git repo, branch `main`). It is pushed
  to a **public** GitHub repo in Task 15, so nothing personal may be committed: no real names,
  usernames, export paths or the owner's numbers in code, tests, docs or commit messages.
- Versions: `preact ^11.3.0`, `@preact/signals ^2.12.0`, `vite ^8.4.2`, `@preact/preset-vite ^2.10.6`,
  `vitest ^5.1.2`, `typescript ^7.0.2`, `jsdom ^31.1.0`, `@testing-library/preact ^3.2.6`,
  `@testing-library/jest-dom ^8.0.0`, `vite-plugin-singlefile ^2.3.4`, `@zip.js/zip.js ^2.25.1`,
  `html-to-image ^1.11.13`. If `npm install` fails on a rollup native binary, add
  `"overrides": { "rollup": "npm:@rollup/wasm-node@^4.69.3" }`.
- Zero network: a CSP `<meta>` is injected at build. The built page uses only inline, `data:` and `blob:`
  sources. No service worker, `localStorage` or IndexedDB. Data lives in memory only.
- `npm run build` outputs exactly one file, `dist/index.html`, which works from `file://`.
- Input: phones get one "Choose your export ZIP" button. Devices with a mouse get a drop zone plus "Choose ZIP"
  and "Choose extracted folder".
- All dates and hours are in the PC's local time zone. Years are local calendar years. Tests run with `TZ=Asia/Baghdad`.
- The UI is in English. Every element showing a name, username, caption or hashtag gets `dir="auto"`.
- No AI. The type and roast come from fixed rules. No copy mentions prayer, Fajr, sleep, religion,
  night or morning. Early-morning activity is never mocked.
- `your_instagram_activity/messages/message_requests/` and `.../messages/broadcast/` are ignored everywhere.
- Real export data never goes into the repo or fixtures. `.gitignore` already has `*.zip`, `instagram-*`,
  `ALLinstagram-*`, `local/` and `*.local.json`. Fixture names are made up (e.g. `هێڤی`, `tailor.shop`, `test.user`).
- The reference export's path and the expected numbers live in the git-ignored `local/expected.json`
  (keys: `exportPath`, `likes`, `reelLikes`, `saves`, `threads`, `groupThreads`, `messages`, `sentMessages`,
  `reelsSentAllThreads`, `topOneToOneSent`, `topOneToOneTotal`, `callsIncludingMissed`, `ownStories`,
  `ownPosts`, `following`, `followers`, `comments`, `notInterested`, `notInterestedFirstDay`,
  `videosWatched`, `medianReplySec`, `peakLikeHour`).
- Phone-first: every screen works on a 375 × 812 portrait screen, with tap targets of at least 44 px,
  and scales up to desktop. Phones get the ZIP input only.
- Respect `prefers-reduced-motion`.

## Review Focus

1. **A large ZIP with media (about 1 GB).** It must load without reading the whole archive into memory. Pinned in
   Task 3: `zipSource` must not call `arrayBuffer()` on the whole file. Also checked manually in Task 14.
2. **An export without messages** (a friend skipped DMs). Everything else must still work, and "me"
   comes from personal info. Pinned in Task 5.
3. **One corrupt or truncated JSON file.** Skip that file, note it in `problems`, and keep the rest. Pinned in Task 4.
4. **A dropped file that isn't an Instagram ZIP** (a .jpg, or an unrelated .zip). Show a friendly error,
   never a blank page. Pinned in Tasks 3 and 11.
5. **A year with no records at all.** It must not appear in the period picker. Pinned in Task 10.

---

### Task 1: Pick the look with the owner

The owner decides. This task produces no code.

**Files:**
- Create: `docs/look.md`, `docs/mockups/*.html`

- [ ] **Step 1:** Using the `frontend-design`, `ui-ux-pro-max`, `dataviz` and `vectorlab-ux-skills:colour-palette`
  skills, make 3 visually distinct HTML mockups, **phone view (375 × 812) first**, plus a desktop view.
  Each shows the start screen (drop zone) plus 2 cards ("Top 5 people you message" with a
  Kurdish-script name, and "Your Instagram clock" with 24 bars).
  The identity is its own. Don't reuse wrapped.vantezzen.io's cream/yellow/Fraunces look.
- [ ] **Step 2:** Show them to the owner (browser pane or visual companion) and get a pick, plus any tweaks.
- [ ] **Step 3:** Write `docs/look.md`:
  - colour tokens (hex) for `--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--accent-2`, plus up to 5 chart colours
  - fonts: must be `@fontsource` packages, including an Arabic-script face for Kurdish names
  - the card layout rules
  - the motion rules
  Save the chosen mockup as `docs/mockups/chosen.html`.
- [ ] **Step 4: Commit** `git add docs && git commit -m "docs: chosen look"`

### Task 2: Scaffold, text repair, time helpers

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `tests/setup.ts`,
  `src/parse/text.ts`, `src/time.ts`, `tests/parse/text.test.ts`, `tests/time.test.ts`

**Interfaces:**
- Produces:
  - `repairText(s: string): string`
  - `type Period = { kind: 'year'; year: number } | { kind: 'all' }`
  - `localYear(ms: number): number`, `localHour(ms: number): number`
  - `localDayKey(ms: number): string` (`YYYY-MM-DD`), `localMonthKey(ms: number): string` (`YYYY-MM`)
  - `inPeriod(ms: number, p: Period): boolean`, `periodLabel(p: Period): string`
  - `periodDays(p: Period, firstMs: number, exportMs: number): number`
  - All timestamps in the model are **milliseconds**.

- [ ] **Step 1: Scaffold.**
  - `package.json`: scripts `dev: vite`, `build: tsc --noEmit && vite build`, `test: vitest run`.
  - `tsconfig.json`: target `ES2022`, module `ESNext`, moduleResolution `bundler`, lib `ES2022, DOM, DOM.Iterable`, jsx `react-jsx`,
    `jsxImportSource: preact`, `strict`, `noEmit`, `skipLibCheck`, `isolatedModules`, types `vite/client, vitest/globals, @testing-library/jest-dom`;
    include `src`, `tests`, `vite.config.ts`.
  - `vite.config.ts`:
    - plugins: `preact()`, `viteSingleFile()`, and an inline plugin `{ name: 'csp', apply: 'build', transformIndexHtml }` that inserts this as the first child of `<head>`:
      `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src blob:; font-src data:; connect-src 'none'; worker-src blob:; base-uri 'none'; form-action 'none'">`
    - `build.assetsInlineLimit: 100_000_000`
    - `test: { environment: 'jsdom', setupFiles: ['tests/setup.ts'], globals: true }`
  - `tests/setup.ts`: sets `process.env.TZ = 'Asia/Baghdad'` and imports `@testing-library/jest-dom/vitest`.
  - `src/main.tsx` renders `<div>Insta Wrapped</div>` into `#app`.
  - `index.html` has `<link rel="icon" href="data:,">`, so browsers don't request `/favicon.ico`.
  - Run `npm install`. Expected: no errors.
- [ ] **Step 2: Write failing tests**

```ts
// tests/parse/text.test.ts
expect(repairText('\xd9\x87\xdb\x8e\xda\xa4\xdb\x8c')).toBe('هێڤی');
expect(repairText('Dana \xf0\x9f\x98\x82')).toBe('Dana 😂');
expect(repairText('H\xc3\xaav\xc3\xae')).toBe('Hêvî');
expect(repairText('already fine هێڤی')).toBe('already fine هێڤی'); // has chars > 0xFF: unchanged
expect(repairText('\xff\xfe')).toBe('\xff\xfe');                     // invalid UTF-8: unchanged
expect(repairText('')).toBe('');

// tests/time.test.ts  (TZ = Asia/Baghdad, UTC+3)
expect(localYear(Date.UTC(2025, 11, 31, 22, 0))).toBe(2026);
expect(localHour(Date.UTC(2026, 0, 1, 17, 0))).toBe(20);
expect(localDayKey(Date.UTC(2026, 0, 1, 21, 30))).toBe('2026-01-02');
expect(localMonthKey(Date.UTC(2026, 0, 31, 21, 30))).toBe('2026-02');
expect(inPeriod(Date.UTC(2025, 11, 31, 22, 0), { kind: 'year', year: 2026 })).toBe(true);
expect(inPeriod(0, { kind: 'all' })).toBe(true);
expect(periodLabel({ kind: 'all' })).toBe('All time');
expect(periodLabel({ kind: 'year', year: 2024 })).toBe('2024');
const first = Date.UTC(2019, 6, 9, 12), exp = Date.UTC(2026, 11, 10, 12);
expect(periodDays({ kind: 'year', year: 2024 }, first, exp)).toBe(366);
expect(periodDays({ kind: 'year', year: 2026 }, first, exp)).toBe(344);  // Jan 1 .. Dec 10
expect(periodDays({ kind: 'year', year: 2019 }, first, exp)).toBe(176);  // Jul 9 .. Dec 31
expect(periodDays({ kind: 'all' }, first, exp)).toBe(2712);              // Jul 9 2019 .. Dec 10 2026 inclusive
```

- [ ] **Step 3:** Run `npx vitest run tests/parse/text.test.ts tests/time.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 4: Implement.** `repairText`: if any char code > 0xFF, return the input. Otherwise decode the char
  codes as bytes with `new TextDecoder('utf-8', { fatal: true })`, and return the input if decoding throws.
  `periodDays` counts local calendar days inclusively, clamped to `[firstMs, exportMs]`.
- [ ] **Step 5:** Run the same command. Expected: PASS. Also run `npm run build`. Expected: `dist/index.html` exists and contains `connect-src 'none'`.
- [ ] **Step 6: Commit** `git add -A && git commit -m "chore: scaffold, text repair and time helpers"`

### Task 3: Export sources (ZIP, folder, memory)

**Files:**
- Create: `src/parse/source.ts`, `src/parse/zipSource.ts`, `src/parse/folderSource.ts`, `tests/parse/source.test.ts` (first line `// @vitest-environment node`)

**Interfaces:**
- Produces:
```ts
export interface ExportSource {
  paths: string[];                        // relative to the export root, forward slashes
  readText(path: string): Promise<string>;
  readBlob(path: string): Promise<Blob>;
}
export function rootPrefix(allPaths: string[]): string | null; // '' or 'folder/'; null if no 'your_instagram_activity/'
export function memorySource(files: Record<string, string | Blob>): ExportSource;
export async function zipSource(file: Blob): Promise<ExportSource>;   // throws NotAZipError on bad input
export function folderSource(files: File[]): ExportSource;            // uses File.webkitRelativePath
export class NotAZipError extends Error {}
```
Sources strip the root prefix from paths. With no root found, they keep the raw paths (`loadExport` reports the error).

- [ ] **Step 1: Write failing tests**

```ts
expect(rootPrefix(['instagram-x/your_instagram_activity/likes/liked_posts.json', 'instagram-x/media/a.jpg'])).toBe('instagram-x/');
expect(rootPrefix(['your_instagram_activity/likes/liked_posts.json'])).toBe('');
expect(rootPrefix(['foo/bar.json'])).toBe(null);

// zipSource: build a zip in the test with zip.js ZipWriter(BlobWriter) holding
// 'wrap/your_instagram_activity/likes/liked_posts.json' = '[]' and 'wrap/media/big.bin' = 5 MB of zeros
const src = await zipSource(zipBlob);
expect(src.paths).toContain('your_instagram_activity/likes/liked_posts.json');
expect(await src.readText('your_instagram_activity/likes/liked_posts.json')).toBe('[]');
// Review Focus 1: wrap zipBlob in a Blob subclass whose arrayBuffer() throws; zipSource + readText still work
// Review Focus 4: a non-zip file
await expect(zipSource(new Blob(['not a zip']))).rejects.toBeInstanceOf(NotAZipError);

// folderSource: Files with webkitRelativePath set via Object.defineProperty
const f = new File(['[]'], 'liked_posts.json');
Object.defineProperty(f, 'webkitRelativePath', { value: 'ALLinstagram-u/your_instagram_activity/likes/liked_posts.json' });
expect(folderSource([f]).paths).toEqual(['your_instagram_activity/likes/liked_posts.json']);
```

- [ ] **Step 2:** Run `npx vitest run tests/parse/source.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `zipSource` uses `ZipReader(new BlobReader(file))` with `configure({ useWebWorkers: false })`.
  It lists entries once (no data) and extracts per entry on demand with `TextWriter` or `BlobWriter`.
  Any `ZipReader` failure becomes a `NotAZipError`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "feat: zip, folder and memory export sources"` (add new files first)

### Task 4: Data model and parsing everything except messages

**Files:**
- Create: `src/model.ts`, `src/parse/files.ts`, `src/parse/shapes.ts`, `src/parse/loadExport.ts`,
  `tests/fixtures/records.ts`, `tests/parse/loadExport.test.ts`

**Interfaces:**
- Consumes: `ExportSource`, `memorySource`, `repairText`.
- Produces (`src/model.ts`):
```ts
export interface Post { ts: number; url: string; isReel: boolean; owner?: string; hashtags: string[] } // likes & saves
export interface Comment { ts: number; owner?: string }
export type StoryKind = 'poll' | 'quiz' | 'question' | 'slider' | 'like' | 'sticker';
export interface StoryInteraction { ts: number; kind: StoryKind; owner?: string }
export interface Viewed { ts: number; url: string; owner?: string }
export interface OwnMedia { ts: number; kind: 'story' | 'post'; path: string; media: 'image' | 'video'; available: boolean }
export interface Follow { ts: number; username: string }
export interface Collection { name: string; count: number }
export interface Message { ts: number; sender: string; mine: boolean; text?: string; shareLink?: string;
  reactions: { emoji: string; actor: string }[]; callSeconds?: number; hasMedia?: boolean }
export interface Thread { id: string; title: string; participants: string[]; isGroup: boolean; messages: Message[] } // ascending ts
export interface ExportData {
  username: string; me: string;
  likes: Post[]; saves: Post[]; comments: Comment[]; threads: Thread[];
  storyInteractions: StoryInteraction[]; storiesViewed: Viewed[]; videosWatched: Viewed[];
  notInterested: number[]; ownMedia: OwnMedia[]; following: Follow[]; followers: Follow[];
  collections: Collection[]; firstTs: number; exportTs: number; problems: string[];
}
```
- Produces (`src/parse/loadExport.ts`):
  - `loadExport(src: ExportSource, onProgress?: (done: number, total: number) => void): Promise<ExportData>`
  - `class ExportError extends Error { kind: 'html' | 'not-instagram' }`
- Produces (`tests/fixtures/records.ts`, test-only):
  - `mojibake(s)` (the inverse of `repairText`)
  - `postRec({ ts, url, owner?, hashtags?, caption? })`: the label_values shape from the spec, with `ts` in seconds and strings mojibaked
  - `slRec({ title?, value?, href?, ts })`
  - `commentRec({ ts, owner? })`
  - `threadFile({ title, participants, messages })`

Parsing rules (spec "Data rules" and "The cards"; file paths in `src/parse/files.ts`):
- likes = `your_instagram_activity/likes/liked_posts.json`; saves = `your_instagram_activity/saved/saved_posts.json`.
  - `url` = the first `href` in `label_values`; `isReel` = url contains `/reel/`.
  - `owner` = the nested item labelled `Username` under the `label_values` entry titled `Owner`.
  - `hashtags` = the `Name` values under the entry titled `Hashtags`, lowercased, without a leading `#`.
- comments = `comments/post_comments_N.json` (a list) plus `comments/reels_comments.json` (wrapped).
  `owner` = `string_map_data['Media Owner'].value`; ts = `string_map_data.Time.timestamp`.
- story interactions = `story_interactions/{polls,quizzes,questions,emoji_sliders,story_likes,story_reaction_sticker_reactions}.json`,
  mapped to kinds `poll, quiz, question, slider, like, sticker`. Owner as for posts.
- storiesViewed = `story_interactions/stories_viewed.json`; videosWatched = `ads_information/ads_and_topics/videos_watched.json`.
- notInterested = timestamps from `ads_information/ads_and_topics/posts_you're_not_interested_in.json`.
- ownMedia:
  - stories from `media/stories.json` (`ig_stories[]`: `uri`, `creation_timestamp`)
  - posts from `media/posts.json` (record `timestamp`, `label_values[].media[].uri`)
  - `media` = `video` for `.mp4`/`.mov`, else `image`; `available` = path is in `src.paths`.
- following = `connections/followers_and_following/following.json` (username = `title`). followers = every
  `followers_N.json` (username = `string_list_data[0].value`). The timestamp comes from `string_list_data[0].timestamp`.
- collections = `saved/saved_collections.json`: `name` = the label `Name`, `count` = the length of the entry titled `Media`'s `dict`.
- username = `personal_information.json` `string_map_data.Username.value`. firstTs = `signup_details.json`
  `Time.timestamp`, else the minimum timestamp seen. exportTs = `min(max timestamp seen, Date.now())`.
- `unwrap(json)`: if it's an array, use it. If it's an object, use its first array value.
- Errors:
  - no `your_instagram_activity/` path → `ExportError('not-instagram')`
  - `.html` files under `your_instagram_activity/` and no `.json` there → `ExportError('html')`
  - a file that fails `JSON.parse` → skip it and push its file name into `problems`

- [ ] **Step 1: Write failing tests** (all through `memorySource` with fixture records):

```ts
expect(d.likes).toHaveLength(3);
expect(d.likes[0]).toEqual({ ts: 1_600_000_000_000, url: 'https://www.instagram.com/p/A/', isReel: false, owner: 'tailor.shop', hashtags: ['tailor'] });
expect(d.likes[1].isReel).toBe(true);                    // url .../reel/B/
expect(d.likes[2].owner).toBe('هێڤی');                    // mojibaked in fixture, repaired
expect(d.comments.map(c => c.owner)).toEqual(['a', undefined]); // post_comments_1 + wrapped reels_comments
expect(d.followers.map(f => f.username).sort()).toEqual(['f1', 'f2']); // followers_1.json + followers_2.json
expect(d.following[0].username).toBe('g1');              // from { relationships_following: [...] }
expect(d.collections).toEqual([{ name: 'Suits', count: 2 }]);
expect(d.storyInteractions.map(s => s.kind)).toEqual(['poll', 'quiz']);
expect(d.ownMedia.map(m => [m.kind, m.media, m.available])).toEqual([['story', 'image', true], ['post', 'video', false]]);
expect(d.username).toBe('test.user');
expect(d.firstTs).toBe(1_560_000_000_000);               // signup Time
// Review Focus 3
files["your_instagram_activity/saved/saved_posts.json"] = '{oops';
expect(d.saves).toEqual([]); expect(d.problems.join()).toContain('saved_posts.json'); expect(d.likes).toHaveLength(3);
await expect(loadExport(memorySource({ 'your_instagram_activity/likes/liked_posts.html': '<html>' }))).rejects.toMatchObject({ kind: 'html' });
await expect(loadExport(memorySource({ 'foo.json': '[]' }))).rejects.toMatchObject({ kind: 'not-instagram' });
expect(progress.at(-1)).toEqual([n, n]);                 // onProgress ends at (total, total)
```

- [ ] **Step 2:** Run `npx vitest run tests/parse/loadExport.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `src/parse/files.ts`, `src/parse/shapes.ts` and `loadExport` (with `threads: []` and
  `me: ''` for now). Read files one after another with `await` between them, so progress can render.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: parse likes, saves, comments, stories, follows, media"`

### Task 5: Messages and "who is me"

**Files:**
- Create: `src/parse/messages.ts`, `tests/parse/messages.test.ts`
- Modify: `src/parse/loadExport.ts` (call `parseThreads`, fill `threads` and `me`)

**Interfaces:**
- Consumes: `ExportSource`, `Thread`, `Message`, `repairText`.
- Produces: `parseThreads(src: ExportSource, personalName?: string): Promise<{ threads: Thread[]; me: string }>`

Rules:
- Only `your_instagram_activity/messages/inbox/<id>/message_N.json` is read.
- All `message_N.json` files of one `<id>` are merged into one thread, sorted ascending by `timestamp_ms`.
- These are all passed through `repairText`: title, participants, `sender_name`, content and reactions.
- `isGroup` = participants > 2; `shareLink` = `share.link`; `callSeconds` = `call_duration` when present.
- `hasMedia` = `true` when the message has `photos`, `videos`, `audio_files`, `gifs` or `sticker`; otherwise left out.
- `me` = the name found in the most threads. On a tie, use `personalName` if it's among the tied names, else the alphabetically first.
- `mine` = `sender === me`.
- With no inbox files: `threads: []` and `me` = `personalName ?? ''`. `loadExport` then falls back to `username`.

- [ ] **Step 1: Write failing tests**

```ts
// thread 'a_1' split over message_1.json (ts 3000, 1000) and message_2.json (ts 2000)
expect(threads.find(t => t.id === 'a_1')!.messages.map(m => m.ts)).toEqual([1000, 2000, 3000]);
// threads [Me,A], [Me,B], [Me,A,B]
expect(me).toBe('Me'); expect(threads.filter(t => t.isGroup)).toHaveLength(1);
// single thread [X, Y], personalName 'Y'
expect((await parseThreads(src1, 'Y')).me).toBe('Y');
// message_requests/... and broadcast/... present in src: ignored
expect(threads.map(t => t.id)).not.toContain('req_9');
expect(threads[0].title).toBe('هێڤی');                                  // mojibaked title repaired
expect(msg.reactions).toEqual([{ emoji: '😂', actor: 'Me' }]);
expect(callMsg.callSeconds).toBe(0);                                     // call_duration: 0 kept
expect(photoMsg.hasMedia).toBe(true); expect(textMsg.hasMedia).toBeUndefined();
// Review Focus 2: loadExport on an export with no messages folder
expect(d.threads).toEqual([]); expect(d.me).toBe('test.user'); expect(d.likes.length).toBeGreaterThan(0);
```

- [ ] **Step 2:** Run `npx vitest run tests/parse`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** `parseThreads` and wire it into `loadExport`.
- [ ] **Step 4:** Run `npx vitest run tests/parse`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: parse message threads and identify the account owner"`

### Task 6: Stats for likes, saves, comments and pace

**Files:**
- Create: `src/stats/rank.ts`, `src/stats/types.ts`, `src/stats/likes.ts`, `tests/fixtures/data.ts`, `tests/stats/likes.test.ts`

**Interfaces:**
- Consumes: `ExportData`, `Period`, time helpers.
- Produces:
  - `type Ranked = { name: string; count: number }[]`
  - `rank(counts: Map<string, number>, n: number): Ranked`: sorted by count descending, then name ascending
  - `makeData(partial: Partial<ExportData>): ExportData` (test-only). Its defaults: empty arrays,
    `me: 'Me'`, `firstTs = Date.UTC(2019,6,9,12)`, `exportTs = Date.UTC(2026,11,10,12)`.
  - In `src/stats/types.ts`:
```ts
export interface MostLikedCard { kind: 'mostLiked'; top: Ranked; total: number }
export interface ReelPaceCard { kind: 'reelPace'; reelsLiked: number; reelsSaved: number; reelsSent: number;
  perDay: number; busiestDay: { day: string; count: number }; busiestMonth: { month: string; count: number };
  watchNote?: { days: number; reels: number; from: string; to: string } }
export interface TopicsCard { kind: 'topics'; top: Ranked }
export interface SavesCard { kind: 'saves'; total: number; topAccounts: Ranked; collections?: Ranked }
export interface CommentsCard { kind: 'comments'; total: number; withOwner: number; topAccounts: Ranked }
export interface NotInterestedCard { kind: 'notInterested'; total: number }
```
  - Functions, each `(d: ExportData, p: Period) => XCard | null` (null means skip the card):
    `mostLiked`, `reelPace`, `topics`, `saves`, `comments`, `notInterested`.

Rules (exact):
- `mostLiked.top` is 5 entries and skips likes with no owner. `topics.top` is 10 entries.
- `saves.topAccounts` and `comments.topAccounts` are 5 entries. `saves.collections` is present only for `kind: 'all'`.
- `reelPace`:
  - `reelsSent` counts my messages in any thread whose `shareLink` contains `/reel/`.
  - `perDay` = (liked + saved + sent) / `periodDays(p, firstTs, exportTs)`, rounded to 1 decimal.
  - busiest day and month count those three together. Ties go to the earliest.
  - The card is null when all three are 0.
- `watchNote` appears only when `inPeriod(d.exportTs, p)` and `videosWatched` is non-empty.
  - `reels` = items whose url contains `/reel/`.
  - `from` and `to` = the local day keys of the first and last item.
  - `days` = the local-day difference between `from` and `to`, at least 1.

- [ ] **Step 1: Write failing tests** with hand-built data. The key assertions:

```ts
expect(mostLiked(d, y2024)!.top).toEqual([{ name: 'b', count: 2 }, { name: 'a', count: 1 }, { name: 'c', count: 1 }]);
expect(mostLiked(d, { kind: 'year', year: 2023 })).toBeNull();
const pace = reelPace(d, y2024)!;  // 2 reel likes on 2024-03-05, 1 reel save on 2024-03-05, 1 reel sent 2024-07-01
expect([pace.reelsLiked, pace.reelsSaved, pace.reelsSent]).toEqual([2, 1, 1]);
expect(pace.perDay).toBe(0);                     // 4 / 366 = 0.01 → 0.0
expect(pace.busiestDay).toEqual({ day: '2024-03-05', count: 3 });
expect(pace.busiestMonth).toEqual({ month: '2024-03', count: 3 });
expect(pace.watchNote).toBeUndefined();          // 2024 does not include exportTs
const p26 = reelPace(d26, { kind: 'year', year: 2026 })!; // videosWatched: 3 reels + 1 post, 2026-11-30 .. 2026-12-10
expect(p26.watchNote).toEqual({ days: 10, reels: 3, from: '2026-11-30', to: '2026-12-10' });
expect(topics(d, y2024)!.top[0]).toEqual({ name: 'tailor', count: 2 });
expect(saves(d, { kind: 'all' })!.collections).toEqual([{ name: 'Suits', count: 6 }, { name: 'Ideas', count: 1 }]);
expect(saves(d, y2024)!.collections).toBeUndefined();
expect(comments(d, y2024)).toEqual({ kind: 'comments', total: 3, withOwner: 2, topAccounts: [{ name: 'a', count: 2 }] });
expect(notInterested(d, { kind: 'year', year: 2020 })).toBeNull();
```

- [ ] **Step 2:** Run `npx vitest run tests/stats/likes.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: like, save, comment and reel pace stats"`

### Task 7: Message stats

**Files:**
- Create: `src/stats/messages.ts`, `tests/stats/messages.test.ts`
- Modify: `src/stats/types.ts`

**Interfaces:**
- Consumes: `ExportData`, `Period`, `rank`, `makeData`.
- Produces types:
```ts
export interface TopPeopleCard { kind: 'topPeople'; people: { threadId: string; name: string; sent: number; total: number }[]; groups: { name: string; sent: number }[]; allSent: number }
export interface ReelBuddiesCard { kind: 'reelBuddies'; top: Ranked }
export interface ReplySpeedCard { kind: 'replySpeed'; yourMedianSec: number; fastest?: { name: string; medianSec: number }; slowest?: { name: string; medianSec: number } }
export interface CallsCard { kind: 'calls'; count: number; missed: number; totalSec: number; longest: { name: string; sec: number } }
export interface EmojiCard { kind: 'emoji'; topEmoji: Ranked; emojiTotal: number; topReactions: Ranked; reactionTotal: number }
export interface FriendshipCard { kind: 'friendship'; people: { name: string; firstMessage: string; longestStreak: number }[];
  firstLike?: { day: string; name: string }; firstSent?: { day: string; name: string } }
export interface WordsCard { kind: 'words'; total: number; perMessage: number; compare: string }
export interface YearsCard { kind: 'years'; years: { year: number; name: string; sent: number }[] }
```
- Functions `topPeople`, `reelBuddies`, `replySpeed`, `calls`, `emojiReactions`, `friendship`, `words`, `yourYears`, each `(d, p) => XCard | null`.
- Helpers: `countWords(text: string): number`, `isSystemLine(text: string): boolean`, `compareWords(total: number): string`.

Rules (exact):
- `topPeople`: 1:1 threads ranked by my sent messages in the period, top 5 (ties by name). `total` = all messages in
  that thread in the period. `groups` = the top 3 group threads by my sent messages. `allSent` = my sent
  messages in the period across all threads. Null if I sent 0.
- `reelBuddies`: 1:1 threads ranked by my messages with `shareLink` containing `/reel/`, top 5.
- Replies: the 6-hour rule from the spec, in all threads.
  - A reply is my message whose previous message was not mine, with a gap of 6 h or less.
  - Their reply is the mirror of that.
  - Median = `sorted[Math.floor(n / 2)]`.
  - `fastest`/`slowest` come from the period's `topPeople` people with 20 or more of their replies in the period.
- `calls`:
  - Messages with `callSeconds` defined: `count` has seconds > 0, `missed` has seconds = 0.
  - `longest.name` = the thread title.
  - Null if there are none.
- `emojiReactions`:
  - emoji = graphemes (`Intl.Segmenter`) of my text matching `/\p{Extended_Pictographic}/u`.
  - reactions = reactions where `actor === d.me`.
  - Top 5 of each. Null if both are 0.
- `friendship`:
  - Covers the period's `topPeople`.
  - `firstMessage` = the local day key of the thread's first message ever, regardless of period.
  - `longestStreak` = the longest run of consecutive local days with at least one message, within the period.
  - For `kind: 'all'` only: `firstLike` = the earliest like that has an owner (`{ day, name: owner }`), and
    `firstSent` = my earliest message in any thread (`{ day, name: thread title }`). Each is left out when there is none.
- `words`:
  - Counts my messages in the period that have `text`, no `shareLink`, no `hasMedia`, no `callSeconds`, and `!isSystemLine(text)`.
  - `countWords` = segments of `new Intl.Segmenter('und', { granularity: 'word' })` with `isWordLike`.
  - `isSystemLine` matches any of: `/^Liked a message$/`, `/^Reacted .+ to your message$/`, `/ sent an attachment\.$/`,
    `/ unsent a message\.?$/`, `/ started a video chat$/`, `/ started an audio call$/`, `/^(Video chat|Audio call) ended$/`,
    `/ named the group /`, `/ changed the group photo\.?$/`, `/ added .+ to the group\.?$/`, `/ left the group\.?$/`.
  - `perMessage` = total / counted messages, rounded to 1 decimal.
  - `compareWords`: at 45,000 words or more, "about {n} novel(s)" with n = total / 90,000 rounded to 1 decimal
    (no trailing ".0"); otherwise "about {n} page(s)" with n = max(1, round(total / 300)). Singular when n is 1.
  - Null when the total is 0. Message text is never stored on the card.
- `yourYears`: `kind: 'all'` only. For each year, ascending, with at least one of my messages in a 1:1 thread: the
  1:1 thread with most of my sent messages that year (ties by name) as `{ year, name, sent }`. Null when fewer than 2 years.

- [ ] **Step 1: Write failing tests.** Key assertions:

```ts
expect(topPeople(d, y)!.people[0]).toEqual({ threadId: 't1', name: 'هێڤی', sent: 3, total: 5 });
expect(topPeople(d, y)!.groups).toEqual([{ name: 'Family', sent: 1 }]);
expect(reelBuddies(d, y)!.top).toEqual([{ name: 'هێڤی', count: 2 }]);
// t1: them 10:00:00, me 10:00:30, them 10:01:00, me 10:01:10, them (7 h later), me +40s
expect(replySpeed(d, y)!.yourMedianSec).toBe(30);   // replies [30, 10, 40] → sorted [10,30,40], index 1
expect(calls(d, y)).toEqual({ kind: 'calls', count: 2, missed: 1, totalSec: 3700, longest: { name: 'هێڤی', sec: 3600 } });
expect(emojiReactions(d, y)!.topEmoji[0]).toEqual({ name: '😂', count: 3 }); // "😂😂 ok 😂" + "👍🏽" counts 1 for 👍🏽
expect(friendship(d, y)!.people[0]).toEqual({ name: 'هێڤی', firstMessage: '2021-05-01', longestStreak: 3 });
expect(topPeople(d, y)!.allSent).toBe(4);                       // 3 to هێڤی + 1 in Family
expect(friendship(d, ALL)!.firstLike).toEqual({ day: '2019-07-09', name: 'a' }); // earliest like with an owner
expect(friendship(d, ALL)!.firstSent).toEqual({ day: '2021-05-01', name: 'هێڤی' });
expect(friendship(d, y)!.firstLike).toBeUndefined();
expect(countWords('سڵاو چۆنی؟ ok, see you')).toBe(5);
expect(['Liked a message', 'هێڤی sent an attachment.', 'Reacted 😂 to your message'].every(isSystemLine)).toBe(true);
expect(isSystemLine('see you at 5')).toBe(false);
expect([312000, 90000, 45000, 3000, 9].map(compareWords))
  .toEqual(['about 3.5 novels', 'about 1 novel', 'about 0.5 novels', 'about 10 pages', 'about 1 page']);
// dw, my 2021 messages: 'سڵاو چۆنی؟', 'ok see you', 'Liked a message', a reel share 'lol', a photo 'look'
expect(words(dw, y21)).toEqual({ kind: 'words', total: 5, perMessage: 2.5, compare: 'about 1 page' });
// dy, my 1:1 sent: 2021 هێڤی 3, Rêbaz 1; 2022 Rêbaz 2
expect(yourYears(dy, ALL)).toEqual({ kind: 'years', years: [{ year: 2021, name: 'هێڤی', sent: 3 }, { year: 2022, name: 'Rêbaz', sent: 2 }] });
expect(yourYears(dy, y21)).toBeNull();
```

- [ ] **Step 2:** Run `npx vitest run tests/stats/messages.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: message stats"`

### Task 8: Clock, stories, own media, follows

**Files:**
- Create: `src/stats/other.ts`, `tests/stats/other.test.ts`
- Modify: `src/stats/types.ts`

**Interfaces:**
- Produces types:
```ts
export interface ClockCard { kind: 'clock'; hours: number[]; peakHour: number; quietHour: number } // hours.length === 24
export interface StoriesCard { kind: 'stories'; totals: Record<StoryKind, number>; total: number; topAccounts: Ranked;
  watched?: { top: Ranked; from: string; to: string } }
export interface OwnMediaCard { kind: 'ownMedia'; stories: OwnMedia[]; posts: OwnMedia[] }
export interface FollowsCard { kind: 'follows'; followed: number; firstFollowed?: { username: string; day: string };
  newFollowers: number; notFollowingBack?: string[] }
```
- Functions `clock`, `storiesReacted`, `ownMedia`, `follows`, each `(d, p) => XCard | null`.

Rules:
- `clock`:
  - Counts likes plus my sent messages, by `localHour`.
  - Peak and quiet hours go to the earliest hour on a tie.
  - Null if the total is 0.
- `storiesReacted`:
  - `topAccounts` has 3 entries, using owners of kind `poll` and `like` only.
  - `watched` (top 3 owners in `storiesViewed`) appears only when `inPeriod(d.exportTs, p)` and `storiesViewed` is non-empty.
- `follows`:
  - `firstFollowed` = the earliest follow in the period.
  - `notFollowingBack` = following usernames not in followers, sorted ascending, for `kind: 'all'` only.

- [ ] **Step 1: Write failing tests.** Key assertions:

```ts
expect(clock(d, y)!.hours[20]).toBe(2); expect(clock(d, y)!.peakHour).toBe(20); expect(clock(d, y)!.quietHour).toBe(0);
expect(storiesReacted(d, y)!.totals).toEqual({ poll: 2, quiz: 1, question: 0, slider: 0, like: 1, sticker: 0 });
expect(storiesReacted(d, y)!.topAccounts).toEqual([{ name: 'a', count: 2 }, { name: 'b', count: 1 }]); // quiz owner ignored
expect(storiesReacted(d, y)!.watched).toBeUndefined();
expect(ownMedia(d, { kind: 'year', year: 2019 })!.stories).toHaveLength(2);
expect(follows(d, { kind: 'all' })!.notFollowingBack).toEqual(['x', 'z']);
expect(follows(d, y)!.notFollowingBack).toBeUndefined();
expect(follows(d, { kind: 'all' })!.firstFollowed).toEqual({ username: 'first.one', day: '2019-07-09' });
```

- [ ] **Step 2:** Run `npx vitest run tests/stats/other.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: clock, stories, own media and follow stats"`

### Task 9: Instagram type and roast (the owner reviews the wording)

**Files:**
- Create: `src/stats/persona.ts`, `tests/stats/persona.test.ts`
- Modify: `src/stats/types.ts`

**Interfaces:**
- Produces:
  - `interface TypeCard { kind: 'type'; name: string; line: string }`
  - `interface RoastCard { kind: 'roast'; lines: string[] }`
  - `instaType(d: ExportData, p: Period): TypeCard`, `roast(d: ExportData, p: Period): RoastCard` (never null)
  - In `src/stats/facts.ts`: `FACT_TEMPLATES` (exported for the word scan) and
    `funFact(c: TopPeopleCard | ClockCard | ReelPaceCard | CallsCard | MostLikedCard | SavesCard, periodDays: number): string | null`

Signals for the period: L likes, S saves, M my sent messages, R my reels sent, C comments, Q story interactions.
Types are checked in order and the first match wins. This is draft wording for the owner to review:

| name | rule | line |
|---|---|---|
| The Reel Courier | R ≥ 100 and R ≥ 0.25·L | You don't keep a good reel to yourself. |
| The Collector | S ≥ 50 and S ≥ 0.5·L | Saved for later. Later never came. |
| The Chatterbox | M ≥ 500 and M ≥ 2·L | Instagram is your messaging app with extra steps. |
| The Commentator | C ≥ 100 | The comment section knows your name. |
| The Poll Voter | Q ≥ 100 | Every poll, every quiz, every slider. |
| The Double-Tapper | L ≥ 1000 | Your thumb has a gym membership. |
| The Quiet Scroller | otherwise | You watch more than you say. |

Roast: take the templates below in this order, keeping those whose condition holds. Fill in the real
numbers and names, and keep the first 3. If none hold, use the fallback.
1. Top reel buddy has 50+ reels: "You sent {name} {n} reels. That's not friendship, that's a delivery service."
2. Top person has 1,000+ messages in total: "{n} messages with {name}. At this point just move in together."
3. Most-liked account has 50+ likes: "{n} likes for {name}. They should be paying you."
4. S ≥ 100: "{n} saves. You're not saving posts, you're building an archive you'll never open."
5. notInterested ≥ 100: "You told Instagram 'not interested' {n} times. It still didn't listen."
6. C ≥ 100: "{n} comments. You're basically staff in some comment sections."
7. Fallback: "A quiet one. Instagram barely noticed you, and honestly that's a flex."

Fun facts (one per card, draft wording for the owner; null when the condition fails):
- topPeople, `allSent` ≥ 20: "{pct}% of everything you sent went to {name}." (pct = round(#1 sent / allSent · 100))
- clock: the busiest 4 hours in a row (wrapping past midnight, earliest start on a tie). "{pct}% of your likes and
  messages land between {from} and {to}." Hours read "6 pm", "12 am". Null when that window starts before 6 am.
- reelPace: perDay ≥ 1: "That's {perDay} reels a day, every day." Otherwise, with n = round(periodDays / (liked + saved + sent)):
  "That's one reel every {n} days."
- calls, totalSec ≥ 3600: "That's {h} hours on calls." (h rounded to 1 decimal, no trailing ".0")
- mostLiked, top count ≥ 5: n = max(1, round(periodDays / count)); n = 1: "You liked something from {name} almost every day.",
  else "You liked something from {name} every {n} days."
- saves, total ≥ 10: "That's {n} saves a week." (n = total / (periodDays / 7), rounded to 1 decimal, no trailing ".0")

- [ ] **Step 1: Write failing tests**

```ts
expect(instaType(makeData({ /* 120 reel shares, 200 likes */ }), y).name).toBe('The Reel Courier');
expect(instaType(makeData({}), y).name).toBe('The Quiet Scroller');
expect(roast(dBig, y).lines).toHaveLength(3);
expect(roast(dBig, y).lines[0]).toBe('You sent هێڤی 120 reels. That\'s not friendship, that\'s a delivery service.');
expect(roast(makeData({}), y).lines).toEqual(['A quiet one. Instagram barely noticed you, and honestly that\'s a flex.']);
for (const s of [...allTypeNamesAndLines, ...allRoastTemplates, ...FACT_TEMPLATES])
  expect(s).not.toMatch(/prayer|fajr|sleep|relig|night|morning|3\s?am/i);
expect(funFact({ kind: 'topPeople', people: [{ threadId: 't', name: 'هێڤی', sent: 30, total: 50 }], groups: [], allSent: 40 }, 365))
  .toBe('75% of everything you sent went to هێڤی.');
const h = new Array(24).fill(0); h[9] = 4; h[20] = 10; h[21] = 6;        // windows 18–21, 19–22, 20–23 tie at 16
expect(funFact({ kind: 'clock', hours: h, peakHour: 20, quietHour: 0 }, 365)).toBe('80% of your likes and messages land between 6 pm and 10 pm.');
const early = new Array(24).fill(0); early[3] = 10;
expect(funFact({ kind: 'clock', hours: early, peakHour: 3, quietHour: 0 }, 365)).toBeNull();
expect(funFact({ kind: 'calls', count: 4, missed: 0, totalSec: 11520, longest: { name: 'x', sec: 9000 } }, 365)).toBe("That's 3.2 hours on calls.");
expect(funFact({ kind: 'mostLiked', top: [{ name: 'a', count: 73 }], total: 80 }, 365)).toBe('You liked something from a every 5 days.');
expect(funFact({ kind: 'saves', total: 104, topAccounts: [] }, 364)).toBe("That's 2 saves a week.");
```

- [ ] **Step 2:** Run `npx vitest run tests/stats/persona.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Export the type table and the templates as constants, so the test can scan them.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5: Owner checkpoint.** Show the owner the type table, the roast lines and the fun facts, filled with their own
  2025 and All-time numbers (computed locally). Apply their wording edits and re-run the tests.
- [ ] **Step 6: Commit** `git add -A && git commit -m "feat: instagram type and roast"`

### Task 10: Deck, available years, headlines

**Files:**
- Create: `src/stats/deck.ts`, `tests/stats/deck.test.ts`
- Modify: `src/stats/types.ts` (add `type Card = (MostLikedCard | TopPeopleCard | … | TypeCard | RoastCard) & { delta?: string; fact?: string }`)

**Interfaces:**
- Produces:
  - `buildDeck(d: ExportData, p: Period): Card[]`
  - `availableYears(d: ExportData): number[]`: ascending, only years with at least one record in likes, saves, comments,
    threads' messages, storyInteractions, ownMedia, following, followers or notInterested
  - `headline(c: Card): { label: string; value: string }`: values use `toLocaleString('en-US')`
  - `mainCount(c: Card): number | null`: mostLiked `total`, topPeople `allSent`, calls `count`, emoji `emojiTotal`,
    words `total`, reelPace `reelsLiked`, saves `total`, comments `total`, notInterested `total`, stories `total`,
    ownMedia `stories.length + posts.length`, follows `followed`; every other kind null
  - `yearDelta(curr: number, prev: number, prevYear: number): string`: ratio ≥ 2 gives "{r}× {prevYear}" (r to 1 decimal,
    no trailing ".0"); otherwise pct = round((curr − prev) / prev · 100): |pct| < 5 gives "about the same as {prevYear}",
    pct > 0 gives "{pct}% more than {prevYear}", else "{−pct}% fewer than {prevYear}"

The order is fixed: mostLiked, topPeople, reelBuddies, replySpeed, calls, emoji, words, friendship, years, reelPace, clock,
topics, saves, comments, notInterested, stories, ownMedia, follows, type, roast. Null cards are dropped.
In a year view, a card gets `delta` when `mainCount` is a number and the same card for `year − 1` exists with a `mainCount`
above 0. Never in All time. A card gets `fact` from `funFact(card, periodDays(p, firstTs, exportTs))` when it is non-null.

- [ ] **Step 1: Write failing tests**

```ts
const d = makeData({ likes: [/* 2 non-reel likes in 2020, owner 'a', no hashtags */] });
expect(buildDeck(d, { kind: 'year', year: 2020 }).map(c => c.kind)).toEqual(['mostLiked', 'clock', 'type', 'roast']);
expect(availableYears(d)).toEqual([2020]);               // Review Focus 5: no empty years
expect(headline({ kind: 'mostLiked', top: [{ name: 'a', count: 12345 }], total: 12345 })).toEqual({ label: 'Most-liked account', value: 'a · 12,345' });
expect([yearDelta(123, 100, 2024), yearDelta(88, 100, 2024), yearDelta(104, 100, 2024), yearDelta(240, 100, 2024), yearDelta(200, 100, 2024)])
  .toEqual(['23% more than 2024', '12% fewer than 2024', 'about the same as 2024', '2.4× 2024', '2× 2024']);
const d2 = makeData({ likes: [/* 2 likes in 2020 and 3 in 2021, owner 'a' */] });
expect(buildDeck(d2, { kind: 'year', year: 2021 })[0].delta).toBe('50% more than 2020');
expect(buildDeck(d2, { kind: 'year', year: 2020 })[0].delta).toBeUndefined();
expect(buildDeck(d2, { kind: 'all' })[0].delta).toBeUndefined();
```

- [ ] **Step 2:** Run `npx vitest run tests/stats/deck.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Headline labels match the card titles in Task 12.
- [ ] **Step 4:** Run `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: deck building and headlines"`

### Task 11: App shell: theme, start screen, loading, errors, period picker

**Files:**
- Create: `src/ui/theme.css` (tokens and fonts from `docs/look.md`), `src/ui/App.tsx`, `src/ui/StartScreen.tsx`,
  `src/ui/LoadingScreen.tsx`, `src/ui/PeriodPicker.tsx`, `src/ui/media.ts`, `tests/ui/app.test.tsx`
- Modify: `src/main.tsx`, `package.json` (add the chosen `@fontsource` packages)

**Interfaces:**
- Consumes: `zipSource`, `folderSource`, `NotAZipError`, `loadExport`, `ExportError`, `availableYears`, `periodLabel`.
- Produces:
  - `App` state (signals): `{ screen: 'start' } | { screen: 'loading'; done: number; total: number } | { screen: 'error'; message: string } | { screen: 'ready'; data: ExportData; source: ExportSource; period: Period; view: 'picker' | 'deck' | 'summary'; index: number }`
  - `mediaUrl(src: ExportSource, path: string): Promise<string>` (a cached `blob:` URL) and `revokeAll(): void`
  - The `Deck` and `Summary` props used in Tasks 12 and 13:
    `Deck({ cards, startIndex, seed, onDone, onBack })` (`seed` = the year, or 0 for All time) and
    `Summary({ cards, period, years, problems, onOpen(index), onPeriod(p), onLoadAnother })`

Exact copy (layout as in `docs/mockups/b-zine.html`):
- Tag: "Insta Wrapped". Headline (h1): "Every year you spent on Instagram."
- Lead: "Your top people, reel buddies, Instagram clock and a roast. For each year and all time."
- Steps sticker: "First, get your export from Instagram", then 1 "In Instagram, open Accounts Center." 2 "Your information
  and permissions, then Download your information." 3 "Choose JSON and All time." 4 "Instagram tells you when it's
  ready, which can take a few hours. Download the ZIP."
- Phone button: "Choose your export ZIP". Desktop: drop zone "Drop your Instagram export ZIP here" with "Choose ZIP" and
  "Choose extracted folder", and a sample card with made-up names captioned "A sample card with made-up names".
- Trust line: "Free. No login. Nothing leaves your phone." ("your computer." on devices with a mouse)
- "Load another export"
- HTML error: "This export is HTML. Request a new one and choose JSON."
- Not-Instagram error: "This doesn't look like an Instagram export. Drop the .zip file Instagram sent you."
- Header: `@{username}`. When `data.problems` is non-empty, the picker shows "Some files couldn't be read: {list}".

Behaviour:
- The drop zone, "Choose ZIP", "Choose extracted folder" and the sample card are rendered only when
  `matchMedia('(pointer: fine)').matches` (devices with a mouse). Phones see "Choose your export ZIP" only.
- A dropped or chosen `.zip` goes to `zipSource`. A non-zip file, or a `NotAZipError`, shows the not-Instagram error.
- An `ExportError` maps to its message.
- The picker lists `availableYears` plus "All time". The latest year is preselected. "Start" opens the deck.
- "Load another export" calls `revokeAll()` and resets the state to `start`.

- [ ] **Step 1: Write failing tests** (with `vi.mock('../../src/parse/loadExport')`):

```ts
fireEvent.drop(screen.getByText('Drop your Instagram export ZIP here'), { dataTransfer: { files: [new File(['x'], 'photo.jpg')] } });
expect(await screen.findByText("This doesn't look like an Instagram export. Drop the .zip file Instagram sent you.")).toBeInTheDocument();
// loadExport rejects with ExportError('html')
expect(await screen.findByText('This export is HTML. Request a new one and choose JSON.')).toBeInTheDocument();
// loadExport resolves with makeData(likes in 2020 and 2021)
expect(await screen.findByRole('button', { name: '2021', pressed: true })).toBeInTheDocument();
expect(screen.getByRole('button', { name: 'All time' })).toBeInTheDocument();
fireEvent.click(screen.getByText('Load another export'));
expect(screen.getByRole('heading', { name: 'Every year you spent on Instagram.' })).toBeInTheDocument();
// phone: matchMedia('(pointer: fine)') mocked to false
expect(screen.queryByText('Choose extracted folder')).toBeNull();
expect(screen.queryByText('Drop your Instagram export ZIP here')).toBeNull();
expect(screen.getByText('Choose your export ZIP')).toBeInTheDocument();
expect(screen.getByText(/Nothing leaves your phone\./)).toBeInTheDocument();
```

- [ ] **Step 2:** Run `npx vitest run tests/ui/app.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Apply `docs/look.md`. The folder button uses `<input type="file" webkitdirectory>`.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: start screen, loading, errors and period picker"`

### Task 12: Card deck and card views

**Files:**
- Create: `src/ui/Deck.tsx`, `src/ui/cards/index.tsx` (`CardView({ card, source })` switches on `card.kind`),
  one file per card under `src/ui/cards/`, `src/ui/charts/Bars.tsx` (an SVG bar chart: `Bars({ values, labels, highlight? })`),
  `src/ui/format.ts`, `src/ui/motion.tsx`, `src/ui/guess.ts`, `tests/ui/format.test.ts`, `tests/ui/deck.test.tsx`

**Interfaces:**
- Consumes: `Card` types, `mediaUrl`, `headline`.
- Produces: `formatDuration(sec: number): string`, `formatNumber(n: number): string`, and `Deck` as declared in Task 11.
- Produces: `guessChoices(names: string[], seed: number): string[] | null` (null under 3 names; else
  `[names[1], names[0], names[names.length - 1]]` rotated left by `seed % 3`), `reducedMotion(): boolean`, and
  `CountUp({ value })` (counts from 0 to `value` over 700 ms with ease-out; `aria-label` is always the final formatted
  value; shows the final value at once under reduced motion).

Card titles (also the headline labels):
- Most-liked account
- Top 5 people you message
- Reel buddies
- Reply speed
- Calls
- Emoji & reactions
- Words you typed
- Firsts & streaks
- Your years
- Reel pace
- Your Instagram clock
- Your topics
- Saves
- Comments
- "Show me less"
- Stories
- Your posts & stories
- Follows
- Your Instagram type
- Roast

Fixed copy:
- watch note: "Instagram only kept your last {days} days of watching: {reels} reels"
- comments note: "of comments where Instagram recorded the account"
- stories watched: "Whose stories you watched most ({from} – {to})"

Clock and reel pace use `Bars`. Own media loads lazily through `mediaUrl` and shows counts only when `available` is false.
Videos are `muted loop playsinline`.

Fun layer:
- `delta` and `fact` render as small white stickers on the card when present.
- Guess game on topPeople: when `guessChoices` is non-null and the card isn't revealed yet, the card shows the heading
  "Who do you think is your #1?", one button per choice, and "Just show me". Any button reveals the card; a correct
  guess adds "You knew it.", a wrong one "It's {name}.". The Deck remembers revealed cards by index.
- Main numbers use `CountUp`. Stickers enter one after another (80 ms apart, a small drop and rotate settle), and the
  highlighter sweeps left to right. The type card adds a `.burst` of paper confetti the first time it opens only.
  Under reduced motion none of this animates.

- [ ] **Step 1: Write failing tests**

```ts
expect(formatDuration(25)).toBe('25 s'); expect(formatDuration(240)).toBe('4 min'); expect(formatDuration(11520)).toBe('3 h 12 min');
expect(formatNumber(12345)).toBe('12,345');
// Deck with [mostLiked, roast]
render(<Deck cards={cards} startIndex={0} onDone={done} onBack={back} />);
expect(screen.getByRole('heading', { name: 'Most-liked account' })).toBeInTheDocument();
fireEvent.keyDown(window, { key: 'ArrowRight' });
expect(screen.getByRole('heading', { name: 'Roast' })).toBeInTheDocument();
fireEvent.keyDown(window, { key: 'ArrowLeft' });
expect(screen.getByRole('heading', { name: 'Most-liked account' })).toBeInTheDocument();
fireEvent.keyDown(window, { key: ' ' }); fireEvent.keyDown(window, { key: ' ' });
expect(done).toHaveBeenCalledOnce();
expect(screen.getAllByText('هێڤی')[0]).toHaveAttribute('dir', 'auto');
expect(guessChoices(['a', 'b', 'c', 'd'], 0)).toEqual(['b', 'a', 'd']);
expect(guessChoices(['a', 'b', 'c', 'd'], 1)).toEqual(['a', 'd', 'b']);
expect(guessChoices(['a', 'b'], 0)).toBeNull();
// Deck with [topPeople(هێڤی, Rêbaz, aram.k, Dana), type, roast], seed 0
expect(screen.getByRole('heading', { name: 'Who do you think is your #1?' })).toBeInTheDocument();
fireEvent.click(screen.getByRole('button', { name: 'Rêbaz' }));
expect(screen.getByText("It's هێڤی.")).toBeInTheDocument();
expect(screen.getByRole('heading', { name: 'Top 5 people you message' })).toBeInTheDocument();
fireEvent.keyDown(window, { key: 'ArrowRight' });
expect(container.querySelector('.burst')).not.toBeNull();             // type card, first open
fireEvent.keyDown(window, { key: 'ArrowLeft' }); fireEvent.keyDown(window, { key: 'ArrowRight' });
expect(container.querySelector('.burst')).toBeNull();                 // second open
// a card with delta '50% more than 2020' and fact 'x' shows both texts
// CountUp: reduced motion mocked on → text '1,284' at once; off, with fake timers → '0' first, '1,284' after 800 ms
expect(screen.getByLabelText('1,284')).toHaveTextContent('1,284');
```

- [ ] **Step 2:** Run `npx vitest run tests/ui`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Clicking or tapping the right 2/3 of a card goes forward, and the left 1/3 goes back.
  Motion is off under `prefers-reduced-motion`.
- [ ] **Step 4:** Run `npx vitest run tests/ui`. Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: card deck and card views"`

### Task 13: Summary and save as image

**Files:**
- Create: `src/ui/Summary.tsx`, `src/ui/saveImage.ts`, `src/ui/share.ts`, `tests/ui/summary.test.tsx`, `tests/ui/share.test.ts`
- Modify: `src/ui/Deck.tsx` (a "Save image" button on each card), `src/ui/App.tsx`

**Interfaces:**
- Produces: `Summary` as declared in Task 11, and `saveCardAsPng(node: HTMLElement, fileName: string): Promise<void>`.
- Produces (`src/ui/share.ts`):
  - `shareFooter(loc: { protocol: string; hostname: string; pathname: string }): string`: "Make yours at {hostname}{pathname
    without a trailing index.html or slash}" for `https:` when the hostname isn't `localhost` or `127.0.0.1`; otherwise
    "Made with Insta Wrapped"
  - `cardFileName(p: Period, index: number, kind: string): string` = `insta-wrapped-{all|YYYY}-{NN}-{kind}.png` (NN = index + 1, 2 digits)
  - `saveAll(items: { node: HTMLElement; kind: string }[], p: Period, nav: { canShare?: (d: ShareData) => boolean; share?: (d: ShareData) => Promise<void> } = navigator, onProgress?: (done: number, total: number) => void): Promise<'shared' | 'zip'>`:
    renders each node to PNG, then shares the files when `nav.canShare?.({ files })` is true, else downloads
    `insta-wrapped-{all|YYYY}.zip` built with zip.js `ZipWriter(new BlobWriter('application/zip'))`

`saveCardAsPng`:
- uses `toPng` from `html-to-image`, with `fontEmbedCSS` = the concatenated `cssText` of every `@font-face` rule in `document.styleSheets` (already `data:` URLs)
- downloads through an `<a download>` with a `blob:` URL
- file name from `cardFileName`
- the card markup includes `<footer class="save-only">{shareFooter(location)}</footer>`, hidden on screen; the node gets
  the class `saving` during capture, and `.saving .save-only` shows it, so the footer appears only in images

The summary has a "Save all cards" button. It renders the period's cards off-screen (laid out, not `display: none`),
calls `saveAll`, and shows "Saving {done} of {total}…" while it runs.

- [ ] **Step 1: Write failing test**

```ts
render(<Summary cards={cards} period={{ kind: 'all' }} years={[2020, 2021]} problems={['saved_posts.json']} onOpen={open} onPeriod={setP} onLoadAnother={again} />);
expect(screen.getByText('Most-liked account')).toBeInTheDocument();
expect(screen.getByText("Some files couldn't be read: saved_posts.json")).toBeInTheDocument();
fireEvent.click(screen.getByText('Roast'));
expect(open).toHaveBeenCalledWith(1);
fireEvent.click(screen.getByRole('button', { name: '2020' }));
expect(setP).toHaveBeenCalledWith({ kind: 'year', year: 2020 });
expect(screen.getByRole('button', { name: 'Save all cards' })).toBeInTheDocument();
```

`tests/ui/share.test.ts` (with `vi.mock('html-to-image', () => ({ toPng: async () => 'data:image/png;base64,iVBORw0KGgo=' }))`):

```ts
expect(shareFooter({ protocol: 'https:', hostname: 'friend.github.io', pathname: '/insta-wrapped/' })).toBe('Make yours at friend.github.io/insta-wrapped');
expect(shareFooter({ protocol: 'https:', hostname: 'friend.github.io', pathname: '/insta-wrapped/index.html' })).toBe('Make yours at friend.github.io/insta-wrapped');
expect(shareFooter({ protocol: 'file:', hostname: '', pathname: '/C:/x/index.html' })).toBe('Made with Insta Wrapped');
expect(shareFooter({ protocol: 'https:', hostname: 'localhost', pathname: '/' })).toBe('Made with Insta Wrapped');
expect(cardFileName({ kind: 'year', year: 2025 }, 1, 'topPeople')).toBe('insta-wrapped-2025-02-topPeople.png');
const share = vi.fn(async () => {});
expect(await saveAll([{ node: n1, kind: 'mostLiked' }, { node: n2, kind: 'topPeople' }], y25, { canShare: () => true, share })).toBe('shared');
expect(share.mock.calls[0][0].files.map((f: File) => f.name)).toEqual(['insta-wrapped-2025-01-mostLiked.png', 'insta-wrapped-2025-02-topPeople.png']);
expect(await saveAll([{ node: n1, kind: 'mostLiked' }], y25, {})).toBe('zip');
```

- [ ] **Step 2:** Run `npx vitest run tests/ui/summary.test.tsx tests/ui/share.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** both and wire them into `App`: deck `onDone` goes to the summary.
- [ ] **Step 4:** Run `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: summary grid and save card as image"`

### Task 14: Offline build checks, real-export check, manual run

**Files:**
- Create: `scripts/check-build.mjs`, `tests/real/fsSource.ts`, `tests/real/realExport.test.ts`, `README.md`
- Modify: `package.json` (`build: tsc --noEmit && vite build && node scripts/check-build.mjs`)

**Interfaces:**
- Consumes: `loadExport`, every stat function, `ExportSource`.
- Produces: `fsSource(dir: string): ExportSource` (`node:fs`, recursive), test-only.

- [ ] **Step 1: Write `scripts/check-build.mjs`.** It exits 1 with a message unless:
  - `dist/` contains only `index.html`
  - the file contains `http-equiv="Content-Security-Policy"` and `connect-src 'none'`
  - it has no matches for `/<script[^>]+\bsrc=/`, `/<link[^>]+\bhref=["']?(?!data:)/`, `/url\(\s*['"]?https?:/` or `/@import/`
- [ ] **Step 2:** Run `npm run build`. Expected: it ends with the check passing. Break it once on purpose (add
  `<link href="https://x">` to `index.html`), confirm it fails, then revert.
- [ ] **Step 3: Write `tests/real/realExport.test.ts`.** Read `local/expected.json` (call it `e`) if it
  exists, and wrap everything in `describe.skipIf(!e)`, with a 120 s timeout. Load
  `fsSource(e.exportPath)` and assert against `e`:

```ts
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
```

- [ ] **Step 4:** Run `npx vitest run tests/real`. Expected: PASS. If a number differs, find out why
  before changing anything. The expected numbers came from an independent script, so a mismatch
  is more likely a parser bug.
- [ ] **Step 5:** Run `npx vitest run`. Expected: PASS, with `tests/real` skipped.
- [ ] **Step 6: Manual run with the owner.** Double-click `dist/index.html`, then check each of these:
  - **(a) Folder:** "Choose extracted folder" on the reference export loads in under about 10 s, with progress shown.
  - **(b) ZIP:** load a ZIP of the export. Use the original download if it still exists, else make one with
    `Compress-Archive`. It loads with no memory spike to around the ZIP's size.
  - **(c) Network:** DevTools Network shows **0 requests** during (a) and (b).
  - **(d) Every period:** each year and All time tap through to the summary with no console errors.
  - **(e) Names:** Kurdish names render right-to-left and aren't garbled.
  - **(f) Stories:** the posts and stories collage shows real pictures, and videos play muted.
  - **(g) Save image:** it downloads a PNG with the right fonts.
  - **(h) Load another:** "Load another export" returns to the start screen, and dropping a `.jpg` shows the friendly error.
  - **(i) Phone layout:** in the browser pane's mobile preset (375 × 812), every card fits with no
    sideways scrolling, tap-right and tap-left navigate, and the folder button is hidden.
  - **(j) Motion:** numbers count up, stickers land one by one, and the type card bursts only the first time. With
    reduced motion turned on in Windows, everything appears at once.
  - **(k) Guess game:** a wrong and a right guess both reveal the card with the right line.
  - **(l) Save all:** on desktop it downloads one ZIP with every card, numbered in deck order.
  - **(m) Footer:** a saved image ends with "Made with Insta Wrapped" from `file://`.
- [ ] **Step 7:** Write `README.md`. For friends: the site link (filled in during Task 15), how to request
  the export, and "your file never leaves your device; the page is blocked from using the internet".
  For developers: `npm install`, `npm test`, `npm run build`, then double-click `dist/index.html`,
  plus how to run the local-only real check (create `local/expected.json`).
- [ ] **Step 8: Commit** `git add -A && git commit -m "chore: offline build check, real-export check, readme"`

### Task 15: Publish on GitHub Pages

**Files:**
- Create: `.github/workflows/pages.yml`
- Modify: `README.md` (add the site link)

**Interfaces:**
- Consumes: `npm test` and `npm run build` (which runs `scripts/check-build.mjs`) from Task 14.

- [ ] **Step 1: Privacy sweep.** Nothing leaves the PC until this is clean. Run, in Git Bash:
  `git log --all -p --format=%B | grep -n -i -f local/sweep.txt` (messages and diffs; author lines are checked next). `local/sweep.txt` is git-ignored and lists the owner's
  name, usernames, export folder names and distinctive numbers, one per line. Expected: no output. Also run `git status --ignored --short`. Expected: `local/` is listed as ignored.
  **Author email:** commits show the git author email publicly. Ask the owner whether to switch this repo to
  their GitHub no-reply address (`git config user.email <id>+<user>@users.noreply.github.com`, from GitHub →
  Settings → Emails) and rewrite the existing commits' author with it before the first push.
- [ ] **Step 2: Write `.github/workflows/pages.yml`.**

```yaml
name: Deploy to GitHub Pages
on:
  push: { branches: [main] }
  workflow_dispatch: {}
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: true }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: lts/*, cache: npm }
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with: { path: dist }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: '${{ steps.deployment.outputs.page_url }}' }
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

  Commit: `git add .github && git commit -m "ci: deploy to GitHub Pages"`.
- [ ] **Step 3: Owner checkpoint.** Publishing needs the owner's explicit yes.
  The owner creates an **empty public** repo named `insta-wrapped` on github.com (no README, no license)
  and sets Settings → Pages → Source to **GitHub Actions**.
  Then: `git remote add origin https://github.com/<owner>/insta-wrapped.git` and `git push -u origin main`.
  Git Credential Manager is already set up on this PC.
- [ ] **Step 4: Check the deploy.** The Actions tab shows the "Deploy to GitHub Pages" run green.
  `https://<owner>.github.io/insta-wrapped/` loads. In the browser pane, loading the reference export
  through "Choose extracted folder" adds **no** requests beyond the page itself (check with `read_network_requests`).
- [ ] **Step 5: Phone check with the owner.** On the owner's Android phone, open the link. Load an export
  ZIP from the phone's Downloads. Tap through one year and All time, and save one card as an image.
  Expected: no errors, readable cards, Kurdish names correct.
- [ ] **Step 6:** Put the link at the top of `README.md`, then `git commit -am "docs: site link"` and `git push`.
  Expected: the workflow redeploys green.
