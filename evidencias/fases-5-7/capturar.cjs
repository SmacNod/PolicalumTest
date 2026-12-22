const { chromium } = require('../../frontend/node_modules/playwright');
const ts = require('../../frontend/node_modules/typescript');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const axePath = require.resolve('../../sitio_web/node_modules/axe-core/axe.min.js');

const mode = process.argv[2];
assert(['antes', 'despues'].includes(mode));
delete process.env.E2E_REAL_BACKEND;
const auth = {};
new Function('exports', ts.transpileModule(readFileSync(join(__dirname, '../../frontend/e2e/helpers/auth.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText)(auth);
const origin = 'http://127.0.0.1:4320';
const routes = [
  ['dashboard', '/inicio', '#dashboard-title'],
  ['pos', '/ventas/pos', '#pos-catalogo'],
  ['stock', '/modules/stock', 'main h1'],
  ['cotizaciones', '/modules/cotizaciones', 'main h1'],
  ['compras', '/modules/compras', 'main h1'],
];

async function capture(browser, device, theme) {
  const page = await browser.newPage({
    viewport: device === 'movil' ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: device === 'movil', reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  await page.context().route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await auth.mockBackend(page);
  await auth.loginAs(page, 'ROLE_ADMIN');
  await page.addInitScript(value => localStorage.setItem('erp-theme', value), theme);
  const results = [];
  for (const [id, path, heading] of routes) {
    errors.length = 0;
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    await page.locator(heading).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    assert.equal(new URL(page.url()).pathname, path);
    const metrics = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      clipped: [...document.querySelectorAll('main :is(app-page-header, .stock-indicators, .pos-head)')]
        .filter(element => element.getBoundingClientRect().right > innerWidth + 1)
        .map(element => element.className || element.localName),
    }));
    assert.equal(metrics.theme, theme);
    await page.screenshot({ path: join(__dirname, [mode, id, device, theme].join('-') + '.jpg'), type: 'jpeg', quality: 88 });
    const violations = mode === 'despues' ? await auditContrast(page) : [];
    results.push({ id, device, ...metrics, errors: [...errors], violations });
  }
  await page.close();
  return results;
}

async function auditContrast(page) {
  await page.addScriptTag({ path: axePath });
  return page.evaluate(async () => (await axe.run({ runOnly: ['color-contrast'] })).violations
    .flatMap(rule => rule.nodes.map(node => ({ target: node.target, summary: node.failureSummary }))));
}

(async () => {
  const browser = await chromium.launch();
  try {
    const results = await Promise.all(['movil', 'escritorio'].flatMap(device =>
      ['light', 'dark'].map(theme => capture(browser, device, theme))));
    writeFileSync(join(__dirname, mode + '.json'), JSON.stringify(results.flat(), null, 2) + '\n');
    const problems = results.flat().filter(row => row.errors.length || row.overflow > 1 || row.clipped.length || row.violations.length);
    console.log(mode, results.flat().length, 'capturas', problems);
    assert.equal(problems.length, 0);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
