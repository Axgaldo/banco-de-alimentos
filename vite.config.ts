import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// En GitHub Pages el sitio se sirve en /banco-de-alimentos/.
// Se puede cambiar con la variable de entorno VITE_BASE_PATH (p. ej. "/" con dominio propio).
export default defineConfig(({ command }) => ({
  base: command === 'build' ? (process.env.VITE_BASE_PATH || '/banco-de-alimentos/') : '/',
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '0.0.1'),
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}));
