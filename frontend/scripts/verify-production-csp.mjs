import { existsSync, readFileSync } from 'node:fs';

const index = readFileSync('dist/poliFront/browser/index.html', 'utf8');
const csp = index.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1];
if (!csp) throw new Error('Angular did not generate an automatic CSP meta policy.');
if (!/script-src[^;]*sha256-/.test(csp)) {
  throw new Error(`The generated CSP does not authorize the inline Angular bootstrap: ${csp}`);
}
if (!/script-src[^;]*(strict-dynamic|https:)/.test(csp)) {
  throw new Error(`The generated CSP does not authorize Angular lazy chunks: ${csp}`);
}
console.log('PASS: Angular generated a hash-based bootstrap CSP');

const portableFiles = [
  '_redirects',
  '_headers',
  'staticwebapp.config.json',
  '.htaccess',
  'web.config',
];
for (const file of portableFiles) {
  if (!existsSync(`dist/poliFront/browser/${file}`)) {
    throw new Error(`Missing portable host configuration: ${file}`);
  }
}

for (const fallback of ['_redirects', 'staticwebapp.config.json', '.htaccess', 'web.config']) {
  const text = readFileSync(`dist/poliFront/browser/${fallback}`, 'utf8');
  if (!text.includes('index.html')) {
    throw new Error(`${fallback} is missing the SPA index.html fallback.`);
  }
}
console.log('PASS: portable static-host fallbacks and headers are present');
