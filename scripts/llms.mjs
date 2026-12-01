// Appends every sitemap page (title and description) to dist/llms.txt, so the file lists the whole site after each build.
// The hand-written introduction stays in public/llms.txt.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const read = (f) => fs.readFileSync(path.join(dist, f), 'utf8');
const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => decode(m[1]));
const groups = { en: [], ar: [] };
for (const url of urls) {
  const p = decodeURIComponent(new URL(url).pathname).replace(/^\/|\/$/g, '');
  const file = (p ? [`${p}.html`, `${p}/index.html`] : ['index.html']).find((f) => fs.existsSync(path.join(dist, f)));
  if (!file) throw new Error(`llms.txt: no built file for ${url}`);
  const html = read(file);
  const title = decode(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '').replace(/[[\]]/g, '');
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  if (!title) throw new Error(`llms.txt: no title for ${url}`);
  groups[/<html[^>]*\blang="ar/.test(html) ? 'ar' : 'en'].push(`- [${title}](${url})${description ? `: ${description}` : ''}`);
}

const intro = read('llms.txt').split('\n## All pages')[0].trimEnd();
const all = [['## All pages (English)', groups.en], ['## All pages (Arabic)', groups.ar]]
  .filter(([, list]) => list.length)
  .map(([heading, list]) => `${heading}\n${list.join('\n')}`);
fs.writeFileSync(path.join(dist, 'llms.txt'), `${intro}\n\n${all.join('\n\n')}\n`);
console.log(`llms.txt: ${groups.en.length + groups.ar.length} pages`);
