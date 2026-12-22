import { readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFile(resolve(root, path), 'utf8');
const require = createRequire(new URL('../sitio_web/package.json', import.meta.url));
const { chromium } = require('playwright');
const ts = require('typescript');
const erp = process.argv.includes('erp');
const project = erp ? 'frontend' : 'sitio_web';
const name = erp ? 'erp' : 'sitio';
const port = process.argv.find(argument => argument.startsWith('--puerto='))?.slice(9) ?? (erp ? '4320' : '4331');
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) throw Error('Puerto local inválido');
const origin = 'http://127.0.0.1:' + port;
const routePaths = (source) => [...source.matchAll(/path:\s*'([^']*)'/g)].map((match) => match[1]);
const routeSource = await read(project + '/src/app/app.routes.ts');
let views;
let auth;

if (erp) {
  delete process.env.E2E_REAL_BACKEND;
  const testRequire = createRequire(new URL('../frontend/package.json', import.meta.url));
  auth = { exports: {} };
  const helper = await read('frontend/e2e/helpers/auth.ts');
  const compiled = ts.transpileModule(helper, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  new Function('exports', 'require', compiled.outputText)(auth.exports, testRequire);
  const modules = await read('frontend/src/app/module.routes.ts');
  const reports = await read('frontend/src/app/features/reportes/data-access/report-catalog.ts');
  views = [
    ...routePaths(modules).map(path => ({ path: '/' + path })),
    { path: '/modules/gestor-web/temporadas' },
    ...routePaths(routeSource).filter(path => /^(login|continuidad|elegir-sede|asistente|asistencias|cuenta\/perfil|ventas\/pos|error\/)/.test(path)).map(path => ({ path: '/' + path, guest: ['login', 'continuidad'].includes(path) })),
    { path: '/login', id: '/login-temporada', guest: true, action: 'previa-navidad' },
    ...[...reports.matchAll(/\{ id: '([^']+)', name:/g)].map(match => ({ path: '/modules/reportes/' + match[1] })),
    { path: '/inicio', id: '/inicio-operativo', role: 'ROLE_MULTIFUNCIONAL' },
    { path: '/modules/stock', id: '/modules/stock/ajustar', dialogo: ['Ajustar stock', 'Ajuste de stock'] },
    { path: '/modules/stock', id: '/modules/stock/transferir', dialogo: ['Transferir', 'Transferir stock'] },
    { path: '/modules/cotizaciones', id: '/modules/cotizaciones/nueva', dialogo: ['Nueva cotización', 'Nueva cotización'] },
    { path: '/modules/compras', id: '/modules/compras/nueva', dialogo: ['Nueva compra', 'Nueva compra'] },
  ];
} else {
  const products = await read('sitio_web/src/app/core/portal.mock.ts');
  const applications = await read('sitio_web/src/app/pages/aplicacion.component.ts');
  views = [
    ...routePaths(routeSource).filter(path => !path.includes(':') && path !== '**').map(path => ({ path: '/' + path, guest: path === 'cuenta' })),
    ...[...new Set([...products.matchAll(/\bid: '(mock-(?:(?:alv|sol|per|acc)-[^']+|neo))'/g)].map(match => match[1]))].map(id => ({ path: '/catalogo/' + id })),
    ...[...applications.matchAll(/slug: '([^']+)'/g)].map(match => ({ path: '/aplicaciones/' + match[1] })),
    { path: '/404' }, { path: '/cuenta', id: '/cuenta-activa' },
    { path: '/materiales', id: '/materiales-movil', action: 'compact' },
    { path: '/catalogo', id: '/catalogo-movil', action: 'compact' },
    { path: '/servicios', id: '/servicios-movil', action: 'compact' },
    { path: '/materiales', id: '/materiales-filtros', action: 'filters' },
    { path: '/checkout', id: '/checkout-entrega', action: 'delivery' },
    { path: '/checkout', id: '/checkout-pago', action: 'payment' },
    { path: '/proceso', id: '/proceso-3d', action: 'model' },
    { path: '/', id: '/inicio-temporada', action: 'temporada' },
    { path: '/', id: '/inicio-temporada-movil', action: 'temporada-movil' },
    { path: '/', id: '/inicio-vista-previa', action: 'previa-navidad' },
  ];
}

const positions = new Map(views.map((view, index) => [view.id || view.path, index]));
const only = process.argv.find(argument => argument.startsWith('--view='))?.slice(7).split(',');
if (only) views = views.filter(view => only.includes(view.id || view.path));
if (!views.length) throw Error('No hay vistas para exportar');
const previous = only ? JSON.parse((await read('prototipos/mvp-' + name + '.html'))
  .split('type="application/json">')[1].split('</script>')[0]) : null;
const assets = previous?.assets ?? {};
const missing = new Set();
const resourceJobs = new Map();
const mime = {
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon',
  '.gif': 'image/gif', '.mp4': 'video/mp4',
};
const absoluteAsset = /(?:https?:\/\/127\.0\.0\.1:\d+)?\/(?:fonts|images|icons|marca|mascota|videos|media|assets)\/[^"'\s<>,)]+|\/(?:libro-reclamaciones\.png|mascota-policalum\.svg|favicon\.svg)/g;
async function rememberAsset(raw) {
  const url = new URL(raw, origin);
  if (url.origin !== origin) return;
  const path = decodeURIComponent(url.pathname);
  if (resourceJobs.has(path)) return resourceJobs.get(path);
  const type = mime[extname(path)];
  if (!type || type === 'video/mp4') return;
  const job = (async () => {
    const publicRoot = resolve(root, project, 'public');
    const file = resolve(publicRoot, '.' + path);
    if (!file.startsWith(publicRoot + sep)) return;
    let bytes;
    try { bytes = await readFile(file); }
    catch {
      const response = await fetch(url);
      if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
        missing.add(path);
        return;
      }
      bytes = Buffer.from(await response.arrayBuffer());
    }
    assets[path] = 'data:' + type + ';base64,' + bytes.toString('base64');
  })();
  resourceJobs.set(path, job);
  return job;
}

async function session(context, theme, guest, role) {
  const page = await context.newPage();
  if (erp) {
    await auth.exports.mockBackend(page);
    await page.route('**/api/v1/cms/temporadas?*', async route => {
      const calendario = JSON.parse(await read('frontend/e2e/helpers/temporadas-fixture.json'));
      const anio = new URL(route.request().url()).searchParams.get('anio');
      calendario.tramos = [{ evento: calendario.eventos[0], inicio: anio + '-12-01', fin: anio + '-12-26' }];
      await route.fulfill({ json: calendario });
    });
    if (!guest) await auth.exports.loginAs(page, role);
    await page.addInitScript(value => localStorage.setItem('erp-theme', value), theme);
  } else {
    await page.addInitScript(value => localStorage.setItem('policalum-tema', value), theme);
    if (!guest) {
      await page.goto(origin + '/cuenta');
      await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
      const fields = {
        nombre: 'Cliente', apellidos: 'Demostración', email: 'cliente@example.test',
        password: 'Clave1234', 'confirm-password': 'Clave1234', telefono: '999999999',
      };
      for (const [field, value] of Object.entries(fields)) await page.locator('#alta-' + field).fill(value);
      await page.getByRole('button', { name: 'Crear cuenta', exact: true }).last().click();
      await page.getByText('Sesión activa').waitFor();
      await page.evaluate(() => localStorage.setItem('policalum-carrito', JSON.stringify([{
        productoId: 'mock-alv-06', nombre: 'Policarbonato alveolar 6 mm',
        precio: 189, cantidad: 1, unidad: 'plancha',
      }])));
    }
  }
  return page;
}

async function readView(page, view) {
  if (['filters', 'compact', 'temporada-movil'].includes(view.action)) await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: view.action === 'model' ? 'no-preference' : 'reduce' });
  const consulta = view.action === 'previa-navidad' ? '?vista-temporada=navidad' : '';
  await page.goto(origin + view.path + consulta, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => {
    const area = document.querySelector('main') || document.body;
    return [...area.querySelectorAll('h1,h2,h3,h4,legend')]
      .some(element => element.getClientRects().length && element.textContent.trim());
  }, null, { timeout: 20000 });
  if (view.path === '/modules/gestor-web/temporadas') {
    await page.getByRole('heading', { name: 'Calendario', exact: true }).waitFor({ timeout: 20000 });
  }
  if (view.dialogo) {
    const [accion, titulo] = view.dialogo;
    await page.getByRole('button', { name: accion, exact: true }).first().click();
    await page.getByRole('dialog', { name: titulo, exact: true }).waitFor();
  }
  if (view.action === 'filters') {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.mobile-filter-actions button').first().click();
  }
  if (['delivery', 'payment'].includes(view.action)) {
    await page.locator('#checkout-documento').fill('12345678');
    await page.getByRole('button', { name: /Continuar al entrega/i }).click();
    if (view.action === 'payment') await page.getByRole('button', { name: /Continuar al pago/i }).click();
  }
  if (view.action === 'model') {
    await page.getByRole('button', { name: 'Explorar modelo 3D' }).click();
    await page.locator('#proceso-canvas').waitFor();
    await page.locator('.proceso-carga').waitFor({ state: 'hidden' });
    const model = page.locator('#proceso-modelo');
    await model.getByRole('button', { name: /4\. Fijaciones/ }).click();
    await model.getByRole('button', { name: 'Separar capas' }).click();
    await page.waitForTimeout(650);
    const image = await page.locator('#proceso-canvas').screenshot({ type: 'png', timeout: 20000, animations: 'disabled' });
    return readDom(page, 'data:image/png;base64,' + image.toString('base64'));
  }
  await page.waitForTimeout(240);
  const actual = new URL(page.url()).pathname;
  if (actual !== view.path && view.path !== '/continuidad') throw Error('Redirigió a ' + actual);
  return readDom(page);
}

async function capturarVista(page, view) {
  if (!view.action?.startsWith('temporada')) return readView(page, view);
  const temporada = '**/api/v1/public/temporadas*';
  const calendario = JSON.parse(await read('frontend/e2e/helpers/temporadas-fixture.json'));
  const evento = calendario.eventos[0];
  const servidor = Date.parse('2027-12-06T12:00:00Z');
  const responder = route => route.fulfill({ json: {
    version: 'muestra-visual', servidor, proximoCambio: null, secundarios: [],
    tema: { ...evento, cuentaHasta: Date.parse('2027-12-25T05:00:00Z'),
      fin: Date.parse('2027-12-27T05:00:00Z'), diaAdviento: 6 },
  } });
  await page.route(temporada, responder);
  try {
    await readView(page, view);
    await page.getByRole('region', { name: 'Calendario de Adviento' }).waitFor();
    return await readDom(page);
  } finally {
    await page.evaluate(() => localStorage.removeItem('policalum-temporada-v1'));
    await page.unroute(temporada, responder);
  }
}

function readDom(page, modelImage) {
  return page.evaluate((modelImage) => {
    const clone = document.documentElement.cloneNode(true);
    clone.querySelectorAll('script, link, base, meta[http-equiv], iframe').forEach(el => el.remove());
    clone.querySelectorAll('video').forEach(el => {
      el.removeAttribute('src');
      el.removeAttribute('autoplay');
      el.querySelectorAll('source').forEach(source => source.remove());
    });
    const liveCanvases = [...document.querySelectorAll('canvas')];
    clone.querySelectorAll('canvas').forEach((canvas, index) => {
      try {
        const image = document.createElement('img');
        image.src = canvas.id === 'proceso-canvas' && modelImage
          ? modelImage : liveCanvases[index].toDataURL('image/webp');
        image.className = canvas.className;
        image.style.cssText = canvas.style.cssText;
        image.width = canvas.width;
        image.height = canvas.height;
        canvas.replaceWith(image);
      } catch { /* A canvas can require a live WebGL context. */ }
    });
    for (const [index, input] of [...document.querySelectorAll('input')].entries()) {
      const output = clone.querySelectorAll('input')[index];
      if (input.type !== 'password') output.setAttribute('value', input.value);
      output.toggleAttribute('checked', input.checked);
    }
    clone.querySelectorAll('select').forEach((select, index) => {
      const selected = document.querySelectorAll('select')[index].selectedIndex;
      [...select.options].forEach((option, position) => option.toggleAttribute('selected', position === selected));
    });
    const css = [...document.styleSheets].flatMap(sheet => {
      try {
        return [[...sheet.cssRules].map(rule => rule.cssText).join('\n')];
      } catch { return []; }
    });
    clone.querySelectorAll('style').forEach(el => el.remove());
    const main = document.querySelector('main') || document.body;
    const visible = (element) => element.getClientRects().length > 0;
    const labels = selector => [...new Set([...main.querySelectorAll(selector)]
      .filter(visible).map(el => (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 140)).filter(Boolean))];
    const blocks = [...main.querySelectorAll('section, article, aside, form, table, dialog[open]')].filter(visible)
      .map(el => [el.localName, [...el.classList].slice(0, 3).join('.'), el.querySelector('h1,h2,h3,legend,caption')?.innerText?.trim().replace(/\s+/g, ' ')].filter(Boolean).join(' / '));
    const shell = document.querySelector('[data-app-shell]');
    const identidad = shell ? {
      modulo: shell.dataset.module, composicion: shell.dataset.composition,
      vista: main.querySelector('[data-view]')?.getAttribute('data-view'),
      acento: getComputedStyle(shell).getPropertyValue('--workspace-accent').trim(),
    } : null;
    return {
      title: document.title, html: clone.outerHTML.replace(/<!--[\s\S]*?-->/g, ''), css,
      headings: labels('h1,h2,h3,h4,legend'), controls: labels('button, label, summary, th, input, select'),
      blocks: [...new Set(blocks)], theme: document.documentElement.getAttribute('data-tema') || document.documentElement.getAttribute('data-theme'),
      identidad,
    };
  }, modelImage);
}

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const styles = previous?.styles ?? [];
const entries = previous?.entries.filter(entry => !only.some(id =>
  entry.id === id || entry.id.startsWith(id + '/vista-'))) ?? [];
const issues = [];
const themes = erp ? ['light', 'dark'] : ['dia', 'noche'];
const modulosConPestanas = new Set([
  '/ventas/pos', '/modules/cotizaciones', '/modules/preformas', '/modules/devoluciones',
  '/modules/stock', '/modules/kardex', '/modules/finanzas', '/modules/rrhh',
  '/modules/configuracion', '/modules/gestor-web',
]);

function saveSnapshot(snapshot, view, theme) {
  const { css, ...entry } = snapshot;
  entry.styles = css.map(sheet => {
    if (!styles.includes(sheet)) styles.push(sheet);
    return styles.indexOf(sheet);
  });
  entry.id = view.id || view.path;
  entry.path = view.path;
  entry.tab = view.tab;
  entry.grupo = view.grupo;
  entry.internas = view.internas;
  entry.dialogo = view.dialogo;
  entry.mode = theme;
  entries.push(entry);
  for (const raw of (entry.html + css.join('\n')).match(absoluteAsset) || []) rememberAsset(raw);
}

async function capturarGrupo(group, selector, atributo, guardar) {
  const botones = group.locator(selector);
  const items = await botones.evaluateAll((elements, seleccionado) => elements.map(el => ({
    nombre: el.textContent.trim().replace(/\s+/g, ' '),
    activo: el.getAttribute(seleccionado) === 'true',
    inhabilitado: el.disabled,
  })), atributo);
  for (const [indice, item] of items.entries()) {
    if (item.activo || item.inhabilitado) continue;
    const boton = botones.nth(indice);
    await boton.click();
    await boton.and(group.locator(`[${atributo}="true"]`)).waitFor();
    await guardar(item.nombre, indice + 1);
  }
  return items.find(item => item.activo)?.nombre;
}

try {
  await Promise.all(themes.map(async theme => {
    const contexts = [];
    const pages = new Map();
    for (const view of views) {
      const role = view.role ?? 'ROLE_ADMIN';
      const group = view.guest ? 'guest' : role;
      try {
        if (!pages.has(group)) {
          const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
          contexts.push(context);
          await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
          pages.set(group, await session(context, theme, view.guest, role));
        }
        const page = pages.get(group);
        page.setDefaultTimeout(10000);
        page.setDefaultNavigationTimeout(20000);
        await page.setViewportSize({ width: 1440, height: 900 });
        const snapshot = await capturarVista(page, view).catch(error => {
          if (error.name !== 'TimeoutError') throw error;
          return capturarVista(page, view);
        });
        saveSnapshot(snapshot, view, theme);
        if (!erp || view.dialogo) continue;
        const base = entries.at(-1);
        if (modulosConPestanas.has(view.path)) {
          const pestanas = page.locator('main').getByRole('tablist').first();
          await pestanas.waitFor();
          base.grupo = 'pestanas';
          base.tab = await capturarGrupo(pestanas, '[role="tab"]', 'aria-selected', async (tab, indice) => {
            const madre = { ...view, id: `${view.path}/vista-${indice}`, grupo: 'pestanas', tab };
            saveSnapshot(await readDom(page), madre, theme);
            const entrada = entries.at(-1);
            const nested = page.locator('main [data-subviews="marcacion"]');
            if (await nested.count()) {
              const activa = await capturarGrupo(nested, 'button[aria-pressed]', 'aria-pressed', async (nombre, posicion) => {
                saveSnapshot(await readDom(page), {
                  ...madre, id: `${madre.id}/modo-${posicion}`, internas: { marcacion: nombre },
                }, theme);
              });
              entrada.internas = { marcacion: activa };
            }
          });
        } else if (['/modules/notificaciones', '/modules/productos'].includes(view.path)) {
          const grupo = view.path.endsWith('/productos') ? 'catalogo' : 'bandeja';
          const controles = page.locator(`main [data-subviews="${grupo}"]`);
          if (await controles.count()) {
            base.grupo = grupo;
            base.tab = await capturarGrupo(controles, 'button[aria-pressed]', 'aria-pressed', async (tab, indice) => {
              saveSnapshot(await readDom(page), { ...view, id: `${view.path}/vista-${indice}`, grupo, tab }, theme);
            });
          }
        }
      } catch (error) {
        issues.push((view.id || view.path) + ' / ' + theme + ' ' + error.message.split('\n')[0]);
      }
    }
    console.log(project, theme, entries.length, 'capturas acumuladas');
    await Promise.all(contexts.map(context => context.close()));
  }));
  await Promise.all(resourceJobs.values());
} finally {
  await browser.close();
}

const place = entry => positions.get(entry.id) ?? (positions.get(entry.path) ?? positions.size) + .5;
entries.sort((a, b) => themes.indexOf(a.mode) - themes.indexOf(b.mode) || place(a) - place(b));
for (const view of views) {
  const id = view.id || view.path;
  for (const theme of themes) {
    if (!entries.some(entry => entry.id === id && entry.mode === theme)) {
      issues.push(`Falta ${id} en ${theme}`);
    }
  }
}
if (issues.length) throw Error('Captura incompleta: ' + issues.join(' | '));
const data = JSON.stringify({ entries, styles, assets }).replace(/</g, '\\u003c');
const pageTitle = erp ? 'Policalum ERP' : 'Policalum sitio web';
const viewer = await read('prototipos/visor.js');
const output = `<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${pageTitle}</title>
<style>
  html{color-scheme:light;--panel:#fff;--text:#14252d;--line:#9aaeb7;--link:#13566d}
  html:is([data-viewer-theme="dark"],[data-viewer-theme="noche"]){color-scheme:dark;--panel:#18242e;--text:#edf6fb;--line:#708997;--link:#9fe7ed}
  body{margin:0;font:1rem system-ui;color:var(--text)}
  iframe{position:fixed;inset:0;width:100%;height:100%;border:0}
  nav{position:fixed;z-index:1;right:.5rem;bottom:.5rem;padding:.3rem .5rem;background:var(--panel);border:1px solid var(--line);border-radius:.5rem;max-width:calc(100vw - 1rem);box-sizing:border-box}
  details[open]{width:min(24rem,calc(100vw - 2.1rem));max-height:68vh;overflow:auto;padding:.3rem}
  summary,button{cursor:pointer;min-height:2.75rem}
  summary{align-content:center}
  label{display:grid;gap:.3rem;margin-block:.6rem}
  input{min-width:0;min-height:2.5rem;box-sizing:border-box}
  a{display:block;padding:.65rem .25rem;color:var(--link);overflow-wrap:anywhere}
</style>
<iframe title="${pageTitle}" sandbox="allow-same-origin allow-forms"></iframe>
<nav aria-label="Índice de la réplica"><details><summary>Índice de vistas</summary><p>Capturas de la aplicación local con datos de prueba.</p><button type="button" id="theme">Cambiar tema</button><label>Buscar una vista <input id="route-search" type="search"></label><div id="routes"></div></details></nav>
<script id="data" type="application/json">${data}</script><script>${viewer}</script></html>`;
const htmlPath = resolve(root, 'prototipos/mvp-' + name + '.html');
const temporaryHtml = htmlPath + '.' + process.pid + '.tmp';
await writeFile(temporaryHtml, output);
for (let intento = 0; ; intento++) {
  try {
    await rename(temporaryHtml, htmlPath);
    break;
  } catch (error) {
    if (intento >= 4 || !['EPERM', 'EBUSY'].includes(error.code)) throw error;
    await esperar(250 * (intento + 1));
  }
}
const description = entries.filter(entry => entry.mode === themes[0]).map(entry => [
  entry.id + '  |  ' + entry.title,
  ...(entry.identidad ? ['Tratamiento visual — ' + [entry.identidad.modulo, entry.identidad.composicion,
    entry.dialogo?.[1] || entry.internas?.marcacion || entry.tab || entry.identidad.vista, entry.identidad.acento].filter(Boolean).join(' · ')] : []),
  'Encabezados y secciones visibles — ' + (entry.headings.join(' · ') || 'Sin encabezado visible.'),
  'Composición y piezas renderizadas — ' + (entry.blocks.join(' · ') || 'Consultar la captura de la ruta.'),
  'Controles, etiquetas y columnas visibles — ' + (entry.controls.join(' · ') || 'Sin controles en el área principal.'),
].join('\n'));
const docPath = project + '.txt';
const marker = 'ANEXO DE VISTAS RENDERIZADAS';
const prior = (await read(docPath)).split('\n' + marker)[0].trimEnd();
await writeFile(resolve(root, docPath), prior + '\n\n' + marker + '\n============================\n\n'
  + 'Inventario generado a partir del DOM visible en el entorno local de prueba.\n'
  + 'Prototipo HTML con los estilos y recursos de las propias vistas.\n\n'
  + description.join('\n\n') + '\n\n'
  + 'Variantes capturadas: ' + entries.length + '\n'
  + 'Rutas o estados sin captura: ' + (issues.join(' | ') || 'ninguno en el manifiesto') + '\n');
console.log({ project, entries: entries.length, assets: Object.keys(assets).length, issues, missing: [...missing] });
