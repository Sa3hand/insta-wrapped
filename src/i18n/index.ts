import { Fragment, h, type ComponentChildren } from 'preact';
import { effect, signal } from '@preact/signals';
import { ckb } from './ckb';
import { en, type Id } from './en';

export type { Id };
export type Lang = 'en' | 'ckb';

/** The site's language. Chosen on the first screen, before an export is read; English until then. */
export const lang = signal<Lang>('en');

// The layout stays the English one in both languages; only the words change.
// Direction travels with the text instead: each Kurdish line is a right-to-left run
// (RLI…PDI), and a name or handle inside it keeps its own direction (FSI…PDI).
// So every box keeps its English place and alignment, and each line still reads right.
const RLI = '\u2067', FSI = '\u2068', PDI = '\u2069';

/** Text with the invisible direction marks taken off. */
export const bare = (s: string): string => s.replace(/[\u2066-\u2069]/g, '');

effect(() => {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang.value;
  document.documentElement.dir = 'ltr';
});

/** A line as written, marks and all. English pairs are [one, many]; Kurdish keeps one form after a number. */
export function template(id: Id, count?: number): string {
  if (lang.value === 'ckb') return RLI + ckb[id] + PDI;
  const v = en[id] as string | readonly [string, string];
  return typeof v === 'string' ? v : v[count === 1 ? 0 : 1];
}

/** In Kurdish, a value with Latin letters (a name, a handle, an address) keeps its own direction. */
const keep = (v: string): string =>
  lang.value === 'ckb' && /[A-Za-z@]/.test(v) && !v.startsWith(FSI) ? FSI + v + PDI : v;

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? keep(String(vars[k])) : m));

/** A part given for a placeholder; in Kurdish, anything other than plain text is set apart in its own direction. */
const part = (v: ComponentChildren): ComponentChildren =>
  typeof v === 'string' ? keep(v) : lang.value === 'ckb' && v !== null && typeof v === 'object' ? h('bdi', null, v) : v;

/** A line as plain text: placeholders filled, highlight and bold marks left out. */
export function t(id: Id, vars: Record<string, string | number> = {}, count?: number): string {
  return fill(template(id, count).replace(/\[\[|\]\]|\*\*/g, ''), vars);
}

/** A line for the page: [[…]] becomes a highlight, **…** bold, and each {placeholder} the part given for it. */
export function rich(id: Id, vars: Record<string, ComponentChildren> = {}, count?: number): ComponentChildren[] {
  type Frame = { tag: 'mark' | 'b'; kids: ComponentChildren[]; parent: ComponentChildren[] };
  const root: ComponentChildren[] = [];
  const stack: Frame[] = [];
  let cur = root, key = 0;
  const open = (tag: Frame['tag']) => { const kids: ComponentChildren[] = []; stack.push({ tag, kids, parent: cur }); cur = kids; };
  const close = () => { const f = stack.pop()!; cur = f.parent; cur.push(h(f.tag, { key: key++ }, ...f.kids)); };
  for (const bit of template(id, count).split(/(\[\[|\]\]|\*\*|\{\w+\})/)) {
    if (!bit) continue;
    if (bit === '[[') open('mark');
    else if (bit === ']]') { if (stack.length) close(); }
    else if (bit === '**') { if (stack[stack.length - 1]?.tag === 'b') close(); else open('b'); }
    else if (/^\{\w+\}$/.test(bit) && bit.slice(1, -1) in vars) cur.push(h(Fragment, { key: key++ }, part(vars[bit.slice(1, -1)])));
    else cur.push(bit);
  }
  while (stack.length) close();
  return root;
}
