# The look

Chosen with the owner on 2026-12-10: **B, Sticker zine**, with font pairing **3, Loud**.
Recoloured with the owner on 2026-12-11: six bright colours on night, and a final page modelled on one shareable card
(the owner found the paper, pink and blue "soulless" and the old summary grid too busy).
Reference mockup for type and layout: `docs/mockups/chosen.html`. Colours: this file wins.

## Idea

Each card is one full bright colour on a night background. The big name or number leads, white stickers hold the
details, and pills are the only buttons. One highlighter mark per screen points at the thing to notice.
The final page is one dark card: handle, period pill, your type as the headline, six tiles, the site's address.

## Colour

| Token | Hex | Use |
|---|---|---|
| `--night` | `#120F1F` | page background; the final page's card |
| `--cream` | `#FFF6E3` | text on night (about 17:1); cream cards |
| `--cream-2` | `#CBC4DC` | secondary text on night |
| `--ink` | `#120F1F` | text on the light colours and on white stickers |
| `--ink-2` | `#4A4458` | secondary text on the light colours and stickers |
| `--white` | `#FFFFFF` | stickers; text on violet (about 5.6:1) |
| `--red` | `#FF4D6D` | red cards (ink text, about 5.8:1) |
| `--yellow` | `#F4F14A` | yellow cards; the highlighter; the primary button and pill on night |
| `--sky` | `#38C8F5` | sky cards |
| `--violet` | `#7C3AED` | violet cards (white text) |
| `--peach` | `#FFC4A8` | peach cards |

- No grain: flat colours only.
- Each background class sets `--fg`, `--fg-2`, `--on-fg` (the colour of text on a filled `--fg`, i.e. the background
  itself), `--track` (progress bar), `--bar` (chart bars) and, on yellow, `--hl` (white instead of yellow).
- Primary button: `--fg` fill with `--on-fg` text; on night it's yellow with night text. Secondary: 2px `--fg` border.
- Shadow, the only one: `0 1px 2px rgba(0,0,0,.06), 0 6px 16px rgba(0,0,0,.07)`. No hard drop shadows.

### Card colours

Fixed by kind, so a card looks the same in every period. The six the final page shows first each have their own.

| Red | Yellow | Sky | Violet | Peach | Cream |
|---|---|---|---|---|---|
| mostLiked, comments, calls, roast | topPeople, words, years | reelPace, reelBuddies, stories | clock, replySpeed, type, notInterested | saves, emoji, topics, friendship | follows, ownMedia |

### Charts

`Bars` appears on clock (violet) and reel pace (sky). One series, the peak in the highlighter and labelled directly,
plus a screen-reader sentence describing the chart. Bars: night at 30% on light colours, white at 40% on violet.

### Final page

One card, also saved as one 1080 x 1920 image (laid out at 405 x 720): `@username` and a yellow "2025 Wrapped" pill,
"Your Instagram type" in yellow over the type name and its line, six tiles in a 2 x 2 x 2 grid (label, big value,
short line; names drop to a smaller, unexpanded size), and a yellow bar with the site's address. Tiles open their card.
Below the card: Save this image, See all cards again, Save all cards, Switch year, Load another export.

## Type

| Role | Font | Weight | Size / line height |
|---|---|---|---|
| Display: heroes, h1, ranks, big counts | Archivo at `font-stretch: 125%`, then **Noto Kufi Arabic** | 700 | hero 44/1.1, desktop h1 64/1.1, big number 32/1.1, count 20/1.1; letter-spacing -0.02em |
| Body | Archivo (normal width), then **Noto Sans Arabic** | 400 | 16/1.5; secondary 14/1.5; meta 12/1.4 |
| Labels and buttons | same as body | 600 | 16 |
| Note stickers (fun facts, guess result) | **Caveat**, then **Aref Ruqaa** | 600 (Ruqaa 700) | 22/1.3 |

- Weights in use: 400, 600, 700. Nothing above 700. Sizes in use: 12, 14, 16, 20, 22, 32, 44, 64.
- `font-variant-numeric: tabular-nums` on every number. `text-wrap: balance` on display, `pretty` on body.
- Every element showing a name gets `dir="auto"`, plus `[dir="auto"] { text-align: left; unicode-bidi: isolate; }`
  so Kurdish names keep their direction but line up with the card's left edge.
