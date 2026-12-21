const { chromium } = require('../../sitio_web/node_modules/playwright');
const { AxeBuilder } = require('../../sitio_web/node_modules/@axe-core/playwright');
const assert = require('node:assert/strict');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

const origin = 'http://127.0.0.1:4331';
const phase = process.argv[2];
assert(['antes', 'despues'].includes(phase));
const pages = [
  { name: 'inicio', path: '/', ready: '.home-premium-hero h1', area: '.home-premium-hero' },
  { name: 'materiales', path: '/materiales', ready: 'app-tarjeta-catalogo', area: 'app-catalogo' },
  { name: 'producto', path: '/catalogo/mock-sol-04', ready: '.product-config', area: 'app-producto' },
  { name: 'cotizacion', path: '/cotizar', ready: '#quote-documento', area: 'app-cotizar' },
];
const devices = [{ name: 'movil', width: 390, height: 844 }, { name: 'escritorio', width: 1440, height: 900 }];

async function open(browser, device, mode) {
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height }, isMobile: device.name === 'movil',
    hasTouch: device.name === 'movil', colorScheme: mode === 'oscuro' ? 'dark' : 'light',
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await page.addInitScript(value => localStorage.setItem('policalum-tema', value), mode === 'oscuro' ? 'noche' : 'dia');
  return { page, context };
}

async function register(page) {
  await page.goto(origin + '/cuenta');
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  const fields = {
    nombre: 'Cliente', apellidos: 'Prueba', email: 'cliente@example.test',
    password: 'Clave1234', 'confirm-password': 'Clave1234', telefono: '999999999',
  };
  for (const [key, value] of Object.entries(fields)) await page.locator('#alta-' + key).fill(value);
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).last().click();
  await page.getByText('Sesión activa').waitFor();
}

async function capture(browser, device, mode) {
  const { page, context } = await open(browser, device, mode);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const result = [];
  try {
    for (const view of pages) {
      errors.length = 0;
      if (view.name === 'cotizacion') {
        await register(page);
        await page.evaluate(() => localStorage.setItem('policalum-carrito', JSON.stringify([{
          productoId: 'mock-alv-06', nombre: 'Policarbonato alveolar 6 mm',
          precio: 189, cantidad: 1, unidad: 'plancha',
        }])));
      }
      await page.goto(origin + view.path);
      await page.locator(view.ready).first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const metrics = await page.evaluate(() => ({
        horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        theme: document.documentElement.dataset.tema,
      }));
      assert.equal(metrics.theme, mode === 'oscuro' ? 'noche' : 'dia');
      await page.screenshot({
        path: join(__dirname, [phase, view.name, device.name, mode].join('-') + '.jpg'),
        type: 'jpeg', quality: 88, animations: 'disabled', fullPage: view.name !== 'inicio',
      });
      const axe = phase === 'despues'
        ? await new AxeBuilder({ page }).include(view.area).withRules(['color-contrast']).analyze()
        : null;
      result.push({
        view: view.name, device: device.name, mode, ...metrics, errors: [...errors],
        contrast: axe?.violations.flatMap(rule => rule.nodes.map(node => ({ target: node.target, summary: node.failureSummary }))),
      });
    }
  } finally {
    await context.close();
  }
  return result;
}

(async () => {
  const browser = await chromium.launch();
  try {
    const results = await Promise.all(devices.flatMap(device => ['claro', 'oscuro'].map(mode => capture(browser, device, mode))));
    writeFileSync(join(__dirname, phase + '.json'), JSON.stringify(results.flat(), null, 2) + '\n');
    console.log(phase, results.flat().length, 'capturas');
    console.log(results.flat().filter(row => row.horizontalOverflow > 1 || row.errors.length || row.contrast?.length));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
