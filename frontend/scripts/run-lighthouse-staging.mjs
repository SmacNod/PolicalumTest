import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const url = process.env['E2E_BASE_URL'];
if (!url || !url.startsWith('https://')) {
  console.error('Define E2E_BASE_URL con una URL HTTPS de staging.');
  process.exit(1);
}

mkdirSync('.lighthouseci', { recursive: true });
const config = '.lighthouseci/staging-config.json';
writeFileSync(config, JSON.stringify({
  ci: {
    collect: {
      url: [url],
      numberOfRuns: 3,
      settings: {
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      },
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.70 }],
        'categories:accessibility': ['error', { minScore: 0.90 }],
        'categories:best-practices': ['warn', { minScore: 0.90 }],
        'categories:seo': ['warn', { minScore: 0.90 }],
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: '.lighthouseci/staging',
    },
  },
}, null, 2));

const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const result = spawnSync(command, ['lhci', 'autorun', '--config', config], {
  cwd: process.cwd(),
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
