const { chromium } = require('../../sitio_web/node_modules/playwright');
const { AxeBuilder } = require('../../sitio_web/node_modules/@axe-core/playwright');
const ts = require('../../sitio_web/node_modules/typescript');
const { readFileSync, writeFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { join } = require('node:path');

const phase = process.argv[2];
assert(['antes', 'despues'].includes(phase));
const helper = { exports: {} };
delete process.env.E2E_REAL_BACKEND;
const source = readFileSync(join(__dirname, '../../frontend/e2e/helpers/auth.ts'), 'utf8');
new Function('exports', ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText)(helper.exports);

const screens = [
  { name: 'inicio', path: '/', port: 4331, heading: '.home-premium-hero h1' },
  { name: 'dashboard-admin', path: '/inicio', port: 4320, role: 'ROLE_ADMIN', heading: '#dashboard-title' },
  { name: 'dashboard-operativo', path: '/inicio', port: 4320, role: 'ROLE_MULTIFUNCIONAL', heading: '.saludo h1' },
];
const widths = [{ name: 'escritorio', width: 1440, height: 900 }, { name: 'movil', width: 390, height: 844 }];
const visits = [];
const checks = [];

async function setup(browser, screen, size, mode, motion = 'reduce') {
  const origin = 'http://127.0.0.1:' + screen.port;
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    isMobile: size.name === 'movil', hasTouch: size.name === 'movil',
    reducedMotion: motion, colorScheme: mode === 'oscuro' ? 'dark' : 'light', serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  if (screen.role) {
    await helper.exports.mockBackend(page);
    await helper.exports.loginAs(page, screen.role);
  }
  await page.addInitScript(theme => {
    localStorage.setItem('erp-theme', theme === 'oscuro' ? 'dark' : 'light');
    localStorage.setItem('policalum-tema', theme === 'oscuro' ? 'noche' : 'dia');
  }, mode);
  return { page, origin };
}

async function capture(browser, screen, size, mode) {
  const { page, origin } = await setup(browser, screen, size, mode);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + screen.path);
  await page.locator(screen.heading).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const metrics = await page.evaluate(selector => {
    const element = document.querySelector(selector);
    return {
      title: element.innerText.trim(),
      horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      loadMs: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
      theme: document.documentElement.getAttribute('data-theme') || document.documentElement.getAttribute('data-tema'),
    };
  }, screen.heading);
  const file = [phase, screen.name, size.name, mode].join('-') + '.png';
  await page.screenshot({ path: join(__dirname, file), animations: 'disabled' });
  const audit = phase === 'despues' && await new AxeBuilder({ page })
    .include(screen.port === 4331 ? '.home-premium-hero' : screen.role === 'ROLE_ADMIN' ? '.dashboard-page' : '.mi-dia')
    .withRules(['color-contrast']).analyze();
  const contrast = audit ? audit.violations.flatMap(rule => rule.nodes.map(node => node.target)) : undefined;
  visits.push({ screen: screen.name, device: size.name, mode, ...metrics, errors, contrast });
  await page.context().close();
}

async function audit(browser, screen, size, routes) {
  const { page, origin } = await setup(browser, screen, size, 'claro', 'no-preference');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    for (const [path, selector] of routes) {
      await page.goto(origin + path);
      await page.locator(selector).first().waitFor();
      checks.push({ path, device: size.name, reached: new URL(page.url()).pathname });
    }
    if (!screen.role && size.name === 'movil') {
      await page.goto(origin + '/materiales');
      for (let index = 0; index < 3; index++) {
        await page.locator('.mobile-filter-actions button').click();
        await page.locator('#catalogo-filtros[open]').waitFor();
        await page.getByRole('button', { name: 'Cerrar filtros' }).click();
        await page.locator('#catalogo-filtros:not([open])').waitFor({ state: 'attached' });
      }
      checks.push({ filterCycles: 3, device: size.name, passed: true });
    }
    if (!screen.role && size.name === 'escritorio') {
      await page.goto(origin);
      await page.locator('.home-premium-hero .hero-actions a').first().click();
      await page.waitForURL('**/materiales');
      await page.goBack();
      await page.locator('.home-premium-hero h1').waitFor();
      checks.push({ navigation: 'Inicio → Materiales → Atrás', passed: true });
      if (phase === 'despues') {
        await page.goto(origin + '/cuenta');
        await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
        const fields = {
          nombre: 'Cliente', apellidos: 'Prueba', email: 'cliente@example.test',
          password: 'Clave1234', 'confirm-password': 'Clave1234', telefono: '999999999',
        };
        for (const [key, value] of Object.entries(fields)) await page.locator('#alta-' + key).fill(value);
        await page.getByRole('button', { name: 'Crear cuenta', exact: true }).last().click();
        await page.getByText('Sesión activa').waitFor();
        await page.goto(origin + '/cotizar');
        await page.waitForURL('**/cotizar');
        await page.locator('main h1').first().waitFor();
        checks.push({ navigation: 'Cuenta de prueba → Cotización', passed: true });
      }
    }
  } catch (error) {
    checks.push({ screen: screen.name, device: size.name, issue: error.message.split('\n')[0] });
  } finally {
    checks.push({ screen: screen.name, device: size.name, errors });
    await page.context().close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all(screens.map(async screen => {
      for (const size of widths) for (const mode of ['claro', 'oscuro']) await capture(browser, screen, size, mode);
    }));
    const shop = [['/', '.home-premium-hero h1'], ['/materiales', 'main h1'], ['/catalogo/mock-alv-06', 'main h1'], ['/cotizar', 'main h1']];
    const erp = [['/inicio', '#dashboard-title'], ['/ventas/pos', 'app-pos'], ['/modules/stock', 'main h1']];
    await Promise.all([audit(browser, screens[0], widths[0], shop), audit(browser, screens[0], widths[1], shop), audit(browser, screens[1], widths[0], erp)]);
  } finally {
    await browser.close();
  }
  writeFileSync(join(__dirname, phase + '.json'), JSON.stringify({ visits, checks }, null, 2) + '\n');
  console.log(phase, visits.length, 'capturas', checks.filter(check => check.issue || check.errors?.length));
})().catch(error => { console.error(error); process.exitCode = 1; });
