import { Fragment, h, type ComponentChildren } from 'preact';
import { effect, signal } from '@preact/signals';
import { ckb } from './ckb';
import { en, type Id } from './en';

export type { Id };
export type Lang = 'en' | 'ckb';

/** The site's language. Chosen on the first screen, before an export is read; English until then. */
export const lang = signal<Lang>('en');

export const isRtl = (): boolean => lang.value === 'ckb';

// The layout stays the English one in both languages; only the words change.
// Kurdish lines still read right to left inside their boxes (see theme.css).
effect(() => {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang.value;
  document.documentElement.dir = 'ltr';
});

/** A line as written, marks and all. English pairs are [one, many]; Kurdish keeps one form after a number. */
export function template(id: Id, count?: number): string {
  if (lang.value === 'ckb') return ckb[id];
  const v = en[id] as string | readonly [string, string];
  return typeof v === 'string' ? v : v[count === 1 ? 0 : 1];
}

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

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
  for (const part of template(id, count).split(/(\[\[|\]\]|\*\*|\{\w+\})/)) {
    if (!part) continue;
    if (part === '[[') open('mark');
    else if (part === ']]') { if (stack.length) close(); }
    else if (part === '**') { if (stack[stack.length - 1]?.tag === 'b') close(); else open('b'); }
    else if (/^\{\w+\}$/.test(part) && part.slice(1, -1) in vars) cur.push(h(Fragment, { key: key++ }, vars[part.slice(1, -1)]));
    else cur.push(part);
  }
  while (stack.length) close();
  return root;
}
