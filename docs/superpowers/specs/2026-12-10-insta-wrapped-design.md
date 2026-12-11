# Insta Wrapped (local-first): design

Date: 2026-12-10
Status: approved; GitHub Pages hosting and phone support added 2026-12-10

## Intent

A personal "Instagram Wrapped" that runs entirely in the visitor's browser. Like existing online
Wrapped sites, it **asks for the export file**: you drop in an Instagram data export, and it turns it
into a tap-through story of cards for any single year or for all time. Then you can drop in another
account's export. Nothing about any one account is built in.

It is published on **GitHub Pages**, so friends can use it from a link, usually on their phones. It
also works as a single downloaded HTML file opened from disk.

The owner tried an existing online Wrapped site. They liked what it shows. They don't like that it:

- runs ads and trackers (about 200 of its 250 network requests),
- asks people to drop their data into a website that could send it anywhere,
- covers only the current year, although exports go back to the account's start,
- calls watch-based numbers "pace" when Instagram only keeps about 10 days of watch history,
- shows a "3am likes" card, which misreads people who are simply up early (work, prayer, kids).

**Why:** the data stays with whoever's export it is, the whole history is used, and every number is real.

## Goals

1. Zero network use by the page. It can't send anything anywhere, not even by mistake. Hosting
   only serves the page; the export is read inside the visitor's browser.
2. Every year in the export plus an **All time** view.
3. Exact numbers counted from the export. No estimates. Where Instagram only keeps a short
   window, the card says so plainly ("Instagram only kept your last 10 days of watching").
4. It feels like a Wrapped: full-screen cards you tap through, then a summary.
5. Kurdish and Arabic names show correctly (see "Text repair").
6. Works on **any account's export**. To do another account, drop in that export.
7. Works on **phones** (the main way friends will use it) and desktop.
8. Published on **GitHub Pages** from a **public** repo, rebuilt automatically on every push.

## Non-goals

- A copy of the reference site's look, brand, copy or images. We copy *what it does*, not how it looks.
- Ads, analytics, accounts, servers, a backend, or any sharing link for results.
- AI anything. The roast and the "Instagram type" come from fixed rules.
- Watch-based stats (reels/posts/stories viewed) beyond the window Instagram keeps.
- These stats, which the owner didn't pick: who-texts-first, voice notes, Kurdish-vs-English letters,
  the year reels took over, profile changes, devices, milestones, saved music, link history, searches.
