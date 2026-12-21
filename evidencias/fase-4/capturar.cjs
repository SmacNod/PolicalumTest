const { chromium } = require('../../sitio_web/node_modules/playwright');
const { AxeBuilder } = require('../../sitio_web/node_modules/@axe-core/playwright');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const origin = 'http://127.0.0.1:4331';
const phase = process.argv[2];
assert(['antes', 'despues'].includes(phase));
const devices = [{ name: 'movil', width: 390, height: 844 }, { name: 'escritorio', width: 1440, height: 900 }];

async function capture(browser, device, mode) {
  const mobile = device.name === 'movil';
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height }, isMobile: mobile, hasTouch: mobile,
    serviceWorkers: 'block', reducedMotion: mobile ? 'reduce' : 'no-preference',
  });
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(value => localStorage.setItem('policalum-tema', value), mode === 'oscuro' ? 'noche' : 'dia');
    await page.goto(origin + '/proceso');
    assert.equal(await page.locator('html').getAttribute('data-tema'), mode === 'oscuro' ? 'noche' : 'dia');
    await page.evaluate(() => document.fonts.ready);
    const file = (section) => join(__dirname, [phase, section, device.name, mode].join('-') + '.jpg');
    await page.screenshot({ path: file('portada'), type: 'jpeg', quality: 90, animations: 'disabled' });
    const stage = page.locator('#proceso-etapas');
    if (mobile) {
      assert.equal(await page.locator('#proceso-canvas').count(), 0);
      await stage.scrollIntoViewIfNeeded();
      await page.locator('#proceso-etapas-titulo').evaluate(element => element.scrollIntoView({ block: 'start' }));
    } else {
      await page.getByRole('button', { name: 'Explorar modelo 3D' }).click();
      const model = page.locator('#proceso-modelo');
      await model.locator('canvas').waitFor({ timeout: 15000 });
      await model.locator('.proceso-carga').waitFor({ state: 'hidden', timeout: 15000 });
      await model.getByRole('button', { name: /4\. Fijaciones/ }).click();
      await model.getByRole('button', { name: 'Separar capas' }).click();
      await model.scrollIntoViewIfNeeded();
    }
    await page.waitForTimeout(900);
    await page.screenshot({ path: file('etapas'), type: 'jpeg', quality: 90, animations: 'disabled' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const contrast = phase === 'despues'
      ? (await new AxeBuilder({ page }).include('app-proceso').withRules(['color-contrast']).analyze()).violations
        .flatMap(rule => rule.nodes.map(node => ({ target: node.target, summary: node.failureSummary })))
      : [];
    return { device: device.name, mode, overflow, errors, contrast };
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  try {
    const results = [];
    for (const device of devices) for (const mode of ['claro', 'oscuro']) {
      results.push(await capture(browser, device, mode));
    }
    writeFileSync(join(__dirname, phase + '.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(phase, results);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
