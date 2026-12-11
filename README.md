# Insta Wrapped

**Open it: https://sa3hand.github.io/insta-wrapped/**

A Wrapped for your Instagram, made from your own data export: every year you have, plus All time.
It runs entirely in your browser. Your file never leaves your device, and the page is blocked from
using the internet.

## Make yours

1. **Get your export from Instagram.**
   - In Instagram, open **Accounts Center**.
   - Go to **Your information and permissions**, then **Download your information**.
   - Choose **JSON** (not HTML) and **All time**.
   - Instagram tells you when it's ready, which can take a few hours. Download the ZIP.
2. **Open the page:** https://sa3hand.github.io/insta-wrapped/
3. **Choose your export ZIP.** On a computer you can also drop it on the page, or choose the extracted folder.
4. **Pick a year or All time** and tap through your cards. Save any card as an image, or save them all
   from the summary at the end.

### What happens to your data

- The page reads your export in your browser, on your device. There is no server, account, ad or tracker.
- The page carries a Content-Security-Policy with `connect-src 'none'`: the browser stops it from
  sending or fetching anything. You can check in your browser's developer tools (Network tab).
- Nothing is stored. Close the tab, or press **Load another export**, and it's gone.
- Your messages are only counted. Their text is never shown or kept.

## For developers

Needs Node 22.22, 24.15 or newer (what the test tools require).

```sh
npm install
npm test          # unit and component tests
npm run build     # type check, build, then the offline check
```

`npm run build` writes one self-contained file, `dist/index.html`, with every script, style and font
inside it. Double-click it to open it straight from disk. `scripts/check-build.mjs` fails the build
if `dist/` holds anything else, if the page loses its `connect-src 'none'` policy, or if it links to
any outside file.

### Checking against a real export (local only)

`tests/real/realExport.test.ts` compares the parser with numbers you counted yourself from a real,
extracted export. It runs only when `local/expected.json` exists. The `local/` folder is git-ignored,
so the file never leaves your machine. Create it with these fields:

```json
{
  "exportPath": "C:/path/to/extracted/export",
  "likes": 0, "reelLikes": 0, "saves": 0,
  "threads": 0, "groupThreads": 0, "messages": 0, "sentMessages": 0, "reelsSentAllThreads": 0,
  "topOneToOneSent": 0, "topOneToOneTotal": 0, "callsIncludingMissed": 0,
  "ownStories": 0, "ownPosts": 0, "following": 0, "followers": 0, "comments": 0,
  "notInterested": 0, "notInterestedFirstDay": "YYYY-MM-DD", "videosWatched": 0,
  "medianReplySec": 0, "peakLikeHour": 0
}
```

Then run `npx vitest run tests/real`. Where the file doesn't exist, the test is skipped.

Never commit a real export, or numbers or names from one.

## Sound credits

Most sounds are made by the page itself. Five short clips are real recordings, all CC0 (public domain),
cut to about 1.5 seconds each and kept inside the page:

- Laugh: [klaugh](https://freesound.org/people/Charliefarley/sounds/33876/) by Charliefarley (Freesound)
- Laughing so hard it hurts: [Delirious laughter #12](https://bigsoundbank.com/delirious-laughter-12-s2102.html) (BigSoundBank)
- Gasp: [Gasp](https://freesound.org/people/Dvideoguy/sounds/207779/) by Dvideoguy (Freesound)
- Sniffles: [Sniffles](https://freesound.org/people/ThunderQuads/sounds/467203/) by ThunderQuads (Freesound)
- Audience laughing: [Audience laughing](https://freesound.org/people/Soundeffects4You/sounds/231258/) by Soundeffects4You (Freesound)

## License

MIT, see [LICENSE](LICENSE).