- Ad interests, advertisers and Meta AI chats.
- Special handling for exports whose field labels are in another language (owner's decision).

## Anti-goals (it fails even if it "works" if…)

- any request leaves the page (fonts, CDNs, analytics, error reporting included);
- anyone's real export data, or the owner's personal details, end up in the public repo, its
  history or its test fixtures;
- a number is an estimate presented as exact;
- copy jokes about prayer times, sleep or religion. Early-morning activity is never mocked.

## Constraints

- **Where:** a standalone project folder `insta-wrapped` with its own git repo. It is pushed later
  to a **public** GitHub repo, `insta-wrapped`, under the owner's account.
- **Stack:** Vite + Preact + TypeScript with `@preact/signals`, the same stack as the owner's other app.
- **Output:** `npm run build` produces **one self-contained `index.html`** (e.g. via
  `vite-plugin-singlefile`). That same file is what GitHub Pages serves, and it also works when
  double-clicked (`file://`). `npm run dev` is for development.
- **Hosting:** GitHub Pages through a GitHub Actions workflow that builds and deploys `dist/` on every
  push to `main`. Pages can't set HTTP headers, so the lock-down lives in the page itself (next item).
- **Lock-down:** a Content-Security-Policy `<meta>` tag with `connect-src 'none'` and no external
  sources for scripts, styles, fonts, images or media (only inline, `data:` and `blob:`). Fonts are
  bundled inline. No service worker, no localStorage or IndexedDB. Data lives in memory only, and
  closing the tab forgets it.
- **Input:** a **drop zone for the export ZIP** (drag and drop, or a "Choose ZIP" button). On
  devices with a mouse there's also a "Choose extracted folder" option (`<input webkitdirectory>`).
  Phones use the ZIP only. For a ZIP, read only the entries needed, by random access (e.g.
  `@zip.js/zip.js` with a Blob reader). Never load the whole archive into memory: it can be close
  to 1 GB with media, and phones have little memory to spare. Media is read lazily as `blob:` URLs
  only when its card is shown.
- **Size:** a full export can be around 800 MB. The JSON that matters is about 60 MB, with the
  liked-posts file alone around 36 MB, plus hundreds of message files. Parsing must not freeze the
  page, and it must cope on a mid-range phone. Use a Web Worker if needed. It has to work from
  `file://` too, so a blob-URL worker is fine.
- **Phones:** cards are designed phone-first (a 375 px-wide portrait screen) and scale up to
  desktop. Navigation works by tapping (right side for next, left side for back) and by keyboard.
- **Time zone:** all dates and hours use the device's local time zone. Years are calendar years in local time.
- **Language:** the UI is in English. Any element showing a name or caption uses `dir="auto"` so
  Arabic-script text lays out right-to-left.
- **Repo hygiene:** the owner's export path and expected numbers live in a git-ignored local file
  (`local/expected.json`). Nothing personal is committed. The repo's history is checked for personal
  details before the first push.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Web page built to a single offline HTML file | Best "Wrapped" feel (cards, charts, collage). Can be hosted or double-clicked. The browser itself enforces no network. |
| B | Python script that writes a static report | Simple, but needs a re-run per change and feels like a document. Can't be used by friends from a link. |
| C | Installable desktop app (Electron/Tauri) | Much more setup and size, no privacy gain, and no phones. |

Hosting options considered for friends: Firebase Hosting (private repo possible), **GitHub Pages
(picked: public code that friends can inspect, auto-deploy on push)**, Netlify/Cloudflare (a new
account and tooling), sending the file (clumsy on phones). Sending the file still works as a fallback.

## How it works (user flow)

1. **Start screen:** the headline, one line on what you get, and the steps to request the export
   (Accounts Center → Your information and permissions → Download your information → **JSON**,
   **All time**, media optional; Instagram can take a few hours). Phones get one "Choose your export
   ZIP" button. Devices with a mouse get a drop zone, "Drop your Instagram export ZIP here", with
   "Choose ZIP" and "Choose extracted folder", plus a sample card with made-up names. Under the
   button, a trust line: "Free. No login. Nothing leaves your phone." ("computer" on desktop).
2. **Reading:** a progress indicator while files are parsed. Problems get a clear message
   instead of a broken page:
   - HTML-format export → "This export is HTML. Request a new one and choose JSON."
   - Not an Instagram export, or the key files are missing → a friendly message.
   - An export with a short date range → the period picker simply lists the years it has.
   - Missing sections (no messages, no media) → those cards are skipped.
3. **Period picker:** every year that has data, plus **All time**. It defaults to the latest year.
4. **Card deck:** full-screen cards, one at a time, like Instagram stories. Tap the right 2/3 to go on
   and the left 1/3 to go back, or use the Back and Next buttons, arrow keys or space. A card with
   no data for the chosen period is skipped.
5. **Summary:** after the roast, a grid showing every card's headline number for that period. From
   here you can switch period, open any card again, or **save all cards** at once.
6. **Load another export:** a button on the period picker and summary clears everything from
   memory and goes back to the start screen. The header shows which account is loaded (its username).
7. **Save as image:** any card can be saved as a PNG, rendered locally. Saved images carry a small
   footer that tells others where to make their own (see "Fun and sharing").

## The cards

"Period" means the chosen year, or All time. "You" is identified as described under "Who is me".
"1:1 chat" means an inbox thread with exactly 2 participants. "Group chat" means more than 2.
`message_requests/` and `broadcast/` threads are ignored everywhere.

In this order:

1. **Most-liked account.** `liked_posts.json`: group by the Owner → Username of each like.
   Show the top account with its like count, plus the next 4.
2. **Top 5 people you message.** 1:1 chats ranked by messages *you* sent in the period. Show the
   name (thread `title`), your sent count and the total both ways. Below it, separately, the top 3
   **group chats** by your sent messages. **Guess first:** when the period has at least 3 people, the
   card opens with "Who do you think is your #1?" and 3 choices: the real #1 and two others from
   #2–#5, in an order that is the same every time for that period. "Just show me" skips the guess.
   Any choice reveals the card with "You knew it." or "It's {name}." A revealed card stays revealed,
   and saved images and the summary always show the revealed card.
3. **Top 5 reel buddies.** 1:1 chats ranked by your messages whose `share.link` contains `/reel/`.
4. **Reply speed.** A *reply* is your message coming straight after the other person's message
   in the same thread, within 6 hours. Show your median reply time overall. Among your top 5 people
   (from card 2), show who replies to you fastest and slowest: their median reply to you, counting
   only people with at least 20 replies in the period.
5. **Calls.** Messages with `call_duration` (seconds). Show the number of calls, the total time,
   and the longest call with who it was with. Calls with 0 duration count as missed, shown separately.
6. **Emoji and reactions.** Your top 5 emoji in message text (grapheme clusters matching
   `\p{Extended_Pictographic}`), and your top 5 reactions given (`reactions[].actor` is you).
7. **Words you typed.** Words in your own sent message text in the period, counted with
   `Intl.Segmenter` (word granularity, `isWordLike`). Only messages with text and no share, photo,
   video, audio or call count, and Instagram's own system lines are left out ("Liked a message",
   "Reacted … to your message", "… sent an attachment.", "… unsent a message", "… started a video
   chat", "… started an audio call", "… named the group …", "… changed the group photo", "… added
   … to the group", "… left the group"). Show the total, the average per message, and a comparison:
   "about N novels" at 90,000 words each (one decimal, when N ≥ 0.5), otherwise "about N pages" at
   300 words each. Message text is only counted in memory. It is never shown, stored or put in an image.
8. **Firsts and streaks.** For each of the period's top 5 people: the date of the first-ever
   message in that chat (all time, even in a year view), and the longest run of consecutive local
   days with at least one message either way within the period. The #1 person leads: "You and
   {name} have been talking since {date}" and "Longest streak: {n} days". In All time only, two more
   firsts: the earliest like Instagram still has (date and account), and your earliest sent message
   in the export (date and who).
9. **Your years.** All time only. For each year with at least one message you sent in a 1:1 chat:
   that year's #1 person by your sent messages, with the count, oldest year first. Skipped when
   fewer than 2 years qualify.
10. **Reel pace.** Exact counts for the period: reels liked (liked-post URL contains `/reel/`),
   reels saved (same rule on `saved_posts.json`) and reels you sent. Also: the per-day average
   (period days; the current year counts up to the export date), the busiest day and the busiest
   month. **Watch note**, shown only when the period includes the export's last weeks: "Instagram
   only kept your last N days of watching: X reels", from `videos_watched.json`, with its real date range.
11. **Instagram clock.** 24 bars for the local hour of your likes plus your sent messages. Name the
   peak hour and the quietest hour. No labels or jokes about night or early-morning hours.
12. **Your topics.** Top 10 hashtags across liked posts in the period (Hashtags → Name).
13. **Saves.** Total saves and the top 5 most-saved accounts (`saved_posts.json` Owner). In
    All time only, saved collections (`saved_collections.json`) ranked by item count.
14. **Comments.** Count of `post_comments_*.json` + `reels_comments.json` in the period. Top 5
    accounts you comment on, from "Media Owner". Many comments don't record the owner, so the card
    says "of comments where Instagram recorded the account".
15. **"Show me less".** Count of `posts_you're_not_interested_in.json` in the period. Years with
    none skip the card.
16. **Stories you reacted to.** Per-period totals for poll votes, quiz answers, question replies,
    emoji sliders, story likes and sticker reactions (`story_interactions/`). Top 3 accounts whose
    stories you react to, from the Owner field on polls and story likes. Quizzes carry no owner, so
    they count only in totals. **Window note:** "whose stories you watched most", from
    `stories_viewed.json`, is shown only when the period includes its last 30 days, labelled with
    its real date range.
17. **Your posts and stories.** A collage of the period's own stories (`media/stories.json`:
    `uri`, `creation_timestamp`; jpg/webp/mp4) and posts (`media/posts.json`:
    `label_values[].media[].uri`), with counts. Videos show muted. If the export has no media files,
    show counts only.
