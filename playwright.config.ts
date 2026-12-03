import { defineConfig, devices } from '@playwright/test';

// E2E runs against the production build with every AI provider disabled (fallback paths).
export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/setup.ts',
  globalTeardown: './tests/e2e/teardown.ts',
  timeout: 45_000,
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:3200', ...devices['Pixel 7'], reducedMotion: 'no-preference' },
  webServer: {
    command: 'npx next start -p 3200',
    port: 3200,
    reuseExistingServer: false,
    env: { THRIVEPAL_DISABLE_AI: '1' },
  },
});
