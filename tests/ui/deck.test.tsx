import { act, fireEvent, render, screen } from '@testing-library/preact';
import { buildDeck, title } from '../../src/stats/deck';
import type { Card } from '../../src/stats/types';
import { iso } from '../../src/stats/facts';
import { lang } from '../../src/i18n';
import { Bars } from '../../src/ui/charts/Bars';
import { Deck } from '../../src/ui/Deck';
import { guessChoices } from '../../src/ui/guess';
import { CountUp } from '../../src/ui/motion';
import { saveCardAsPng } from '../../src/ui/saveImage';
import { YearChoices } from '../../src/ui/Years';
import { local, makeData, msg, post } from '../fixtures/data';

vi.mock('../../src/ui/saveImage', async importOriginal => ({
  ...(await importOriginal<typeof import('../../src/ui/saveImage')>()),
  saveCardAsPng: vi.fn(async () => {}),
}));

const reduce = (on: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)' ? on : false, media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  })) as typeof window.matchMedia;
};
beforeEach(() => { reduce(false); vi.mocked(saveCardAsPng).mockClear(); });

const mostLiked: Card = { kind: 'mostLiked', top: [{ name: 'هێڤی', count: 73 }, { name: 'Rêbaz', count: 40 }], total: 200 };
const roast: Card = { kind: 'roast', lines: ['A quiet one.'] };
const person = (threadId: string, name: string, sent: number) => ({ threadId, name, sent, total: sent * 2 });
const topPeople: Card = {
  kind: 'topPeople', groups: [{ name: 'Family', sent: 12 }], allSent: 80,
  people: [person('t1', 'هێڤی', 30), person('t2', 'Rêbaz', 20), person('t3', 'aram.k', 10), person('t4', 'Dana', 8)],
};
const type: Card = { kind: 'type', name: 'The Collector', line: 'Saved for later. Later never came.' };
const heading = (name: string) => screen.getByRole('heading', { name });
const key = (k: string) => fireEvent.keyDown(window, { key: k });