- Kurdish coverage was checked in `docs/mockups/fonts.html`: every Sorani letter (ئ ا ب پ ت ج چ ح خ د ر ڕ ز ژ س ش ع غ ف ڤ ق
  ک گ ل ڵ م ن و ۆ ه ە ی ێ) and Kurmanji letter (ç ê î û ş) is drawn by these fonts.

### Font files

Inline these as `@font-face` rules in `theme.css`, taking each `unicode-range` from the package's own CSS. Only these
subsets ship (about 620 KB before base64):

| Package | Files |
|---|---|
| `@fontsource-variable/archivo` | `archivo-latin-wdth-normal.woff2`, `archivo-latin-ext-wdth-normal.woff2` (wght and wdth axes) |
| `@fontsource-variable/noto-kufi-arabic` | `noto-kufi-arabic-arabic-wght-normal.woff2` |
| `@fontsource-variable/noto-sans-arabic` | `noto-sans-arabic-arabic-wght-normal.woff2` |
| `@fontsource-variable/caveat` | `caveat-latin-wght-normal.woff2`, `caveat-latin-ext-wght-normal.woff2` |
| `@fontsource/aref-ruqaa` | `aref-ruqaa-arabic-700-normal.woff2` |

Archivo's face declares `font-stretch: 62% 125%` and `font-weight: 100 900`. All faces use `font-display: block`, since
the fonts are inline and never wait on a network.

## Layout

Spacing tokens: 4, 8, 12, 16, 24, 32, 48, 64.

**Card (phone, and the card on desktop)**
- Full height. On desktop, the card is 375 px wide and centred, with rounded corners (24 px) and the soft shadow.
- From the top:
  - the progress bar (one 4 px segment per card, 4 px gaps);
  - the topline (period tag on the left, "n of N" on the right);
  - the card's label (16/600);
  - the hero name or number with one supporting line;
  - stickers.
- The navbar is pinned to the bottom: Back (secondary), Save image (48 px icon button with an accessible name), Next (primary).
- Stickers are white with one strip of tape (88 × 24, rotated -4deg). They tilt -1.2deg or 0.9deg, alternating.
- A list is one sticker with hairline rows (`rgba(0,0,0,.1)`), each row at least 56 px.
- The note sticker (fun fact) uses the note font, has a small pointer at the top left, and sits at the bottom of the card.
- The year-on-year sticker is a small untaped chip (14 px) under the hero line.
- The period tag is a label in the card's text colour, rotated -2deg.

**Start**
- Phone: tag, h1, lead, the steps sticker, then the button and trust line at the bottom.
- Desktop (pointer: fine): two columns. On the left, the headline, lead and drop zone (2 px dashed ink). On the right,
  a sample yellow card with made-up names, rotated 2deg, captioned "A sample card with made-up names".

**Guess game** (on the topPeople card before reveal)
- The heading "Who do you think is your #1?" is set as display at 32 px.
- Three choices follow, as white sticker buttons. Each is at least 56 px tall, with the name in display 20 px, left-aligned, alternating tilt.
- Then "Just show me" as a secondary pill.

Buttons are at least 48 px tall, with 8 px between targets. Focus: `outline: 2px solid var(--fg); outline-offset: 3px`.
Pressed: `scale(.97)`. Transitions name their properties, never `all`. Tap zones: the right 2/3 of a card goes forward
and the left 1/3 goes back, but taps on buttons and links don't count.

## Motion

| What | How |
|---|---|
| Count-up (a) | The hero number counts from 0 over 700 ms with `cubic-bezier(.2,.8,.2,1)`, once per card open. |
| Stickers (b) | Each sticker drops in from `translateY(-8px) rotate(var(--tilt) ± 3deg)` to its resting tilt over 320 ms, 80 ms apart, same easing. Then the highlighter mark sweeps from `scaleX(0)` to `scaleX(1)` (origin left) over 300 ms. |
| Confetti (d) | Only the first time the type card opens: about 12 paper shapes in red, sky, yellow and white. They burst from the hero, then fall and fade over 900 ms. The `.burst` element is removed when it ends. |
| Card change | The next card slides in 24 px from the direction of travel with an opacity fade, 220 ms. Going back reverses it. |

Under `prefers-reduced-motion: reduce`, nothing moves. Numbers show their final value, stickers sit at rest, and there is
no confetti or slide. Animations never block input. A tap during an animation goes straight to the next card.
