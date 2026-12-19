import { readFileSync } from 'node:fs';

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