describe('Deck', () => {
  it('moves with the arrow keys and space, and finishes after the last card', () => {
    const done = vi.fn(), back = vi.fn();
    render(<Deck cards={[mostLiked, roast]} startIndex={0} onDone={done} onBack={back} />);
    expect(heading('Most-liked account')).toBeInTheDocument();
    key('ArrowRight');
    expect(heading('Roast')).toBeInTheDocument();
    key('ArrowLeft');
    expect(heading('Most-liked account')).toBeInTheDocument();
    key(' '); key(' ');
    expect(done).toHaveBeenCalledOnce();
    expect(back).not.toHaveBeenCalled();
  });

  it('moves the other way in Kurdish, where the next card is to the left', () => {
    lang.value = 'ckb';
    try {
      render(<Deck cards={[mostLiked, roast]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
      expect(heading(title('mostLiked'))).toBeInTheDocument();
      key('ArrowLeft');
      expect(heading(title('roast'))).toBeInTheDocument();
      key('ArrowRight');
      expect(heading(title('mostLiked'))).toBeInTheDocument();
    } finally { lang.value = 'en'; }
  });

  it('keeps names in their own direction', () => {
    render(<Deck cards={[mostLiked, roast]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(screen.getAllByText('هێڤی')[0]).toHaveAttribute('dir', 'auto');
  });

  it('goes back to the picker from the first card', () => {
    const back = vi.fn();
    render(<Deck cards={[mostLiked, roast]} startIndex={0} onDone={() => {}} onBack={back} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(back).toHaveBeenCalledOnce();
  });

  it('goes forward on the right 2/3 of the card and back on the left 1/3, but not from buttons', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 375, height: 700, right: 375, bottom: 700, x: 0, y: 0, toJSON() {} });
    const { container } = render(<Deck cards={[mostLiked, roast]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    const card = container.querySelector('.card')!;
    fireEvent.click(card, { clientX: 300 });
    expect(heading('Roast')).toBeInTheDocument();
    fireEvent.click(card, { clientX: 100 });
    expect(heading('Most-liked account')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save as image' }));
    expect(heading('Most-liked account')).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('saves the card on screen as an image, revealed and with its footer', async () => {
    const { container } = render(<Deck cards={[topPeople, roast]} startIndex={0} period={{ kind: 'year', year: 2025 }} onDone={() => {}} onBack={() => {}} />);
    expect(screen.getByText('Who do you think is your #1?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save as image' }));
    await vi.waitFor(() => expect(saveCardAsPng).toHaveBeenCalledOnce());
    const [node, name] = vi.mocked(saveCardAsPng).mock.calls[0];
    expect(name).toBe('insta-wrapped-2025-01-topPeople.png');
    expect(node.querySelector('.save-only')).toHaveTextContent('Made with Insta Wrapped');
    expect(node.textContent).toContain('Rêbaz'); // the list, not the guess
    expect(node.textContent).not.toContain('Who do you think');
    expect(await screen.findByText('Image saved')).toBeInTheDocument();
    expect(container.querySelector('.offscreen')).toBeNull();
    expect(screen.getByText('Who do you think is your #1?')).toBeInTheDocument();
  });

  it("says when the image couldn't be saved", async () => {
    vi.mocked(saveCardAsPng).mockRejectedValueOnce(new Error('no'));
    render(<Deck cards={[mostLiked]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save as image' }));
    expect(await screen.findByText("The image couldn't be saved. Try again.")).toBeInTheDocument();
  });

  it('leaves space on a focused button to the button', () => {
    render(<Deck cards={[mostLiked, roast]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Next' }), { key: ' ' });
    expect(heading('Most-liked account')).toBeInTheDocument();
  });

  it('shows the year-on-year note and the fun fact', () => {
    render(<Deck cards={[{ ...mostLiked, delta: '50% more than 2020', fact: 'x' }]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(screen.getByText('50% more than 2020')).toBeInTheDocument();
    expect(screen.getByText('x')).toBeInTheDocument();
  });

  it('shows your most-said words with how many times, the first one big', () => {
    const card: Card = { kind: 'topWords', top: [{ name: 'bro', count: 217 }, { name: 'kaka', count: 53 }, { name: 'yo', count: 1 }] };
    render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(heading("Words you couldn't stop saying")).toBeInTheDocument();
    expect(screen.getByText('bro')).toHaveClass('hero');
    expect(screen.getByText(/Your most-said word/)).toHaveTextContent(/times\. Your most-said word\.$/);
    expect(screen.getByText('kaka').closest('li')).toHaveTextContent('53times');
    expect(screen.getByText('yo').closest('li')).toHaveTextContent('1time');
  });

  it('shows your longest run of days in a row on the opener, from 3 days', () => {
    const opener = (streak: number): Card => ({ kind: 'opener', total: 900, perDay: 3, likes: 900, messages: 0, streak });
    const r = render(<Deck cards={[opener(41)]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(screen.getByText('🔥 41 days in a row')).toBeInTheDocument();
    r.unmount();
    render(<Deck cards={[opener(2)]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(screen.queryByText(/in a row/)).toBeNull();
  });

  it('shows every kind of card under its own title', () => {
    const d = makeData({
      likes: [post(local(2021, 1, 1), 'https://www.instagram.com/reel/1/', 'a', ['tailor'])],
      saves: [post(local(2021, 1, 2), 'https://www.instagram.com/p/2/', 'b')],
      comments: [{ ts: local(2021, 1, 3), owner: 'c' }],
      notInterested: [local(2021, 1, 4)],
      storyInteractions: [{ ts: local(2021, 1, 5), kind: 'poll', owner: 'a' }],
      ownMedia: [{ ts: local(2021, 1, 6), kind: 'story', path: 's.jpg', media: 'image', available: false }],
      following: [{ ts: local(2021, 1, 7), username: 'f' }],
      threads: [{ id: 't', title: 'هێڤی', participants: ['هێڤی', 'Me'], isGroup: false, messages: [
        msg(local(2020, 5, 1), 'Me', { text: 'old' }),
        msg(local(2021, 1, 1, 10), 'هێڤی', { text: 'hi' }),
        msg(local(2021, 1, 1, 10, 1), 'Me', { text: 'hey 😂', reactions: [{ emoji: '❤️', actor: 'Me' }] }),
        msg(local(2021, 1, 1, 10, 2), 'Me', { text: 'yo yo yo bro bro bro ok ok ok' }),
        msg(local(2021, 1, 2), 'Me', { shareLink: 'https://www.instagram.com/reel/9/' }),
        msg(local(2021, 1, 3), 'هێڤی', { callSeconds: 60 }),
      ] }],
    });
    const cards = buildDeck(d, { kind: 'all' });
    expect(cards).toHaveLength(16); // the opener; Odds & ends; How you talk; Time together; the roast spread over the cards;
    render(<Deck cards={cards} startIndex={0} seed={0} onDone={() => {}} onBack={() => {}} />);
    for (const [i, c] of cards.entries()) {
      const skip = screen.queryByRole('button', { name: 'Just show me' });
      if (skip) fireEvent.click(skip);
      expect(heading(title(c.kind))).toBeInTheDocument();
      expect(screen.getByText(`${i + 1} of 16`)).toBeInTheDocument();
      key('ArrowRight');
    }
  });
});

describe('guess game', () => {
  it('picks three choices in a fixed order', () => {
    expect(guessChoices(['a', 'b', 'c', 'd'], 0)).toEqual(['b', 'a', 'd']);
    expect(guessChoices(['a', 'b', 'c', 'd'], 1)).toEqual(['a', 'd', 'b']);
    expect(guessChoices(['a', 'b', 'c'], 2026)).toEqual(['a', 'c', 'b']);
    expect(guessChoices(['a', 'b'], 0)).toBeNull();
  });

  it('asks first, then reveals the card', () => {
    render(<Deck cards={[topPeople, type, roast]} startIndex={0} seed={0} onDone={() => {}} onBack={() => {}} />);
    expect(heading('Who do you think is your #1?')).toBeInTheDocument();
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(expect.arrayContaining(['Rêbaz', 'هێڤی', 'Dana', 'Just show me']));
    fireEvent.click(screen.getByRole('button', { name: 'Rêbaz' }));
    expect(screen.getByText(`It's ${iso('هێڤی')}.`)).toBeInTheDocument();
    expect(heading('Top 5 people you message')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Who do you think is your #1?' })).toBeNull();
    key('ArrowRight'); key('ArrowLeft');
    expect(screen.getByText(`It's ${iso('هێڤی')}.`)).toBeInTheDocument(); // stays revealed
  });

  it('says so when the guess is right', () => {
    render(<Deck cards={[topPeople]} startIndex={0} seed={0} onDone={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'هێڤی' }));
    expect(screen.getByText('You knew it.')).toBeInTheDocument();
  });

  it('skips the game with fewer than 3 people', () => {
    render(<Deck cards={[{ ...topPeople, people: topPeople.people.slice(0, 2) }]} startIndex={0} seed={0} onDone={() => {}} onBack={() => {}} />);
    expect(screen.queryByRole('heading', { name: 'Who do you think is your #1?' })).toBeNull();
  });
});

describe('deck memory', () => {
  it('keeps a revealed guess and the spent confetti when the deck opens again', () => {
    const memory = { results: new Map<number, string>(), burstSeen: false };
    const first = render(<Deck cards={[topPeople, type]} startIndex={0} memory={memory} onDone={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Rêbaz' }));
    key('ArrowRight');
    expect(first.container.querySelector('.burst')).not.toBeNull();
    first.unmount();
    const again = render(<Deck cards={[topPeople, type]} startIndex={0} memory={memory} onDone={() => {}} onBack={() => {}} />);
    expect(screen.queryByRole('heading', { name: 'Who do you think is your #1?' })).toBeNull();
    expect(screen.getByText(`It's ${iso('هێڤی')}.`)).toBeInTheDocument();
    key('ArrowRight');
    expect(again.container.querySelector('.burst')).toBeNull();
  });
});

describe('confetti', () => {
  it('bursts the first time the type card opens only', () => {
    const { container } = render(<Deck cards={[topPeople, type, roast]} startIndex={0} seed={0} onDone={() => {}} onBack={() => {}} />);
    key('ArrowRight');
    expect(container.querySelector('.burst')).not.toBeNull();
    key('ArrowLeft'); key('ArrowRight');
    expect(container.querySelector('.burst')).toBeNull();
  });

  it('never bursts with reduced motion', () => {
    reduce(true);
    const { container } = render(<Deck cards={[type]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(container.querySelector('.burst')).toBeNull();
  });
});

describe('CountUp', () => {
  it('shows the final number at once with reduced motion', () => {
    reduce(true);
    render(<CountUp value={1284} />);
    expect(screen.getByLabelText('1,284')).toHaveTextContent(/^1,284$/);
  });

  it('counts up from 0', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout'] });
    render(<CountUp value={1284} />);
    expect(screen.getByLabelText('1,284')).toHaveTextContent(/^0$/);
    act(() => { vi.advanceTimersByTime(800); });
    expect(screen.getByLabelText('1,284')).toHaveTextContent(/^1,284$/);
    vi.useRealTimers();
  });

  it('keeps one decimal for decimal values', () => {
    reduce(true);
    render(<CountUp value={2.5} />);
    expect(screen.getByLabelText('2.5')).toHaveTextContent(/^2\.5$/);
  });
});

describe('Bars', () => {
  it('draws one bar per value, marks the peak and describes the chart', () => {
    const { container } = render(<Bars values={[1, 4, 2]} labels={['Liked', 'Saved', 'Sent']} highlight={1} peakLabel="4" summary="Reels: 1 liked, 4 saved, 2 sent." />);
    const bars = container.querySelectorAll('.bars span');
    expect(bars).toHaveLength(3);
    expect(bars[1]).toHaveClass('peak');
    expect((bars[1] as HTMLElement).style.height).toBe('100%');
    expect((bars[0] as HTMLElement).style.height).toBe('25%');
    expect(screen.getByText('Reels: 1 liked, 4 saved, 2 sent.')).toBeInTheDocument();
  });
});

describe('posts and stories card', () => {
  const item = (kind: 'story' | 'post', i: number) => ({ ts: local(2025, 1, 1 + i), kind, path: `media/${kind}/${i}.jpg`, media: 'image' as const, available: false });
  const shows = (stories: number, posts: number) => {
    const card: Card = { kind: 'ownMedia', stories: Array.from({ length: stories }, (_, i) => item('story', i)), posts: Array.from({ length: posts }, (_, i) => item('post', i)) };
    const { unmount } = render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    const line = document.querySelector('.hero')!.nextElementSibling!.textContent;
    unmount();
    return line;
  };

  it('leaves out a kind you shared none of', () => {
    expect(shows(6, 0)).toBe('6 stories you shared');
    expect(shows(0, 1)).toBe('1 post you shared');
    expect(shows(2, 3)).toBe('2 stories and 3 posts you shared');
  });
});

describe('reel pace card', () => {
  const pace = { kind: 'reelPace' as const, reelsLiked: 3, reelsSaved: 1, reelsSent: 0, perDay: 0, busiestDay: { day: '', count: 0 }, busiestMonth: { month: '', count: 0 } };
  const shown = (card: Card) => {
    const { container, unmount } = render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    const text = { hero: container.querySelector('.hero')!.textContent, note: container.querySelector('.chip')?.textContent ?? '' };
    unmount();
    return text;
  };

  it('shows the reel count, not "0 a day", when there were too few for a daily number', () => {
    reduce(true); // the count shows its final value at once
    expect(shown(pace).hero).toBe('4 reels');
    expect(shown({ ...pace, perDay: 2.5 }).hero).toBe('2.5 a day');
  });

  it('words a one-day, one-reel watch note in the singular', () => {
    expect(shown({ ...pace, perDay: 2.5, watchNote: { days: 1, reels: 1, from: '2026-12-10', to: '2026-12-10' } }).note)
      .toMatch(/^Instagram only kept your last day of watching: 1 reel/);
    expect(shown({ ...pace, perDay: 2.5, watchNote: { days: 10, reels: 3, from: '2026-11-30', to: '2026-12-10' } }).note)
      .toMatch(/^Instagram only kept your last 10 days of watching: 3 reels/);
  });
});

describe('a card that cannot be shown', () => {
  it('says so in place of that card, and the rest of the deck still works', () => {
    const broken = { kind: 'friendship', people: [] } as unknown as Card; // data no builder makes
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Deck cards={[broken, type]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(screen.getByText("This card couldn't be shown.")).toBeInTheDocument();
    key('ArrowRight');
    expect(heading('Your Instagram type')).toBeInTheDocument();
    vi.mocked(console.error).mockRestore();
  });
});

describe('your years card', () => {
  it("shares no class with the year buttons, so their 3-column grid can't squeeze its list", () => {
    const classes = (el: Element) => new Set([el, ...el.querySelectorAll('*')].flatMap(e => [...e.classList]));
    const card: Card = { kind: 'years', years: [{ year: 2021, name: 'هێڤی', sent: 3 }, { year: 2022, name: 'Rêbaz', sent: 2 }] };
    const deck = render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    const list = classes(deck.container.querySelector('ol')!);
    const buttons = render(<YearChoices years={[2021, 2022]} period={{ kind: 'all' }} onPeriod={() => {}} />);
    const group = classes(buttons.container.querySelector('[role=group]')!);
    expect([...list].filter(c => group.has(c))).toEqual([]);
  });
});

describe('moving backgrounds', () => {
  const ambient = (card: Card) => {
    const { container, unmount } = render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    const layer = container.querySelector('.ambient');
    const out = layer && { hidden: layer.getAttribute('aria-hidden'), items: [...layer.children].map(c => c.textContent) };
    unmount();
    return out;
  };

  it('gives each card its own drifting motif, hidden from screen readers', () => {
    const liked = ambient({ kind: 'comments', total: 3, withOwner: 3, topAccounts: [] })!;
    const saved = ambient({ kind: 'saves', total: 3, topAccounts: [] })!;
    expect(liked.hidden).toBe('true');
    expect(liked.items.length).toBeGreaterThanOrEqual(10);
    expect(new Set(liked.items)).not.toEqual(new Set(saved.items));
  });

  it("uses the person's own top emoji on the emoji card", () => {
    const items = ambient({ kind: 'emoji', topEmoji: [{ name: '🌻', count: 9 }], emojiTotal: 9, topReactions: [], reactionTotal: 0 })!.items;
    expect(items).toContain('🌻');
  });

  it('leaves the motif out of saved images', async () => {
    render(<Deck cards={[type]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save as image' }));
    await vi.waitFor(() => expect(saveCardAsPng).toHaveBeenCalledOnce());
    expect(vi.mocked(saveCardAsPng).mock.calls[0][0].querySelector('.ambient')).toBeNull();
  });
});

describe('story player', () => {
  const liked: Card = { kind: 'mostLiked', top: [{ name: 'a', count: 3 }], total: 3 };
  const saves: Card = { kind: 'saves', total: 3, topAccounts: [] };
  const deck = (cards: Card[], extra: Partial<{ onDone(): void; onBack(): void }> = {}) =>
    render(<Deck cards={cards} startIndex={0} onDone={extra.onDone ?? (() => {})} onBack={extra.onBack ?? (() => {})} />);
  const timer = (c: Element) => c.querySelector('.progress .now i')!;

  it('moves on by itself when the current segment fills, and the pause button stops it', () => {
    const { container } = deck([liked, saves, roast]);
    fireEvent.animationEnd(timer(container));
    expect(heading('Saves')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(container.querySelector('.card')).toHaveClass('paused');
    expect(screen.getByRole('button', { name: 'Play' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('waits for the guess before moving on', () => {
    const { container } = deck([topPeople, roast]);
    expect(container.querySelector('.progress .now i')).toBeNull();
  });

  it('never moves by itself under reduced motion', () => {
    reduce(true);
    const { container } = deck([liked, saves]);
    expect(container.querySelector('.progress .now i')).toBeNull();
  });

  it('swipes left for next, right for back, down to close; holding pauses without moving', () => {
    const back = vi.fn();
    const { container } = deck([liked, saves, roast], { onBack: back });
    const card = container.querySelector('.card')!;
    const swipe = (dx: number, dy: number, ms = 100) => {
      vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValueOnce(ms);
      fireEvent.pointerDown(card, { clientX: 200, clientY: 300 });
      fireEvent.pointerUp(card, { clientX: 200 + dx, clientY: 300 + dy });
      fireEvent.click(card, { clientX: 200 + dx, clientY: 300 + dy });
    };
    swipe(-120, 10);
    expect(heading('Saves')).toBeInTheDocument();
    swipe(120, 5);
    expect(heading('Most-liked account')).toBeInTheDocument();
    swipe(0, 0, 600); // a hold
    expect(heading('Most-liked account')).toBeInTheDocument();
    swipe(5, 160);
    expect(back).toHaveBeenCalledOnce();
  });

  it('brings a card in piece by piece, the "Wrapped says" bubble last', () => {
    const { container } = deck([{ ...liked, fact: 'A fact.' }]);
    const parts = [...container.querySelectorAll<HTMLElement>('.screen > :not(.topline)')];
    const delays = parts.map(p => parseInt(p.style.getPropertyValue('--d')));
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
    const note = parts.at(-1)!;
    expect(note).toHaveClass('note');
    expect(note).toHaveTextContent(/^Side noteA fact\.$/);
  });

  it('shows your type as letters, then sliders for where you sit', () => {
    const t: Card = { kind: 'type', name: 'The Chatterbox', line: 'x', code: 'TS', axes: [{ left: 'Double-tapper', right: 'Talker', pct: 30 }, { left: 'Keeper', right: 'Sharer', pct: 40 }] };
    const { container } = deck([t]);
    expect([...container.querySelectorAll('.code-tile')].map(e => e.textContent)).toEqual(['T', 'S']);
    const slider = screen.getAllByRole('meter')[0];
    expect(slider).toHaveAttribute('aria-valuenow', '70');
    expect(slider).toHaveAccessibleName('70% Talker');
  });

  it('tiles your top hashtags behind the topics card', () => {
    const { container } = deck([{ kind: 'topics', top: [{ name: 'food', count: 3 }, { name: 'هونەر', count: 2 }] }]);
    const wall = container.querySelector('.wallpaper')!;
    expect(wall).toHaveAttribute('aria-hidden', 'true');
    expect(wall.textContent).toContain('#food');
    expect(container.querySelector('.ambient')).toBeNull();
  });

  it('grows its bars in order', () => {
    render(<Bars values={[1, 2, 3]} labels={['a', 'b', 'c']} />);
    expect([...document.querySelectorAll<HTMLElement>('.bars span')].map(b => b.style.getPropertyValue('--k'))).toEqual(['0', '1', '2']);
  });
});

describe('premium details', () => {
  it("tints the phone's browser bar with the card's colour", () => {
    render(<Deck cards={[type]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#6D33D6');
  });

  it('pauses when the window loses focus and shows it', () => {
    const { container } = render(<Deck cards={[type, roast]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    act(() => { window.dispatchEvent(new Event('blur')); });
    expect(container.querySelector('.card')).toHaveClass('paused');
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(container.querySelector('.card')).not.toHaveClass('paused');
  });

  it('rolls each digit on its own strip, keeping the real digits as the text', () => {
    reduce(true);
    const { container } = render(<CountUp value={1284} />);
    expect([...container.querySelectorAll('.dg')].map(d => (d as HTMLElement).style.getPropertyValue('--digit'))).toEqual(['1', '2', '8', '4']);
  });
});

describe('review fixes', () => {
  const liked: Card = { kind: 'mostLiked', top: [{ name: 'a', count: 3 }], total: 3 };
  const saves: Card = { kind: 'saves', total: 3, topAccounts: [] };
  it('a tap after a swipe with no click still works', () => {
    const { container } = render(<Deck cards={[liked, saves, roast]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    const card = container.querySelector('.card')!;
    vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValueOnce(100);
    fireEvent.pointerDown(card, { clientX: 200, clientY: 300 });
    fireEvent.pointerUp(card, { clientX: 60, clientY: 300 }); // a touch swipe: browsers send no click after it
    expect(heading('Saves')).toBeInTheDocument();
    fireEvent.pointerDown(card, { clientX: 300, clientY: 300 });
    fireEvent.pointerUp(card, { clientX: 300, clientY: 300 });
    fireEvent.click(card, { clientX: 300, clientY: 300 });
    expect(heading('Roast')).toBeInTheDocument();
  });
  it('pauses while a card is being scrolled', () => {
    const { container } = render(<Deck cards={[liked, saves]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    fireEvent.scroll(container.querySelector('.screen')!);
    expect(container.querySelector('.card')).toHaveClass('paused');
  });
});

describe('roast names and the merged follows card', () => {
  it('puts each name in its own chip so it never runs into the text', () => {
    const { container } = render(<Deck cards={[{ kind: 'roast', lines: ['5,000 messages with ⁨هێڤی⁩. At this point just move in together.'] }]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    const who = container.querySelector('.roast-line .who')!;
    expect(who).toHaveTextContent('هێڤی');
    expect(who).toHaveAttribute('dir', 'auto');
    expect(container.querySelector('.roast-line')).toHaveTextContent('5,000 messages with هێڤی. At this point just move in together.');
  });
  it('shows "show me less" on the follows card', () => {
    render(<Deck cards={[{ kind: 'follows', followed: 14, newFollowers: 3, showLess: 4321 } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(screen.getByText(/"show me less"/)).toHaveTextContent('4,321');
  });
});

describe('opener card', () => {
  it('is pink like likes, shows the big number, a per-day chip and how often that is', () => {
    reduce(true);
    const { container } = render(<Deck cards={[{ kind: 'opener', total: 47882, perDay: 131.2, likes: 30000, messages: 9000, fact: "That's one every 11 minutes, all year." } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(container.querySelector('.card')).toHaveClass('bg-red');
    expect(heading('In your year you…')).toBeInTheDocument();
    expect(screen.getByLabelText('47,882')).toBeInTheDocument();
    expect(screen.getByText(/~131 a day/)).toBeInTheDocument();
    expect(screen.getByText(/30,000 likes/)).toBeInTheDocument();
  });
});

describe('easier on the eyes', () => {
  it('tiles your most-liked names behind that card', () => {
    const { container } = render(<Deck cards={[{ kind: 'mostLiked', top: [{ name: 'acct.one', count: 3 }, { name: 'acct.two', count: 2 }], total: 5 }]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(container.querySelector('.wallpaper')!.textContent).toContain('@acct.one');
  });
});

describe('layout mix and colours', () => {
  const open = (card: Card) => render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />).container.querySelector('.card')!;
  it('keeps detail cards on the classic layout and statement cards centred', () => {
    expect(open({ kind: 'replySpeed', yourMedianSec: 240 })).toHaveClass('classic');
    expect(open({ kind: 'mostLiked', top: [{ name: 'a', count: 3 }], total: 3 })).not.toHaveClass('classic');
  });
  it('gives the opener the pink of likes, and most-liked the violet', () => {
    expect(open({ kind: 'opener', total: 9, perDay: 1, likes: 9, messages: 0 } as Card)).toHaveClass('bg-red');
    expect(open({ kind: 'mostLiked', top: [{ name: 'a', count: 3 }], total: 3 })).toHaveClass('bg-violet');
  });
});

describe('opener wording', () => {
  it('leaves out a part that is zero', () => {
    render(<Deck cards={[{ kind: 'opener', total: 846, perDay: 2, likes: 555, messages: 291 } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(screen.getByText(/^taps:/)).toHaveTextContent('taps: 555 likes and 291 messages sent.');
  });
});

describe('reference-style looks', () => {
  const open = (card: Card) => render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />).container.querySelector('.card')!;
  it('gives four cards the light or night looks', () => {
    expect(open({ kind: 'clock', hours: Array(24).fill(1), peakHour: 20, quietHour: 4 })).toHaveClass('bg-light');
    expect(open({ kind: 'reelBuddies', top: [{ name: 'a', count: 3 }] })).toHaveClass('bg-blush');
    expect(open({ kind: 'stories', totals: { poll: 1, quiz: 0, question: 0, slider: 0, like: 0, sticker: 0 }, total: 1, topAccounts: [] })).toHaveClass('bg-air');
    expect(open({ kind: 'reelPace', reelsLiked: 3, reelsSaved: 0, reelsSent: 0, perDay: 1, busiestDay: { day: '', count: 0 }, busiestMonth: { month: '', count: 0 } })).toHaveClass('bg-night');
  });
});

describe('odds and ends', () => {
  it('shows a cream card with dark tiles: icon, number, label', () => {
    reduce(true);
    const { container } = render(<Deck cards={[{ kind: 'odds', tiles: [{ icon: '💬', value: 45, label: 'comments written' }, { icon: '➕', value: 16, label: 'accounts you followed' }] } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(container.querySelector('.card')).toHaveClass('bg-light');
    expect(screen.getByText('The receipts you forgot about')).toBeInTheDocument();
    expect([...container.querySelectorAll('.odd')].map(t => t.textContent)).toEqual(['💬45comments written', '➕16accounts you followed']);
  });
});

describe('how you talk and time together', () => {
  it('shows reply speed big, words on a dark tile, and who replies fastest', () => {
    reduce(true);
    const { container } = render(<Deck cards={[{ kind: 'talk', reply: { kind: 'replySpeed', yourMedianSec: 240, fastest: { name: 'Rêbaz', medianSec: 30 } }, words: { kind: 'words', total: 48210, perMessage: 4, compare: 'a short novel' } } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(container.querySelector('.card')).toHaveClass('bg-light');
    expect(heading('How you talk')).toBeInTheDocument();
    expect(screen.getByText('4 min')).toBeInTheDocument();
    expect(container.querySelector('.odd')).toHaveTextContent('48,210');
    expect(screen.getByText(/Rêbaz/)).toBeInTheDocument();
  });
  it('shows the longest streak big, calls on a tile, and the first message', () => {
    reduce(true);
    const { container } = render(<Deck cards={[{ kind: 'together',
      friendship: { kind: 'friendship', people: [{ name: 'Dana', firstMessage: '2021-03-02', longestStreak: 12 }, { name: 'هێڤی', firstMessage: '2022-01-01', longestStreak: 54 }], firstSent: { day: '2021-03-02', name: 'Dana' } },
      calls: { kind: 'calls', count: 23, missed: 1, totalSec: 18720, longest: { name: 'Dana', sec: 6000 } } } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(container.querySelector('.card')).toHaveClass('bg-peach');
    expect(heading('Your longest streak')).toBeInTheDocument();
    expect(screen.getByLabelText('54')).toBeInTheDocument();
    expect(container.querySelectorAll('.chain i')).toHaveLength(54); // one cell a day
    expect(screen.getByText(/days in a row with/)).toHaveTextContent('هێڤی');
    expect(container.querySelector('.odd')).toHaveTextContent('23 calls');
    expect(screen.getByText(/First message you sent/)).toBeInTheDocument();
  });
});

describe('roast on the cards', () => {
  it('labels a roast line as a roast, in place of the side note', () => {
    const { container } = render(<Deck cards={[{ kind: 'saves', total: 200, topAccounts: [], fact: 'a fact', roast: '200 saves. An archive.' } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(container.querySelector('.note')).toHaveTextContent(/^Roast 🔥200 saves\. An archive\.$/);
    expect(container.querySelector('.note')).toHaveClass('roasted');
  });
  it('shows a long streak as its first 60 days and how many more', () => {
    const f = { kind: 'friendship', people: [{ name: 'a', firstMessage: '2021-01-01', longestStreak: 85 }] };
    const { container } = render(<Deck cards={[{ kind: 'together', friendship: f, calls: { kind: 'calls', count: 1, missed: 0, totalSec: 60, longest: { name: 'a', sec: 60 } } } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(container.querySelectorAll('.chain i')).toHaveLength(60);
    expect(container.querySelector('.chain')).toHaveTextContent('+25');
  });
});

describe('hearts on the first card', () => {
  it('fills the likes opener with hearts', () => {
    const { container } = render(<Deck cards={[{ kind: 'opener', total: 9, perDay: 1, likes: 9, messages: 0 } as Card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    const items = [...container.querySelectorAll('.ambient span')].map(s => s.textContent!);
    expect(items).toHaveLength(24);
    expect(items.every(x => /[♥❤💗💖💕💘]/u.test(x))).toBe(true);
  });
});