18. **Follow timeline.** From `following.json` (username = `title`, `string_list_data[0].timestamp`):
    follows in the period and the first account followed in the period. All time shows the
    first account ever followed. From `followers_*.json` (username = `string_list_data[0].value`):
    new followers in the period. **Who doesn't follow back** = following minus followers, in All time
    only, because Instagram only gives today's follower list.
19. **Your Instagram type.** One label chosen by fixed rules from the period's stats. 5 to 8 types
    with thresholds. The owner reviews the wording.
20. **Roast.** 2 or 3 playful lines filled from templates using the period's real numbers. No AI.
    Respect the anti-goals. The owner reviews the wording.

## Fun and sharing

- **This year against last year.** In a year view, a card whose main count also exists for the year
  before (and is above 0 there) gets a small sticker: "23% more than 2024", "12% fewer than 2024",
  "about the same as 2024" (a change under 5%), or "2.4× 2024" (at least double). Never in All time.
  The main counts: likes (most-liked), messages you sent (top people), calls, emoji used, words typed, reels liked (reel pace), saves, comments, "show me less" taps,
  story reactions, your posts and stories, accounts followed. The wording carries the direction, not
  colour alone.
- **Fun facts.** A card can carry one short note sticker worked out from its own numbers, from fixed
  templates (no AI), e.g. "Half your likes and messages land between 6 and 11 pm." They follow the same
  wording rules as the roast, and the owner reviews them with the roast.
