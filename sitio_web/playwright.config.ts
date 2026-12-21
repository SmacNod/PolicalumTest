import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const windowsChrome = process.platform === 'win32'
  ? join(homedir(), 'AppData', 'Local', 'ms-playwright', 'chromium-1260', 'chrome-win64', 'chrome.exe')
  : '';
const executablePath = windowsChrome && existsSync(windowsChrome) ? windowsChrome : undefined;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: 'http://127.0.0.1:4202',
    launchOptions: executablePath ? { executablePath } : undefined,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm start -- --host 127.0.0.1 --port 4202',
    url: 'http://127.0.0.1:4202',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
