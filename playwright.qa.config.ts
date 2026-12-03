import { defineConfig, devices } from '@playwright/test';

// Full QA pass (docs/qa/prompt.md). Not part of `npm run test:e2e`.
//   QA_URL     — app with AI disabled (deterministic answers). Default: local prod build on :3400.
//   QA_AI_URL  — app with real AI keys. Default: local prod build on :3401.
// Start them with:  THRIVEPAL_DISABLE_AI=1 npx next start -p 3400   and   npx next start -p 3401
// Tests tagged @xb also run on Firefox, WebKit and mobile; everything else runs on desktop Chromium.
const FIX = `${process.cwd()}/tests/qa/fixtures`;
const chromeMedia = [
  '--use-fake-ui-for-media-stream',
  '--use-fake-device-for-media-stream',
  `--use-file-for-fake-video-capture=${FIX}/camera.y4m`,
  `--use-file-for-fake-audio-capture=${FIX}/en.wav`,
];

export default defineConfig({
  testDir: 'tests/qa',
  testMatch: /.*\.spec\.ts/,
  globalSetup: './tests/e2e/setup.ts',
  globalTeardown: './tests/e2e/teardown.ts',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 4,
  retries: 0,
  outputDir: 'qa-results/artifacts',
  reporter: [['list'], ['json', { outputFile: 'qa-results/results.json' }]],
  use: {
    baseURL: process.env.QA_URL ?? 'http://localhost:3400',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions: { args: chromeMedia }, permissions: ['camera', 'microphone'] } },
    { name: 'mobile-chromium', grep: /@xb/, use: { ...devices['Pixel 7'] } },
    // Playwright's Firefox build fails to launch on this macOS ("Could not find profile folder"); kept for other machines.
    { name: 'firefox', grep: /@xb/, use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 800 } } },
    { name: 'chrome', grep: /@xb/, use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1280, height: 800 } } },
    { name: 'webkit', grep: /@xb/, use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile-webkit', grep: /@xb/, use: { ...devices['iPhone 13'] } },
  ],
});
