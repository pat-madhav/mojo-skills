// Release check for skills/interactive-html-doc: loads template.html with doc.css and doc.js served from this repo
// (the jsDelivr addresses are routed to the local files), in light, dark and 390px phone width.
// Checks: no page errors, bar links generated, section and bulk toggles work and flip their labels,
// fold state survives a reload, and no horizontal scroll on the phone.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'skills', 'interactive-html-doc');
const out = process.argv[2] || path.join(__dirname, 'shots');
fs.mkdirSync(out, { recursive: true });
const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>'
  + fs.readFileSync(path.join(dir, 'template.html'), 'utf8') + '</body></html>';

(async () => {
  const browser = await chromium.launch();
  const runs = [
    { name: 'light', scheme: 'light', viewport: { width: 1440, height: 900 } },
    { name: 'dark', scheme: 'dark', viewport: { width: 1440, height: 900 } },
    { name: 'phone', scheme: 'light', viewport: { width: 390, height: 844 } },
  ];
  let fails = 0;
  const check = (run, ok, what) => { if (!ok) { fails++; console.log(`FAIL ${run}: ${what}`); } else console.log(`ok   ${run}: ${what}`); };
  for (const run of runs) {
    const ctx = await browser.newContext({ viewport: run.viewport, colorScheme: run.scheme });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('https://doc.test/', r => r.fulfill({ contentType: 'text/html', body: html }));
    await page.route(/cdn\.jsdelivr\.net\/npm\/mojo-skills@1\/skills\/interactive-html-doc\/(doc\.(css|js))$/, r => {
      const f = r.request().url().split('/').pop();
      r.fulfill({ contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript', body: fs.readFileSync(path.join(dir, f), 'utf8') });
    });
    await page.goto('https://doc.test/');
    const links = await page.$$eval('#toc .links a', as => as.map(a => a.textContent));
    check(run.name, links.join('|') === 'Summary|Details|Table only', 'bar links ' + links.join(', '));
    check(run.name, await page.$eval('.card', c => getComputedStyle(c).borderRadius === '14px'), 'doc.css applied');
    const bulk = () => page.$eval('#detail .bulk', b => b.textContent);
    check(run.name, (await bulk()) === 'Collapse 2 tiers', 'bulk label ' + await bulk());
    await page.click('#detail .bulk');
    check(run.name, (await bulk()) === 'Expand 2 tiers' && await page.$$eval('#detail [data-collapse]', a => a.every(e => e.classList.contains('collapsed'))), 'bulk toggle folds cards');
    await page.click('#summary h2 .stog');
    check(run.name, await page.$eval('#summary', s => s.classList.contains('collapsed')), 'section toggle folds section');
    await page.reload();
    check(run.name, await page.$eval('#summary', s => s.classList.contains('collapsed')) && (await bulk()) === 'Expand 2 tiers', 'fold state survives reload');
    await page.click('#allTog');
    check(run.name, await page.$$eval('main .collapsed', a => a.length === 0), 'Expand all opens everything');
    check(run.name, await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth), 'no horizontal scroll');
    check(run.name, errors.length === 0, 'no page errors ' + errors.join('; '));
    await page.screenshot({ path: path.join(out, `doc-${run.name}.png`), fullPage: true });
    await ctx.close();
  }
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
