// No network request: exercise the deployed Pages middleware with Request/Response.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '.');
const source = await readFile(path.join(root, 'functions/_middleware.js'), 'utf8');
const { onRequest } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
let passed = 0;

async function redirected(from, to) {
  let nextCalled = false;
  const response = await onRequest({
    request: new Request(from),
    next() { nextCalled = true; return new Response('asset'); }
  });
  assert.equal(response.status, 301, from);
  assert.equal(response.headers.get('Location'), to, from);
  assert.equal(nextCalled, false, 'redirect must run before serving the obsolete file');
  passed++;
}

const canonical = 'https://jeff-couverture.fr';
const oldPage = '/inspection-drone-toiture-montauban';
for (const suffix of ['', '/', '.html', '.html/']) {
  await redirected(canonical + oldPage + suffix, canonical + '/couverture');
}
const query = '?utm_source=google&utm_campaign=toiture&message=devis%20toiture';
await redirected(canonical + oldPage + '.html' + query, canonical + '/couverture' + query);
await redirected('https://www.jeff-couverture.fr' + oldPage + '/' + query, canonical + '/couverture' + query);
await redirected('https://www.jeff-couverture.fr/contact?utm_source=gbp', canonical + '/contact?utm_source=gbp');
await redirected('https://preview.jeff-couverture.pages.dev' + oldPage, 'https://preview.jeff-couverture.pages.dev/couverture');

// Previously supported routes retain the same destination and trailing-slash handling.
for (const [from, to] of [
  ['/blog-entretien-toiture', '/nettoyage'],
  ['/entretien-toiture-montauban', '/nettoyage'],
  ['/blog-zinguerie', '/zinguerie'],
  ['/zinguerie-un-element-cle-pour-une-toiture-etanche-a-montauban', '/zinguerie']
]) {
  await redirected(canonical + from, canonical + to);
  await redirected(canonical + from + '/?utm_medium=organic', canonical + to + '?utm_medium=organic');
}

// Destination, standard pages and images must still reach Cloudflare's static asset handler.
for (const pathname of ['/', '/couverture', '/contact', '/images/logo-jeff-couverture.webp']) {
  const expected = new Response('existing page', { status: 200 });
  let nextCalls = 0;
  const response = await onRequest({
    request: new Request(canonical + pathname),
    next() { nextCalls++; return expected; }
  });
  assert.equal(response, expected, pathname);
  assert.equal(nextCalls, 1, pathname);
  passed++;
}

const sitemap = await readFile(path.join(root, 'sitemap.xml'), 'utf8');
const llms = await readFile(path.join(root, 'llms.txt'), 'utf8');
assert.ok(!sitemap.includes(oldPage), 'obsolete drone offer must not remain in sitemap');
assert.ok(!llms.includes(oldPage) && !/\bdrone\b/i.test(llms), 'obsolete drone offer must not remain in llms.txt');
assert.ok(!/\b\d+\s+avis\b/i.test(llms), 'llms.txt must not publish a stale review count');
passed++;
console.log(`PASS: ${passed} checks — retired drone URLs, query strings, www, preview host, existing routes, normal assets and discovery files. No live request.`);
