// Found by driving the playground in a browser: each test pins one thing an owner hit.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { tempSite, offline, locate, HERE } from './helpers.mjs';
import * as engine from '../lib/engine.mjs';
import { extractUnits, parameterize, bind, requiredProps, contentCount } from '../lib/transplant.mjs';

const { parse, walk, jsxName } = createRequire(import.meta.url)('../lib/ast.cjs');
offline();

const root = (code) => { let el; walk(parse('x.tsx', code), (n) => { if (!el && n.type === 'JSXElement') el = n; return !el; }); return el; };
const units = (code) => extractUnits(code, root(code), parse('x.tsx', code));

test('a section header beside one card is not a list: the headline stays a headline', () => {
  const u = units(`export default () => <div><div><h2>Our prices</h2><p>Pick one</p></div><div><h3>Bread</h3><p>Daily loaf</p></div></div>;`);
  assert.equal(u.lists.length, 0);
});

test('the list compose and Keep write inline is still the owner\'s list, and a swap carries it', () => {
  const orig = units(`export default () => <div><h2>Plan</h2><ul>{((['Warm', 'Daily']) as string[]).map((i) => <li key={i}>{i}</li>)}</ul></div>;`);
  assert.deepEqual(orig.bullets, [['Warm', 'Daily']]);
  assert.equal(contentCount(orig), 3);
  const design = `export default function P() { return (<div><h2>Demo</h2><ul>{['a', 'b'].map((i) => <li key={i}>{i}</li>)}</ul></div>) }`;
  const b = bind(orig, parameterize('p.tsx', design, { kind: 'default' }), {});
  assert.equal(b.carried.length, 3);
  assert.ok(b.props.some(([, v]) => v === '["Warm","Daily"]'), JSON.stringify(b.props));
});

test('a design that cannot render without props is known', () => {
  const need = (code) => requiredProps('c.tsx', code, { kind: 'default' });
  assert.deepEqual(need(`interface P extends Other { videoSrc: string; className?: string } export default function V({ videoSrc }: P) { return <video src={videoSrc} /> }`), ['videoSrc']);
  assert.deepEqual(need(`type P = { children: React.ReactNode }; export default function G({ children }: Readonly<P>) { return <div>{children}</div> }`), ['children']);
  assert.deepEqual(need(`export default function H({ title = 'x' }: { title?: string }) { return <h1>{title}</h1> }`), []);
});

test('a pinned <header> inside a hero goes, the hero stays', () => {
  const p = parameterize('h.tsx', `export default function H() { return (<div><header className="fixed top-0"><a href="/">Acme</a></header><h1>Hi</h1></div>) }`, { kind: 'default' }, { stripChrome: true });
  assert.doesNotMatch(p.code, /<header/);
  assert.match(p.code, /<h1>/);
});

// the two picker functions, run as they are in the overlay
const SRC = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'overlay.js'), 'utf8');
const picker = vm.runInNewContext(`(function () {
  var BLOCKS = ['navbar','hero','features','pricing','faq','cta','footer'];
  function guessSlot(e) { return e.dom || null; }
  ${SRC.slice(SRC.indexOf('  var BY_NAME ='), SRC.indexOf('  function defaultCrumb('))}
  return { slotFor: slotFor, nameOf: nameOf };
})()`);
const el = (tagName, innerText = '', dom) => ({ tagName, innerText, dom, getAttribute: () => null });

test('the picker names a section by its file when the DOM does not say, and never says "div"', () => {
  const cr = [
    { stamp: 'components/sections/x-mist-pricing-1/x-mist-pricing-1.tsx:10:21', el: el('H2', 'Our prices') },
    { stamp: 'components/sections/x-mist-pricing-1/x-mist-pricing-1.tsx:7:9', el: el('DIV', 'Our prices and more') },
    { stamp: 'app/page.tsx:11:5', el: el('MAIN') },
  ];
  assert.equal(picker.slotFor(cr, 0), null, 'a heading inside is not the section');
  assert.equal(picker.slotFor(cr, 1), 'pricing');
  assert.equal(picker.nameOf(cr[1], 'pricing'), 'Pricing section');
  assert.equal(picker.nameOf(cr[0], null), 'Heading “Our prices”');
  assert.equal(picker.nameOf(cr[2], null), 'The whole page');
  assert.equal(picker.slotFor([{ stamp: 'components/faqs.tsx:1:1', el: el('SECTION') }], 0), 'faq');
  assert.equal(picker.slotFor([{ stamp: 'components/hero-section-header.tsx:1:1', el: el('HEADER', '', 'navbar') }], 0), 'navbar');
});

test('Keep never writes over a folder that exists, and the section it came from survives', async () => {
  const dir = tempSite();
  const at = locate(fs.readFileSync(path.join(dir, 'components/hero.tsx'), 'utf8'), '<section');
  const s = await engine.open(dir, { file: 'components/hero.tsx', ...at, slot: 'hero', count: 1, registry: 'tailark-oss', install: false });
  const [slug] = fs.readdirSync(path.join(dir, 'components/dh-tryon'));
  const taken = path.join(dir, 'components/sections', slug);
  fs.mkdirSync(taken, { recursive: true });
  fs.writeFileSync(path.join(taken, 'mine.tsx'), 'export const mine = 1;\n');
  const k = engine.keep(dir, s.id, 1);
  assert.ok(fs.existsSync(path.join(taken, 'mine.tsx')), 'the existing folder is untouched');
  assert.match(k.component, /-2\//);
});
