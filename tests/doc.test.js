// Release check for skills/interactive-html-doc: loads template.html with doc.css and doc.js served from this repo
// (the jsDelivr addresses are routed to the local files), in light, dark and 390px phone width.
// Checks: no page errors, bar links generated, section and bulk toggles work and flip their labels,
// fold state survives a reload, and no horizontal scroll on the phone.
// Diagram panel: content-column width, height cap, always-visible Expand; the overlay (24px gutters, or full screen with
// sideways scroll on the phone), scroll lock, scale to fit, hover card, trace, drawer and notes inside it, Tab loop,
// Collapse, Esc and focus return; a glide normally and no animation under reduced motion.
// Loading modes: the template is in sync with doc.css, doc.js and the version (built-in copy, SRI hashes); pinned loads the
// exact release with integrity checks; living loads @1 without; with the CDN blocked, or a file that fails its integrity
// check, the built-in copy takes over and the page still works; the footer badge names version, mode and source.
// Decision dashboard: KPI strip, one primary chart (the largest), at most two supporting charts, a capped table with View all,
// takeaway + Real/Sample badge + hidden data table on every chart, marks placed on their axes, hover values,
// status never colour alone, no glow or gradients, contrast, and the decision on one 1440px screen.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'skills', 'interactive-html-doc');
const out = process.argv[2] || path.join(__dirname, 'shots');
fs.mkdirSync(out, { recursive: true });
const V = require('../package.json').version;
const wrap = body => '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>' + body + '</body></html>';
const tpl = fs.readFileSync(path.join(dir, 'template.html'), 'utf8');
const livingTpl = tpl.replace("var DOC_MODE = 'pinned';", "var DOC_MODE = 'living';");
const CDN = /cdn\.jsdelivr\.net\/npm\/mojo-skills@([^/]+)\/skills\/interactive-html-doc\/(doc\.(css|js))$/;
// cdn: 'ok' serves the repo files (with CORS, as jsDelivr does), 'block' aborts, 'tamper' serves altered files.
async function route(page, body, cdn = 'ok', seen = []) {
  await page.route('https://doc.test/', r => r.fulfill({ contentType: 'text/html', body: wrap(body) }));
  await page.route(CDN, r => {
    const [, ver, f] = r.request().url().match(CDN); seen.push(ver + '/' + f);
    if (cdn === 'block') return r.abort('internetdisconnected');
    let b = fs.readFileSync(path.join(dir, f), 'utf8');
    if (cdn === 'tamper') b = f.endsWith('.js') ? 'window.__tampered=1;' + b : b + '\n.card{border-radius:0!important}';
    r.fulfill({ contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: b });
  });
}

