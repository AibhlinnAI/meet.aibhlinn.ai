// Builds meet.aibhlinn.ai from a checkout of AibhlinnAI/aibhlinn.ai.
//   node build.mjs <source-dir> <out-dir>
// The copy carries no price, no offer and no link to a place of sale or to
// premium.aibhlinn.ai. Nothing is edited by hand: change the rules below,
// never the output. The build fails if anything forbidden survives.
import fs from 'node:fs';
import path from 'node:path';

const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('usage: node build.mjs <source> <out>'); process.exit(2); }

// Plumbing and files that make no sense on a copy.
const SKIP = new Set(['.git', '.github', 'README.md', 'ask-worker', 'CNAME', 'sitemap.xml', 'node_modules']);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const PREMIUM_WORD = /premium|paddle|foundation|black friday|pricing|subscri|A\$|per month|a&nbsp;month|refund/i;

function sanitiseHtml(h) {
  const before = h;
  // The offer blocks (hero line, section, card), and the Foundation block,
  // which sits outside them and stays up after the offer ends.
  h = h.replace(/<!-- OFFER:START -->[\s\S]*?<!-- OFFER:END -->\s*/g, '');
  h = h.replace(/<!-- FOUNDATION:START -->[\s\S]*?<!-- FOUNDATION:END -->\s*/g, '');
  // Every comment: they hold internal notes that name the price and Premium.
  h = h.replace(/<!--[\s\S]*?-->\s*/g, '');
  // The Premium advert and the buttons that lead to it.
  h = h.replace(/<aside class="premium-ad"[\s\S]*?<\/aside>\s*/g, '');
  h = h.replace(/<a class="btn[^"]*" href="https:\/\/premium\.aibhlinn\.ai\/?">[^<]*<\/a>\s*/g, '');
  // Footer list items about Premium.
  h = h.replace(/[ \t]*<li><a href="[^"]*">[^<]*Premium[^<]*<\/a><\/li>\s*?\n/g, '');
  // Whole FAQ items about a Premium subscription.
  h = h.replace(/<div class="faq-item">\s*<h4>[^<]*Premium subscription[^<]*<\/h4>[\s\S]*?<\/div>\s*/g, '');
  // Sentences inside paragraphs.
  h = h.replace(/\s*AibhlínnAI Premium is a paid subscription\.\s*<a href="https:\/\/premium\.aibhlinn\.ai\/?">[^<]*<\/a>\./g, '');
  h = h.replace(/\s*An AibhlínnAI Premium subscription unlocks[^.]*\./g, '');
  h = h.replace(/\s*AibhlínnAI Premium adds[^.]*\./g, '');
  // List item in the Pie Timers card.
  h = h.replace(/[ \t]*<li><strong>AibhlínnAI Premium adds the extras\.<\/strong>[\s\S]*?<\/li>\s*?\n/g, '');
  // Legal pages: the refund pointers and the Premium name in a list of links.
  h = h.replace(/,\s*AibhlínnAI Premium,/g, ',');
  h = h.replace(/<li>Payments and refunds: see the\s*<a href="[^"]*">[^<]*<\/a>\.<\/li>\s*/g, '');
  h = h.replace(/,\s*and include the AibhlínnAI Premium Refund Policy\./g, '.');
  // JSON-LD.
  h = h.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (_, a, json, c) => {
    const data = JSON.parse(json);
    return a + '\n' + JSON.stringify(cleanJson(data), null, 2) + '\n' + c;
  });
  return h;
}

function cleanText(s) {
  // Drop whole sentences that mention Premium, payment or pricing.
  const parts = s.split(/(?<=[.!?])\s+/);
  return parts.filter(p => !PREMIUM_WORD.test(p)).join(' ');
}
function cleanJson(v) {
  if (Array.isArray(v)) {
    return v.filter(x => !(typeof x === 'string' && PREMIUM_WORD.test(x)) &&
                         !(x && x.name && PREMIUM_WORD.test(String(x.name)) && x['@type'] === 'Question'))
            .map(cleanJson);
  }
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) {
      if (k === 'offers' || k === 'price' || k === 'priceCurrency') continue;
      o[k] = (typeof x === 'string' && (k === 'text' || k === 'description')) ? cleanText(x) : cleanJson(x);
    }
    return o;
  }
  return v;
}

function sanitiseTxt(t) {
  return t.split('\n').filter(l => !PREMIUM_WORD.test(l) || /Pricing for services/.test(l)).join('\n');
}

function walk(dir, rel = '') {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!rel && SKIP.has(e.name)) continue;
    const from = path.join(dir, e.name), r = path.join(rel, e.name), to = path.join(out, r);
    if (e.isDirectory()) { fs.mkdirSync(to, { recursive: true }); walk(from, r); continue; }
    if (/\.html$/.test(e.name)) fs.writeFileSync(to, sanitiseHtml(fs.readFileSync(from, 'utf8')));
    else if (/\.txt$/.test(e.name) && e.name !== 'OFL.txt') fs.writeFileSync(to, sanitiseTxt(fs.readFileSync(from, 'utf8')));
    else fs.copyFileSync(from, to);
  }
}
walk(src);

// robots.txt names the sitemap, which is not published here.
const rb = path.join(out, 'robots.txt');
if (fs.existsSync(rb)) fs.writeFileSync(rb, fs.readFileSync(rb, 'utf8').split('\n').filter(l => !/^sitemap:/i.test(l)).join('\n'));

fs.writeFileSync(path.join(out, 'CNAME'), 'meet.aibhlinn.ai\n');

// The guard: nothing about a sale may survive.
const FORBIDDEN = /premium\.aibhlinn\.ai|\bPremium\b|paddle|foundation|black friday|A\$|\$\s?\d|per month|a&nbsp;month|a&nbsp;year|refund|subscri|\/foundation\.html|#refunds/i;
let bad = 0;
(function scan(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { scan(p); continue; }
    if (!/\.(html|txt|xml|json|js)$/.test(e.name) || e.name === 'OFL.txt') continue;
    fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
      if (FORBIDDEN.test(l)) { console.error(`FORBIDDEN ${path.relative(out, p)}:${i + 1}: ${l.trim().slice(0, 160)}`); bad++; }
    });
  }
})(out);
if (bad) { console.error(`${bad} line(s) mention a sale or Premium. Fix the rules in build.mjs.`); process.exit(1); }
console.log('Built', out, 'with no price, offer or Premium link.');
