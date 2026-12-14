import { defineConfig, devices } from '@playwright/test';

/**
 * Tests run against scripts/local-server.mjs: the real Pages Functions,
 * bundled with esbuild, over a fresh in-memory SQLite database (standing in
 * for D1) and in-memory file storage (standing in for R2).
 * Port 5500 is often taken by editors' live servers, so the default is 5599.
 */
const PORT = Number(process.env.PVSRV_TEST_PORT) || 5599;
const ADMIN_EMAIL = 'admin@example.test';
const ADMIN_PASSWORD = 'local-test-password-only';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './tests/global-setup.js',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    viewport: { width: 1280, height: 800 },
    headless: true,
  },
  webServer: {
    command: 'npm run build && node scripts/local-server.mjs',
    url: `http://127.0.0.1:${PORT}/api/status`,
    reuseExistingServer: false,
    timeout: 60000,
    env: { PORT: String(PORT), ADMIN_EMAIL, ADMIN_PASSWORD },
  },
  metadata: { ADMIN_EMAIL, ADMIN_PASSWORD },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
