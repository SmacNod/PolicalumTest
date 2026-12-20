import { existsSync, readFileSync } from 'node:fs';

const root = 'dist/sitio/browser';
const index = readFileSync(`${root}/index.html`, 'utf8');
const serviceWorkerConfig = JSON.parse(readFileSync(`${root}/ngsw.json`, 'utf8'));
const manifest = JSON.parse(readFileSync(`${root}/manifest.webmanifest`, 'utf8'));
if (!/http-equiv="Content-Security-Policy"/i.test(index)) {
  throw new Error('Angular did not generate the CSP meta policy.');
}
for (const file of [
  'ngsw-worker.js',
  'ngsw.json',
  'images/hero-mvp.jpg',
  '_redirects',
  '_headers',
  'staticwebapp.config.json',
  '.htaccess',
  'web.config',
]) {
  if (!existsSync(`${root}/${file}`)) throw new Error(`Missing production artifact: ${file}`);
}
if (!serviceWorkerConfig.dataGroups?.some((group) => group.name === 'cms-publico')) {
  throw new Error('PWA does not define a CMS cache policy.');
}
if (!serviceWorkerConfig.dataGroups?.some((group) => group.name === 'catalogo-publico')) {
  throw new Error('PWA does not define a catalog cache policy.');
}
if (manifest.display !== 'standalone' || manifest.start_url !== '/' || manifest.scope !== '/') {
  throw new Error('PWA manifest must provide standalone app scope and start URL.');
}
const iconSizes = new Set(manifest.icons.map((icon) => icon.sizes));
for (const size of ['72x72', '96x96', '192x192', '384x384', '512x512']) {
  if (!iconSizes.has(size)) throw new Error(`PWA manifest is missing the ${size} icon.`);
}
if (serviceWorkerConfig.dataGroups?.some((group) => group.patterns?.some((pattern) => /cotizacion|contacto|chat/.test(pattern)))) {
  throw new Error('Commercial POST/form operations must not be cached by the service worker.');
}
console.log('PASS: immersive SPA, PWA and portable deployment artifacts are complete');