- **Motion.** Main numbers count up from 0 when a card opens (about 0.7 s). Stickers land one after
  another with a small wobble, and the highlighter sweeps across. The Instagram-type card gets one
  burst of paper confetti the first time it opens, and nowhere else. With reduced motion, everything
  shows in its final state at once, and screen readers always get the final numbers.
- **Image footer.** Saved images end with a small line: "Make yours at {site address}" when the page
  is opened from its https site, otherwise "Made with Insta Wrapped". It appears only in the image.
- **Save all.** One button on the summary saves every card of the period. Where the device can share
  files (most phones), it opens the share sheet with all the images. Otherwise it downloads one ZIP,
  `insta-wrapped-{all|YYYY}.zip`, with the images numbered in deck order.

## Data rules

- **Locations** (relative to the export root): `your_instagram_activity/{likes,saved,comments,messages,
  story_interactions,media}/…`, `connections/followers_and_following/…`,
  `ads_information/ads_and_topics/{videos_watched,posts_viewed}.json`, `media/{stories,posts,other}/…`.
  Threads can be split over several `message_N.json` files; merge them.
- **Record shapes:**
  - The "label_values" family (likes, saves, views, story interactions, not-interested):
    `{timestamp, label_values:[{label:"URL",href}, {label:"Caption"}, {label:"Title"},
    {title:"Owner", dict:[{dict:[{label:"Username",value}, …]}]}, {title:"Hashtags", dict:[{dict:[{label:"Name",value}]}]}]}`.
  - The "string_list_data" family (followers, following, liked comments, searches):
    `{title, string_list_data:[{href, value?, timestamp}]}`.
  - Comments: `string_map_data:{Comment, "Media Owner", Time:{timestamp}}`.
  - Messages: `{participants, title, messages:[{sender_name, timestamp_ms, content?, share?:{link},
    reactions?:[{reaction, actor}], call_duration?, audio_files?, photos?, videos?}]}`.
- **Other accounts' exports:** shapes can differ a little between accounts and over time. Tolerate
  missing fields and wrappers (e.g. `{"relationships_following": [...]}`). If a file can't be
  understood, skip its cards and note it on the summary. Never crash.
- **Timestamps:** seconds, except messages, which use `timestamp_ms`.
- **Export root:** the folder picked, or inside a ZIP, the level that holds `your_instagram_activity/`.
  Tolerate one extra wrapping folder.
- **Export date:** the latest timestamp found across the parsed files, capped at the current time.
  It is used as the "today" for the current year and for window notes.
- **All-time day count** (for per-day averages): from the account's first data point (signup) to the export date.
- **Text repair:** all strings come double-encoded (UTF-8 bytes stored as Latin-1 code points).
  Repair every string with a byte-level UTF-8 decode, and fall back to the original if decoding fails.
- **Who is me:** the participant present in the most inbox threads. The personal-info Name can be
  empty or differ from `sender_name`, so use it only to break ties. With no messages at all, fall back
  to the personal-info Name, then the Username.

## Checking against a real export

The owner's expected all-time numbers (likes, saves, threads, messages, reels sent, calls, stories,
follows, comments, not-interested, watch window, median reply time, peak like hour) were computed
by an independent script. They live in the git-ignored `local/expected.json`, together with the path
to the owner's export. A local-only test compares the app's numbers with that file. Without the file,
the test is skipped.

## Testing

- Unit tests (Vitest) for every parser and stat, run on **small synthetic fixtures** that copy
  the shapes above, including double-encoded Kurdish/Arabic names, split threads, missing
  owners and wrapper objects.
- The local-only real-export check above.
- Build check: the built `index.html` contains the CSP meta tag and no `http(s)://` resource
  references. A manual check with DevTools shows zero network requests, on the built file and on
  the GitHub Pages site.
- A phone check on a real Android phone using the GitHub Pages link.

## Look and feel

The look is **decided with the owner through mockups before any UI is built**, phone view first. It's
the first task of the plan. Chosen direction: **B, Sticker zine** (`docs/mockups/b-zine.html`): each
card has its own full colour, a big hero name or number, white taped stickers for the details and
ink pill buttons. The font pairing is picked from `docs/mockups/fonts.html`; `docs/look.md` records both. It's its own identity, not the reference site's. Use the installed design
skills (`frontend-design`, `ui-ux-pro-max`, `dataviz` for charts, VectorLab UX skills).
Charts are simple and readable. A small hand-rolled SVG is fine.

## Left to the builder

- Library choices within the constraints (zip reader, worker setup, PNG export).
- Code structure, and the exact thresholds for the types. The owner reviews the wording of types and roast.
- Card transitions and animation, within the look the owner approves, and respecting reduced-motion.
