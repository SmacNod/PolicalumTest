import { spawnSync } from 'node:child_process';

const required = [
  'E2E_BASE_URL',
  'E2E_API_URL',
  'E2E_ADMIN_EMAIL',
  'E2E_ADMIN_PASSWORD',
  'E2E_OPERATOR_EMAIL',
  'E2E_OPERATOR_PASSWORD',
];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Faltan variables de staging: ${missing.join(', ')}`);
  process.exit(1);
}
if (!process.env.E2E_BASE_URL.startsWith('https://')) {
  console.error('E2E_BASE_URL debe usar HTTPS.');
  process.exit(1);
}

const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const result = spawnSync(command, ['playwright', 'test'], {
  cwd: process.cwd(),
  env: { ...process.env, E2E_REAL_BACKEND: 'true' },
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