(async () => {
  const browser = await chromium.launch();
  const runs = [
    { name: 'light', scheme: 'light', viewport: { width: 1440, height: 900 } },
    { name: 'dark', scheme: 'dark', viewport: { width: 1440, height: 900 } },
    { name: 'phone', scheme: 'light', viewport: { width: 390, height: 844 } },
    { name: 'reduced', scheme: 'light', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
  ];
  let fails = 0;
  const check = (run, ok, what) => { if (!ok) { fails++; console.log(`FAIL ${run}: ${what}`); } else console.log(`ok   ${run}: ${what}`); };
  for (const run of runs) {
    const ctx = await browser.newContext({ viewport: run.viewport, colorScheme: run.scheme, reducedMotion: run.reducedMotion || 'no-preference' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const seen = [];
    await route(page, tpl, 'ok', seen);
    await page.goto('https://doc.test/');
    await page.waitForFunction(() => window.docjs);
    check(run.name, seen.includes(V + '/doc.css') && seen.includes(V + '/doc.js') && seen.length === 2, 'pinned: loads exactly @' + V + ' (' + seen.join(', ') + ')');
    check(run.name, await page.evaluate(() => ['doc-css', 'doc-js'].every(id => { const e = document.getElementById(id); return e.integrity.startsWith('sha384-') && e.crossOrigin === 'anonymous'; })), 'pinned: integrity and crossorigin on both files');
    check(run.name, (await page.$eval('#doc-badge', b => b.textContent)) === `interactive-html-doc ${V} · pinned · online`, 'badge ' + await page.$eval('#doc-badge', b => b.textContent));
    const links = await page.$$eval('#toc .links a', as => as.map(a => a.textContent));
    check(run.name, links.join('|') === 'Summary|Decision|Details|Flow|Table only', 'bar links ' + links.join(', '));
    check(run.name, await page.$eval('.card', c => getComputedStyle(c).borderRadius === '14px'), 'doc.css applied');
    const bulk = () => page.$eval('#detail .bulk', b => b.textContent);
    check(run.name, (await bulk()) === 'Collapse 2 tiers', 'bulk label ' + await bulk());
    await page.click('#detail .bulk');
    check(run.name, (await bulk()) === 'Expand 2 tiers' && await page.$$eval('#detail [data-collapse]', a => a.every(e => e.classList.contains('collapsed'))), 'bulk toggle folds cards');
    await page.click('#summary h2 .stog');
    check(run.name, await page.$eval('#summary', s => s.classList.contains('collapsed')), 'section toggle folds section');
    await page.reload();
    await page.waitForFunction(() => window.docjs);
    check(run.name, await page.$eval('#summary', s => s.classList.contains('collapsed')) && (await bulk()) === 'Expand 2 tiers', 'fold state survives reload');
    await page.click('#allTog');
    check(run.name, await page.$$eval('main .collapsed', a => a.length === 0), 'Expand all opens everything');
    await panelChecks(page, run, check, out);
    await dashChecks(page, run, check);
    check(run.name, await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth), 'no horizontal scroll');
    check(run.name, errors.length === 0, 'no page errors ' + errors.join('; '));
    await page.screenshot({ path: path.join(out, `doc-${run.name}.png`), fullPage: true });
    await ctx.close();
    await loadingChecks(browser, run, check, out);
  }
  syncChecks(check);
  await browser.close();
  process.exit(fails ? 1 : 0);
})();

const settle = page => page.waitForTimeout(420);
const near = (a, b, t = 1.5) => Math.abs(a - b) <= t;

async function panelChecks(page, run, check, out) {
  const R = run.name, phone = run.viewport.width < 640, reduced = run.reducedMotion === 'reduce';
  await page.mouse.move(0, 0);
  await page.$eval('#order-flow', p => p.scrollIntoView({ block: 'center' }));
  const inline = await page.evaluate(() => {
    const p = document.getElementById('order-flow'), s = p.closest('section'), svg = p.querySelector('.dstage svg'), b = p.querySelector('.dexp');
    const pr = p.getBoundingClientRect(), sr = svg.getBoundingClientRect(), br = b.getBoundingClientRect(), lr = p.querySelector('.dlegend').getBoundingClientRect(), cs = getComputedStyle(b);
    return { pw: pr.width, cw: s.clientWidth, sh: sr.height, sb: sr.bottom, lt: lr.top, vh: innerHeight, scale: svg.getScreenCTM().a,
      label: b.textContent, icon: !!b.querySelector('svg'), vis: cs.visibility === 'visible' && cs.opacity === '1' && br.width > 0,
      dr: pr.right - br.right, dt: br.top - pr.top, bg: cs.backgroundColor, pbg: getComputedStyle(p).backgroundColor, fg: cs.color };
  });
  check(R, near(inline.pw, inline.cw), `panel fills the content column (${inline.pw} of ${inline.cw}px)`);
  check(R, inline.sh <= inline.vh * 0.6 + 1, `drawing height capped at 60vh (${Math.round(inline.sh)}px)`);
  check(R, inline.lt >= inline.sb - 0.5, 'legend strip sits below the drawing');
  check(R, inline.label === 'Expand' && inline.icon && inline.vis, 'Expand button visible without hover, icon + label');
  check(R, inline.dr <= 24 && inline.dt <= 24, 'Expand button at the top right of the panel');
  check(R, inline.bg !== inline.pbg && inline.bg !== 'rgba(0, 0, 0, 0)', 'Expand button is tinted');
  check(R, contrast(inline.fg, inline.bg) >= 4.5, `Expand button text contrast ${contrast(inline.fg, inline.bg).toFixed(2)}`);

  const y0 = await page.evaluate(() => scrollY);
  await page.click('#order-flow .dexp');
  const anims = await page.$eval('#order-flow', p => p.getAnimations().length);
  check(R, reduced ? anims === 0 : anims > 0, reduced ? 'no glide under reduced motion' : 'Expand glides');
  await settle(page);
  const ex = await page.evaluate(() => {
    const p = document.getElementById('order-flow'), svg = p.querySelector('.dstage svg'), st = p.querySelector('.dstage'), r = p.getBoundingClientRect(), sr = svg.getBoundingClientRect();
    const scrim = document.querySelector('.dscrim'), top = document.elementFromPoint(4, 4);
    return { on: p.classList.contains('is-expanded'), l: r.left, t: r.top, r: innerWidth - r.right, b: innerHeight - r.bottom,
      ctm: svg.getScreenCTM().a, fit: Math.min(sr.width / 960, sr.height / 300), inPanel: sr.left >= r.left && sr.right <= r.right + .5 && sr.bottom <= r.bottom + .5,
      sideways: st.scrollWidth > st.clientWidth, svgw: sr.width, dimmed: !!scrim && !scrim.hidden && (top === scrim || p.contains(top)),
      lock: getComputedStyle(document.documentElement).overflow === 'hidden', label: p.querySelector('.dexp').textContent,
      focus: document.activeElement === p.querySelector('.dexp'), modal: p.getAttribute('role') === 'dialog' && p.getAttribute('aria-modal') === 'true',
      pageX: document.documentElement.scrollWidth === document.documentElement.clientWidth };
  });
  check(R, ex.on && ex.modal, 'Expand opens the overlay (dialog, aria-modal)');
  if (phone) {
    check(R, near(ex.l, 0) && near(ex.t, 0) && near(ex.r, 0) && near(ex.b, 0), 'phone: overlay is full screen');
    check(R, ex.sideways && near(ex.svgw, 960), `phone: drawing at full width with sideways scroll (${Math.round(ex.svgw)}px)`);
    check(R, ex.pageX, 'phone: page itself does not scroll sideways');
  } else {
    check(R, near(ex.l, 24) && near(ex.t, 24) && near(ex.r, 24) && near(ex.b, 24), `overlay has 24px gutters (${[ex.l, ex.t, ex.r, ex.b].map(Math.round)})`);
    check(R, ex.dimmed, 'page behind is dimmed');
    check(R, near(ex.ctm, ex.fit, 0.01) && ex.inPanel && ex.ctm > inline.scale, `drawing scales to fit width and height (${ex.ctm.toFixed(2)}x, inline ${inline.scale.toFixed(2)}x)`);
  }
  check(R, ex.lock, 'page scroll is locked');
  await page.mouse.move(run.viewport.width / 2, run.viewport.height / 2);
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(150);
  const y1 = await page.evaluate(() => scrollY);
  check(R, near(y1, y0, 1), `wheel does not scroll the page (${y0} -> ${y1})`);
  check(R, ex.label === 'Collapse' && ex.focus, 'button reads Collapse and keeps focus');

  await page.hover('#order-flow [data-node="api"]');
  const tip = await page.evaluate(() => { const t = document.querySelector('.dtip'), r = t.getBoundingClientRect();
    return { shown: !t.hidden, text: t.textContent, z: +getComputedStyle(t).zIndex, inView: r.top >= 0 && r.bottom <= innerHeight }; });
  check(R, tip.shown && tip.text.startsWith('API') && tip.z > 60 && tip.inView, 'hover card works over the overlay');
  await page.click('#order-flow [data-trace]');
  const tr = await page.evaluate(() => ({ on: document.getElementById('order-flow').classList.contains('tracing'),
    keep: getComputedStyle(document.querySelector('#order-flow [data-node="db"]')).opacity, dim: getComputedStyle(document.querySelector('#order-flow .edge.dash')).opacity }));
  check(R, tr.on && tr.keep === '1' && +tr.dim < 1, 'trace works in the overlay');
  await page.click('#order-flow [data-trace]');
  await page.click('#order-flow [data-node="api"]');
  const dr = await page.evaluate(() => { const d = document.getElementById('node-drawer'), r = d.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + 40);
    return { shown: !d.hidden, top: d.contains(e), title: d.querySelector('h3').textContent, focus: document.activeElement === d.querySelector('textarea') }; });
  check(R, dr.shown && dr.top && dr.title === 'API', 'drawer opens above the overlay');
  await page.keyboard.type('Check retries');
  check(R, dr.focus && (await page.$eval('#node-notes', t => t.value)) === 'Check retries', 'notes take typing in the overlay');
  let trapped = true;
  for (let i = 0; i < 14; i++) { await page.keyboard.press(i % 5 === 4 ? 'Shift+Tab' : 'Tab');
    trapped = trapped && await page.evaluate(() => { const a = document.activeElement; return !!a && (!!a.closest('#order-flow') || !!a.closest('.dfloat')); }); }
  check(R, trapped, 'Tab stays inside the overlay and its drawer');
  await page.focus('#node-notes');
  await page.keyboard.press('Escape');
  check(R, await page.evaluate(() => document.getElementById('node-drawer').hidden && document.getElementById('order-flow').classList.contains('is-expanded')), 'first Esc closes the drawer, overlay stays');
  await page.screenshot({ path: path.join(out, `doc-${R}-expanded.png`) });

  await page.click('#order-flow .dexp');
  await settle(page);
  const col = await page.evaluate(() => { const p = document.getElementById('order-flow'), b = p.querySelector('.dexp');
    return { off: !p.classList.contains('is-expanded') && !p.hasAttribute('role'), focus: document.activeElement === b, label: b.textContent,
      unlock: !document.documentElement.classList.contains('dlock'), ph: !document.querySelector('.dph'), scrim: document.querySelector('.dscrim').hidden }; });
  check(R, col.off && col.label === 'Expand' && col.unlock && col.ph && col.scrim, 'Collapse button closes the overlay and unlocks the page');
  check(R, col.focus, 'focus returns to the button after Collapse');
  check(R, near(await page.$eval('#order-flow', p => p.getBoundingClientRect().width), inline.pw), 'panel back at column width');

  await page.click('#order-flow .dexp');
  await settle(page);
  await page.focus('#order-flow [data-node="worker"]');
  await page.keyboard.press('Escape');
  await settle(page);
  check(R, await page.evaluate(() => { const p = document.getElementById('order-flow'); return !p.classList.contains('is-expanded') && document.activeElement === p.querySelector('.dexp'); }),
    'Esc closes the overlay and focus returns to the button');
  await page.click('#order-flow [data-node="api"]');
  check(R, (await page.$eval('#node-notes', t => t.value)) === 'Check retries', 'notes kept after collapsing');
  await page.click('#node-drawer [data-close]');
}

async function dashChecks(page, run, check) {
  const R = run.name, desk = run.viewport.width >= 1440;
  await page.mouse.move(0, 0);
  const d = await page.evaluate(() => {
    const dash = document.querySelector('#decision .dash'), area = e => { const r = e.getBoundingClientRect(); return r.width * r.height; };
    const kpis = [...dash.querySelectorAll('.kpi')], charts = [...dash.querySelectorAll('.chart')], prim = dash.querySelectorAll('.chart.primary');
    const res = { kpis: kpis.length, kpiOk: kpis.every(k => k.querySelector('.kn').textContent.trim() && k.querySelector('.kl').textContent.trim() && /Target|vs/.test(k.querySelector('.km').textContent) && k.querySelector('.spark')),
      primary: prim.length, support: charts.length - prim.length, charts: [] };
    res.largest = prim.length === 1 && charts.every(c => c === prim[0] || area(prim[0]) > area(c));
    for (const c of charts) {
      const svg = c.querySelector('svg[data-tipnav]'), tbl = c.querySelector('table.vh'), tk = c.querySelector('.takeaway');
      const ticks = [...svg.querySelectorAll('[data-tick]')].map(t => ({ v: +t.dataset.tick, x: +t.getAttribute('x1'), y: +t.getAttribute('y1') }));
      const horiz = ticks[0].x !== ticks[1].x;
      const pos = t => horiz ? t.x : t.y, k = (pos(ticks[1]) - pos(ticks[0])) / (ticks[1].v - ticks[0].v), base = pos(ticks[0]) - ticks[0].v * k;
      const marks = [...svg.querySelectorAll('[data-value]:not(.target)')].map(m => { const v = +m.dataset.value, b = m.getBBox();
        const at = m.tagName === 'circle' ? +m.getAttribute(horiz ? 'cx' : 'cy') : (horiz ? b.x + b.width : b.y);
        return { v, ok: Math.abs(at - (base + v * k)) <= 1 && (m.tagName === 'circle' || Math.abs(b.x - base) <= 1) }; });
      const tvals = tbl ? [...tbl.querySelectorAll('td')].map(td => parseFloat(td.textContent)).sort((a, b) => a - b) : [];
      const lh = parseFloat(getComputedStyle(tk).lineHeight);
      res.charts.push({ name: c.querySelector('h3').textContent, takeaway: !!tk && tk.textContent.trim().length > 0, oneLine: tk.getBoundingClientRect().height <= lh * 1.5,
        src: /^(Real|Sample)$/.test((c.querySelector('.src') || {}).textContent?.replace(/[^A-Za-z]/g, '') || ''),
        hidden: !!tbl && getComputedStyle(tbl).position === 'absolute' && getComputedStyle(tbl).clipPath !== 'none', tableMatch: JSON.stringify(tvals) === JSON.stringify(marks.map(m => m.v).sort((a, b) => a - b)),
        axes: marks.every(m => m.ok) && marks.every(m => m.v >= Math.min(...ticks.map(t => t.v)) && m.v <= Math.max(...ticks.map(t => t.v))) && (horiz ? ticks.some(t => t.v === 0) : true),
        values: marks.map(m => m.v).join(',') });
    }
    res.dupes = new Set(res.charts.map(c => c.values)).size !== res.charts.length;
    const all = [dash, ...dash.querySelectorAll('*')];
    res.plain = all.every(e => { const s = getComputedStyle(e); return s.backgroundImage === 'none' && s.boxShadow === 'none' && s.textShadow === 'none' && (s.filter === 'none' || s.filter === ''); })
      && !dash.querySelector('linearGradient,radialGradient,filter');
    res.status = [...document.querySelectorAll('#decision .status')].every(s => /[A-Za-z]{2,}/.test(s.textContent) && s.querySelector('[aria-hidden="true"]'));
    const sec = document.getElementById('decision');
    res.secH = sec.getBoundingClientRect().height; res.room = innerHeight - document.getElementById('toc').offsetHeight;
    const pairs = [];
    const add = (sel, bgOf) => document.querySelectorAll(sel).forEach(e => pairs.push({ sel, fg: getComputedStyle(e).color, bg: bgOf(e) }));
    const surf = getComputedStyle(dash.querySelector('.chart')).backgroundColor;
    add('#decision .status', e => getComputedStyle(e).backgroundColor);
    add('#decision .delta', () => surf); add('#decision .src', () => surf); add('#decision .kl > span:first-child', () => surf);
    document.querySelectorAll('#decision .tick').forEach(e => pairs.push({ sel: '.tick', fg: getComputedStyle(e).fill, bg: surf }));
    res.pairs = pairs;
    return res;
  });
  check(R, d.kpis >= 3 && d.kpis <= 5 && d.kpiOk, `KPI strip has ${d.kpis} tiles with number, label, target or delta, trend`);
  check(R, d.primary === 1 && d.support <= 2, `one primary chart and ${d.support} supporting`);
  if (desk) check(R, d.largest, 'primary chart is the largest element');
  for (const c of d.charts) {
    check(R, c.takeaway && (!desk || c.oneLine), `${c.name}: one-line takeaway`);
    check(R, c.src, `${c.name}: Real/Sample badge`);
    check(R, c.hidden && c.tableMatch, `${c.name}: visually hidden data table matches the marks`);
    check(R, c.axes, `${c.name}: marks sit on their axis, inside its range`);
  }
  check(R, !d.dupes, 'no chart repeats another chart\'s data');
  check(R, d.plain, 'no glow, shadow or gradient in the dashboard');
  check(R, d.status, 'status pills carry a label and an icon, not colour alone');
  const low = d.pairs.filter(p => contrast(p.fg, p.bg) < 4.5);
  check(R, low.length === 0, 'dashboard text contrast >= 4.5' + (low.length ? ' ' + low.map(p => `${p.sel} ${contrast(p.fg, p.bg).toFixed(2)}`).join(', ') : ''));
  if (desk) {
    await page.$eval('#decision', s => s.scrollIntoView());
    check(R, d.secH <= d.room, `decision fits one screen (${Math.round(d.secH)} of ${d.room}px)`);
  }
  for (const id of ['lat-region', 'euw-day', 'conv-device']) {
    const sel = `svg[aria-labelledby^="${id}-"]`;
    const m = await page.$(`${sel} [data-tip]`);
    await m.scrollIntoViewIfNeeded(); await m.hover();
    const t = await page.$eval('.dtip', (t, want) => !t.hidden && t.textContent === want, await m.getAttribute('data-tip'));
    check(R, t, `${id}: hover shows the value`);
  }
  await page.focus('svg[aria-labelledby^="lat-region-"]');
  const t1 = await page.$eval('.dtip', t => t.textContent);
  await page.keyboard.press('ArrowRight');
  const t2 = await page.$eval('.dtip', t => !t.hidden && t.textContent);
  check(R, t1 && t2 && t1 !== t2, 'arrow keys step through chart values');
  const rows = () => page.$$eval('#decision .dtable tbody tr', rs => rs.filter(r => !r.hidden).length);
  const vb = () => page.$eval('#decision .viewall', b => b.textContent);
  const n0 = await rows();
  check(R, n0 >= 5 && n0 <= 7 && (await vb()) === 'View all 7', `table capped at ${n0} rows with ${await vb()}`);
  await page.click('#decision .viewall');
  check(R, (await rows()) === 7 && (await vb()) === 'Show first 5', 'View all shows every row');
  await page.click('#decision .viewall');
  check(R, (await rows()) === n0, 'Show first 5 caps it again');
  await page.mouse.move(0, 0);
}

function contrast(a, b) {
  const p = c => { const m = c.match(/[\d.]+/g).map(Number).slice(0, 3); return c.startsWith('color(') ? m.map(v => v * 255) : m; };
  const L = c => { const [r, g, b] = p(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// The template's loader and built-in copy match the files and version being released (npm run build writes them).
function syncChecks(check) {
  const crypto = require('crypto'), sri = f => 'sha384-' + crypto.createHash('sha384').update(fs.readFileSync(path.join(dir, f))).digest('base64');
  const css = fs.readFileSync(path.join(dir, 'doc.css'), 'utf8'), js = fs.readFileSync(path.join(dir, 'doc.js'), 'utf8');
  check('build', js.includes(`const VERSION='${V}';`), `doc.js VERSION is ${V}`);
  check('build', tpl.includes(`var V = '${V}'`) && tpl.includes(`css: '${sri('doc.css')}'`) && tpl.includes(`js: '${sri('doc.js')}'`), 'template loader has this version and the SRI hashes of doc.css and doc.js');
  check('build', tpl.includes(`<style id="doc-css-inline">${css}</style>`) && tpl.includes(`<script type="text/plain" id="doc-js-copy">${js}</script>`), 'template built-in copy equals doc.css and doc.js (run npm run build)');
  check('build', tpl.split('\n').filter(l => l.includes("var DOC_MODE = 'pinned';")).length === 1, 'pinned by default, one line to switch');
}

async function loadingChecks(browser, run, check, out) {
  const cases = [
    { name: 'blocked', body: tpl, cdn: 'block', badge: `${V} · pinned · offline copy` },
    { name: 'sri-mismatch', body: tpl, cdn: 'tamper', badge: `${V} · pinned · offline copy` },
    { name: 'living', body: livingTpl, cdn: 'ok', badge: `${V} · living · online` },
    { name: 'living-blocked', body: livingTpl, cdn: 'block', badge: `${V} · living · offline copy` },
  ];
  for (const c of cases) {
    const R = `${run.name}/${c.name}`;
    const ctx = await browser.newContext({ viewport: run.viewport, colorScheme: run.scheme });
    const page = await ctx.newPage(), errors = [], seen = [];
    page.on('pageerror', e => errors.push(String(e)));
    await route(page, c.body, c.cdn, seen);
    await page.goto('https://doc.test/');
    await page.waitForFunction(() => window.docjs, null, { timeout: 8000 });
    await page.waitForTimeout(150);
    const st = await page.evaluate(() => ({ badge: document.getElementById('doc-badge').textContent, css: document.documentElement.dataset.docCss, js: document.documentElement.dataset.docJs,
      tampered: !!window.__tampered, radius: getComputedStyle(document.querySelector('.card')).borderRadius, links: document.querySelectorAll('#toc .links a').length,
      inline: !!document.getElementById('doc-css-inline'), integ: !!document.getElementById('doc-js').integrity }));
    check(R, st.badge === 'interactive-html-doc ' + c.badge, 'badge ' + st.badge);
    if (c.name.startsWith('living')) {
      check(R, seen.length >= 2 && seen.every(x => x.startsWith('1/')) && !st.integ, 'living: loads @1 without integrity (' + seen.join(', ') + ')');
    }
    if (c.cdn === 'ok') {
      check(R, !st.css && !st.js && !st.inline, 'CDN files used, built-in copy idle');
    } else {
      check(R, st.css === 'copy' && st.js === 'copy' && st.inline, 'built-in copy took over for doc.css and doc.js');
      if (c.cdn === 'tamper') check(R, !st.tampered && st.radius === '14px', 'altered CDN files refused (integrity check)');
      check(R, st.radius === '14px' && st.links === 5, 'built-in copy styles the page and builds the bar');
      check(R, await page.evaluate(() => { const l = document.getElementById('doc-css'), c = document.getElementById('doc-css-inline'), pg = [...document.querySelectorAll('style')].find(x => x !== c && x.textContent.includes('#order-flow'));
        return l.nextElementSibling === c && !!(c.compareDocumentPosition(pg) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'built-in CSS sits where the CDN link was, before the page styles');
      await page.click('#summary h2 .stog');
      const folded = await page.$eval('#summary', s => s.classList.contains('collapsed'));
      await page.click('#summary h2 .stog');
      await page.$eval('#order-flow', p => p.scrollIntoView({ block: 'center' }));
      await page.click('#order-flow .dexp');
      await page.waitForTimeout(420);
      const ex = await page.$eval('#order-flow', p => p.classList.contains('is-expanded'));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(420);
      const back = await page.evaluate(() => !document.getElementById('order-flow').classList.contains('is-expanded') && document.activeElement === document.querySelector('#order-flow .dexp'));
      check(R, folded && ex && back, 'offline page works: section toggle, Expand, Esc');
      check(R, await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth), 'no horizontal scroll');
      if (c.name === 'blocked') await page.screenshot({ path: path.join(out, `doc-${run.name}-offline.png`), fullPage: true });
    }
    check(R, errors.length === 0, 'no page errors ' + errors.join('; '));
    await ctx.close();
  }
}
