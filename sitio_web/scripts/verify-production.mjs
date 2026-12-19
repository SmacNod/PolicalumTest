import { existsSync, readFileSync } from 'node:fs';

const root = 'dist/sitio/browser';
const index = readFileSync(`${root}/index.html`, 'utf8');
const serviceWorkerConfig = JSON.parse(readFileSync(`${root}/ngsw.json`, 'utf8'));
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
if (serviceWorkerConfig.dataGroups?.some((group) => group.patterns?.some((pattern) => /cotizacion|contacto|chat/.test(pattern)))) {
  throw new Error('Commercial POST/form operations must not be cached by the service worker.');
}
console.log('PASS: immersive SPA, PWA and portable deployment artifacts are complete');
