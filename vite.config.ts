import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'test')
    throw new Error(
      'Test-mode builds cannot be published. Use normal production build.',
    );
  return {
    cacheDir: `node_modules/.vite-${mode}`,
    plugins: [react()],
    server: {
      warmup: { clientFiles: ['./src/main.tsx', './src/ai/mockProvider.ts'] },
      watch: { ignored: ['**/.local/**'] },
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem,key,p12,pfx,cer,der}',
          '.npmrc',
          '.yarnrc.yml',
          '**/.git/**',
          '**/.local/**',
        ],
      },
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    },
    build: { sourcemap: false },
  };
});
