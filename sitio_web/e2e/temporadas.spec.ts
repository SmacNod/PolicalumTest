import { expect, test } from '@playwright/test';

const servidor = Date.parse('2027-12-06T07:00:00-05:00');
const navidad = {
  version: 'prueba-navidad',
  servidor,
  proximoCambio: Date.parse('2027-12-07T00:00:00-05:00'),
  secundarios: [],
  tema: {
    id: 'navidad', nombre: 'Navidad', mensaje: 'Felices fiestas de parte de Policalum.',
    colores: { primario: '#1FA2D6', secundario: '#AF4652', acento: '#F2C680', fondo: '#102538' },
    efecto: 'NIEVE', imagen: '', cuentaHasta: Date.parse('2027-12-25T00:00:00-05:00'),
    fin: Date.parse('2027-12-27T00:00:00-05:00'), diaAdviento: 6,
    perfiles: { ERP: 15, ESCRITORIO: 75, TABLET: 45, MOVIL: 30, PWA: 25, AMPLIA: 80, TV: 35 },
    puertas: [{ dia: 6, mensaje: 'Explora las capas de una cubierta.', ruta: '/proceso', codigo: '', vence: '' }],
  },
};
const estandar = { version: 'prueba-estandar', servidor, proximoCambio: null, secundarios: [], tema: null };
const api = '**/api/v1/public/temporadas*';

test('muestra la vista previa de Navidad aunque el servicio responda 503', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(api, route => route.fulfill({ status: 503 }));
  await page.goto('/?vista-temporada=navidad');
  const aviso = page.getByLabel('Temporada', { exact: true });
  await expect(aviso.getByText('Vista previa', { exact: true })).toBeVisible();
  await expect(aviso).toContainText('Navidad');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByLabel('Tiempo restante')).toHaveCount(0);
  await expect(page.locator('app-temporada-adviento')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await aviso.getByRole('link', { name: 'Salir de la vista previa' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(aviso).toHaveCount(0);
});

for (const vista of [{ width: 390, height: 844, tema: 'dia' }, { width: 1440, height: 900, tema: 'noche' }]) {
  test('Navidad conserva el diseño de Inicio a ' + vista.width + ' px', async ({ page }) => {
    await page.setViewportSize(vista);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(tema => localStorage.setItem('policalum-tema', tema), vista.tema);
    await page.route(api, route => route.fulfill({ json: navidad }));
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Luz, estructura y precisión.');
    await expect(page.getByLabel('Temporada', { exact: true })).toContainText('Navidad');
    await expect(page.getByLabel('Tiempo restante')).toContainText('días');
    await expect(page.locator('app-temporada-arte canvas')).toHaveCount(0);
    const calendario = page.getByRole('region', { name: 'Calendario de Adviento' });
    await expect(calendario.getByRole('button')).toHaveCount(24);
    await expect(calendario.getByRole('button', { name: 'Día 7, aún cerrado' })).toBeDisabled();
    await calendario.getByRole('button', { name: 'Día 6', exact: true }).click();
    await expect(calendario.getByText('Explora las capas de una cubierta.')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(vista.width + 1);
    await calendario.getByRole('link').click();
    await expect(page).toHaveURL(/\/proceso$/);
    await expect(page.locator('app-temporada-arte')).toHaveCount(0);
  });
}

test('PWA usa su perfil propio y no sustituye el tema nocturno', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.addInitScript(() => {
    localStorage.setItem('policalum-tema', 'noche');
    const original = matchMedia.bind(window);
    window.matchMedia = consulta => consulta === '(display-mode: standalone)' ? original('all') : original(consulta);
  });
  await page.route(api, route => route.fulfill({ json: {
    ...navidad, tema: { ...navidad.tema, perfiles: { ...navidad.tema.perfiles, PWA: 0 } },
  } }));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'noche');
  await expect(page.locator('app-temporada-aviso')).toHaveCount(0);
});

test('dibuja nieve solo mientras la portada permite movimiento', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }));
  await page.route(api, route => route.fulfill({ json: navidad }));
  await page.goto('/');
  const nieve = page.locator('app-temporada-arte canvas');
  await expect.poll(() => nieve.evaluate((canvas: HTMLCanvasElement) => {
    const contexto = canvas.getContext('2d');
    return !!contexto?.getImageData(0, 0, canvas.width, canvas.height).data.some(valor => valor !== 0);
  })).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(nieve).toHaveCount(0);
  await expect(page.getByLabel('Temporada', { exact: true })).toContainText('Navidad');
});

test('retiene la publicación sin conexión y vuelve al tema estándar al reconectar', async ({ page, context }) => {
  let respuesta: object = navidad;
  await page.route(api, route => route.fulfill({ json: respuesta }));
  await page.goto('/');
  await expect(page.getByLabel('Temporada', { exact: true })).toContainText('Navidad');
  await context.setOffline(true);
  respuesta = estandar;
  await expect(page.getByLabel('Temporada', { exact: true })).toContainText('Navidad');
  await context.setOffline(false);
  await expect(page.locator('app-temporada-aviso')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('retira los efectos y la cuenta al alcanzar el fin del servidor sin recargar', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-12-06T12:00:00Z') });
  let peticiones = 0;
  await page.route(api, route => {
    peticiones++;
    return route.fulfill({ json: peticiones === 1 ? {
      ...navidad, proximoCambio: servidor + 45000,
      tema: { ...navidad.tema, fin: servidor + 45000, cuentaHasta: servidor + 10000 },
    } : estandar });
  });
  await page.goto('/');
  await expect(page.getByLabel('Tiempo restante')).toBeVisible();
  await page.clock.fastForward(12000);
  await expect(page.getByLabel('Tiempo restante')).toHaveCount(0);
  await page.clock.fastForward(38000);
  await expect(page.locator('app-temporada-aviso')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
