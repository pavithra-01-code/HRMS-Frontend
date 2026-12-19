import { defineConfig, devices } from '@playwright/test';
/** Dedicated port so E2E never attaches to (or collides with) a developer's `npm run dev`. */
const PORT = 5180;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
/**
 * E2E runs against the dev server with the mock API (VITE_API_MOCKING=true in .env.development).
 * Point E2E_BASE_URL at a deployed environment to run against a real backend.
 */
export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 2 : 0,
    reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
    // A cold dev server transforms every module on first load; parallel tabs can exceed the 5s default.
    expect: { timeout: 15_000 },
    use: {
        baseURL,
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: process.env.E2E_BASE_URL
        ? undefined
        : {
            command: `npm run dev -- --port ${PORT} --strictPort`,
            url: baseURL,
            reuseExistingServer: !process.env.CI,
            timeout: 120_000,
        },
});
