import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const windowsChrome = process.platform === 'win32'
  ? join(homedir(), 'AppData', 'Local', 'ms-playwright', 'chromium-1260', 'chrome-win64', 'chrome.exe')
  : '';
const executablePath = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE']
  || (windowsChrome && existsSync(windowsChrome) ? windowsChrome : undefined);
const externalBaseUrl = process.env['E2E_BASE_URL'];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: externalBaseUrl ?? 'http://127.0.0.1:4301',
    launchOptions: executablePath ? { executablePath } : undefined,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: externalBaseUrl ? undefined : {
    command: 'npm start -- --configuration development --host 127.0.0.1 --port 4301',
    url: 'http://127.0.0.1:4301',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
