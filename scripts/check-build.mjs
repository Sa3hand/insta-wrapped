// Fails the build unless dist/ is one self-contained page that is blocked from the network.
import { readdirSync, readFileSync } from 'node:fs';

const fail = msg => { console.error(`check-build: ${msg}`); process.exit(1); };

const files = readdirSync('dist', { recursive: true });
if (files.length !== 1 || files[0] !== 'index.html') fail(`dist/ must hold only index.html, found: ${files.join(', ')}`);

const html = readFileSync('dist/index.html', 'utf8');
if (!html.includes('http-equiv="Content-Security-Policy"')) fail('there is no Content-Security-Policy meta tag');
if (!html.includes("connect-src 'none'")) fail("the Content-Security-Policy doesn't say connect-src 'none'");

// the policy must be in force before any script runs
const csp = html.indexOf('http-equiv="Content-Security-Policy"'), firstScript = html.search(/<script/i);
if (firstScript !== -1 && csp > firstScript) fail('the Content-Security-Policy comes after a script');

const banned = [
  [/<(?:img|source|iframe|video|audio)[^>]+\b(?:src|srcset|poster)=["']?https?:/i, 'media loaded from a site'],
  [/<script[^>]+\bsrc=/i, 'a script loaded from a file'],
  [/<link[^>]+\bhref=(?!["']?data:)/i, 'a link to a file or site'],
  [/url\(\s*['"]?https?:/i, 'a CSS url() pointing at a site'],
];
for (const [re, what] of banned) {
  const m = re.exec(html);
  if (m) fail(`found ${what}: ${JSON.stringify(html.slice(m.index, m.index + 100))}`);
}
// Only in the page's CSS: the bundled image library carries a CSS parser whose regexes mention @import.
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
if (!css) fail('there is no inline <style> block');
if (/@import/i.test(css)) fail('found a CSS @import');
console.log("check-build: dist/index.html is one self-contained page with connect-src 'none'");
