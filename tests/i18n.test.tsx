import { fireEvent, render, screen } from '@testing-library/preact';
import { StartScreen } from '../src/ui/StartScreen';
import { afterEach, describe, expect, it } from 'vitest';
import { ckb } from '../src/i18n/ckb';
import { en, type Id } from '../src/i18n/en';
import { bare, lang, rich, t } from '../src/i18n';
import { CountUp } from '../src/ui/motion';
import { formatDay, formatDuration, formatMonth } from '../src/format';
import { hourLabel } from '../src/stats/facts';
import { periodLabel } from '../src/time';

afterEach(() => { lang.value = 'en'; });

const forms = (id: Id): string[] => { const v = en[id]; return typeof v === 'string' ? [v] : [...v]; };
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
const marks = (s: string) => s.replace(/[^[\]*]/g, '').replace(/\[\[/g, '(').replace(/\]\]/g, ')');

describe('text', () => {
  it('fills placeholders and picks one or many by count', () => {
    expect(t('deck.count', { i: 3, n: 16 })).toBe('3 of 16');
    expect(t('opener.likes', { n: '1' }, 1)).toBe('1 like');
    expect(t('opener.likes', { n: '2,400' }, 2400)).toBe('2,400 likes');
  });
  it('drops highlight marks in plain text, keeping names as they are', () => {
    expect(t('mostLiked.lead', { n: 5, total: 9 }, 5)).toBe('5 likes out of 9 you gave');
    expect(t('together.lead', { name: '**x** [[y]]' }, 2)).toBe('days in a row with **x** [[y]]');
  });
  it('switches the whole site to Kurdish', () => {
    lang.value = 'ckb';
    expect(bare(t('deck.count', { i: 3, n: 16 }))).toBe('3 لە 16');
    expect(bare(t('opener.likes', { n: '2' }, 2))).toBe('2 لایک');
  });
  it('turns marks into highlight and bold, with parts dropped in where the placeholders are', () => {
    const { container } = render(<p>{rich('follows.showLess', { n: <i>7</i> }, 7)}</p>);
    expect(container.innerHTML).toBe('<p>You also told Instagram "show me less" <b><i>7</i></b> times.</p>');
    const { container: c2 } = render(<p>{rich('mostLiked.lead', { n: '5', total: '9' }, 5)}</p>);
    expect(c2.querySelector('mark')).toHaveTextContent('5 likes');
  });
});

describe('the Kurdish table', () => {
  it('has every line, with the same placeholders and marks as the English', () => {
    for (const id of Object.keys(en) as Id[]) {
      expect(ckb[id], id).toBeTruthy();
      const want = [...new Set(forms(id).flatMap(vars))].sort();
      expect([id, vars(ckb[id])], id).toEqual([id, want]);
      expect([id, marks(ckb[id])]).toEqual([id, marks(forms(id)[forms(id).length - 1])]);
    }
  });
  it('keeps the three type scales apart by their first letter', () => {
    for (const a of ['likesTalk', 'keepShare', 'quietLoud']) {
      expect([...ckb[`axis.${a}.left` as Id]][0]).not.toBe([...ckb[`axis.${a}.right` as Id]][0]);
    }
  });
  it('never mentions prayer, sleep, religion, night or early hours', () => {
    for (const s of Object.values(en).flat()) expect(s).not.toMatch(/prayer|fajr|sleep|relig|night|morning|3\s?am/i);
    for (const s of Object.values(ckb)) expect(s).not.toMatch(/نوێژ|خەو|شەو|بەیانی|ئایین|بانگ/);
  });
});

describe('Kurdish numbers and dates', () => {
  it('writes dates as numbers only, with Western digits', () => {
    lang.value = 'ckb';
    expect(formatDay('2026-05-08')).toBe('8.5.2026');
    expect(formatMonth('2021-05')).toBe('5.2021');
    expect(bare(periodLabel({ kind: 'all' }))).toBe('هەموو کاتەکان');
    expect(periodLabel({ kind: 'year', year: 2024 })).toBe('2024');
  });
  it('writes hours and durations in Kurdish', () => {
    lang.value = 'ckb';
    expect([0, 18].map(hourLabel).map(bare)).toEqual(['12 پێش نیوەڕۆ', '6 دوای نیوەڕۆ']);
    expect([25, 240, 7200, 11520].map(formatDuration).map(bare)).toEqual(['25 چرکە', '4 خولەک', '2 کاتژمێر', '3 کاتژمێر و 12 خولەک']);
  });
});

describe('language switch', () => {
  const start = () => render(<StartScreen mouse={false} onZip={() => {}} onFolder={() => {}} onNotZip={() => {}} />);

  it('starts in English, left to right', () => {
    start();
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });

  it('turns the words Kurdish but keeps the English layout', () => {
    start();
    fireEvent.click(screen.getByRole('button', { name: 'کوردی' }));
    expect(lang.value).toBe('ckb');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('ckb');
    expect(screen.getByRole('button', { name: t('start.choose') })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'کوردی' })).toHaveAttribute('aria-pressed', 'true');
    // the name stays in English
    expect(screen.getByText('Insta Wrapped')).toBeInTheDocument();
  });

  it('goes back to English', () => {
    start();
    fireEvent.click(screen.getByRole('button', { name: 'کوردی' }));
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(document.documentElement.dir).toBe('ltr');
    expect(screen.getByRole('button', { name: 'Choose your export ZIP' })).toBeInTheDocument();
  });
});

// Kurdish keeps the English layout, so direction is carried by the text itself:
// each Kurdish line is a right-to-left run, and names inside it keep their own direction.
describe('Kurdish reading order', () => {
  const RLI = '\u2067', FSI = '\u2068', PDI = '\u2069';

  it('marks each Kurdish line as right to left, and leaves English alone', () => {
    expect(t('deck.next')).toBe('Next');
    lang.value = 'ckb';
    expect(t('deck.next')).toBe(RLI + ckb['deck.next'] + PDI);
  });

  it('keeps a handle or a Latin name in its own direction inside Kurdish', () => {
    lang.value = 'ckb';
    expect(t('together.lead', { name: '@dana.k' }, 2)).toContain(FSI + '@dana.k' + PDI);
    expect(t('deck.count', { i: 3, n: 16 })).not.toContain(FSI); // plain numbers need no marker
    const { container } = render(<p>{rich('together.lead', { name: 'Dana' }, 2)}</p>);
    expect(container.textContent).toContain(FSI + 'Dana' + PDI);
  });

  it('does not mark a name twice', () => {
    lang.value = 'ckb';
    expect(t('together.lead', { name: FSI + 'Dana' + PDI }, 2)).not.toContain(FSI + FSI);
  });

  it('keeps the digits of a rolling number in order', () => {
    const { container } = render(<CountUp value={1284} />);
    expect(container.querySelector('.roll')).toHaveAttribute('dir', 'ltr');
  });

  it('bare() takes the markers off again', () => {
    expect(bare(RLI + 'x ' + FSI + 'y' + PDI + PDI)).toBe('x y');
  });
});

describe('icons', () => {
  it('keeps emoji out of the words, so they stay on the left in Kurdish too', () => {
    const icon = /^\p{Extended_Pictographic}/u;
    for (const id of Object.keys(en) as Id[]) {
      for (const s of [...forms(id), ckb[id]]) expect([id, icon.test(s)]).toEqual([id, false]);
    }
  });
});
