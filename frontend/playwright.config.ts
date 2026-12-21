import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const externalBaseUrl = process.env['E2E_BASE_URL'];
const baseURL = externalBaseUrl ?? 'http://127.0.0.1:4200';
const windowsChrome = process.platform === 'win32'
  ? join(homedir(), 'AppData', 'Local', 'ms-playwright', 'chromium-1260', 'chrome-win64', 'chrome.exe')
  : '';
const chromeExecutable = windowsChrome && existsSync(windowsChrome) ? windowsChrome : undefined;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  timeout: 60_000,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: 2,
  reporter: process.env['CI']
    ? [['line'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    launchOptions: chromeExecutable ? { executablePath: chromeExecutable } : undefined,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'firefox-desktop',
      testMatch: /browser-compat\.spec\.ts/,
      use: { ...devices['Desktop Firefox'] },
    },
    ...((process.platform === 'win32' && !process.env['CI']) ? [] : [{
      name: 'webkit-mobile',
      testMatch: /browser-compat\.spec\.ts/,
      use: { ...devices['iPhone 15'] },
    }]),
  ],
  webServer: externalBaseUrl ? undefined : {
    command: 'npm start -- --host 127.0.0.1 --port 4200',
    url: 'http://127.0.0.1:4200',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
