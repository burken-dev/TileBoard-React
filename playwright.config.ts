import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // CI runners are slower than dev machines; the 5s default expect timeout
  // failed on cold first paint (tiles shell before their title text).
  expect: { timeout: 15_000 },
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command:
      'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://localhost:4173/?config=test',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
