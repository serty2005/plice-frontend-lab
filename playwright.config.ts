import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.LAB_TEST_PORT ?? 4270);
const origin = 'http://127.0.0.1:' + port;
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  use: { baseURL: origin, ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run preview',
    env: { LAB_PORT: String(port) },
    url: origin,
    reuseExistingServer: false,
  },
});
