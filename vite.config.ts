import { existsSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const srcDir = fileURLToPath(new URL('./src', import.meta.url));
const testsDir = fileURLToPath(new URL('./tests', import.meta.url));

function resolveClientOverride(clientId: string): string {
  const overrideEntry = `${srcDir}/client/overrides/${clientId}/index.ts`;
  if (clientId !== 'default' && !existsSync(overrideEntry)) {
    throw new Error(
      `VITE_CLIENT_ID="${clientId}" has no override at src/client/overrides/${clientId}/index.ts`,
    );
  }
  return clientId === 'default' ? `${srcDir}/client/default/noOverride.ts` : overrideEntry;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const clientId = env.VITE_CLIENT_ID ?? 'default';

  // Guard: a production bundle must never be built against a placeholder/local API URL.
  if (mode === 'production' && /domain\.com|localhost|127\.0\.0\.1/i.test(env.VITE_API_BASE_URL ?? '')) {
    throw new Error(
      `Production build blocked: VITE_API_BASE_URL is "${env.VITE_API_BASE_URL}". Check .env.production and any VITE_API_BASE_URL variable set in your shell.`,
    );
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@client-override': resolveClientOverride(clientId),
        '@tests': testsDir,
        '@': srcDir,
      },
    },
    server: { 
      port: 5175,
      strictPort: true,
      watch: {
        ignored: ["**/.vs/**"]
      },
      proxy: {
        "/api": { target: "http://127.0.0.1:5112", changeOrigin: true },
        "/health": { target: "http://127.0.0.1:5112", changeOrigin: true }
      }
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-router',
        '@tanstack/react-query',
        '@tanstack/react-table',
        'lucide-react',
        'recharts',
        'axios',
        'sonner',
      ],
    },
    build: { sourcemap: mode !== 'production' },
    test: {
      environment: 'jsdom',
      setupFiles: ['./tests/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/components/ui/**', 'src/mocks/**', 'src/**/*.test.{ts,tsx}', 'src/main.tsx'],
      },
    },
  };
});
