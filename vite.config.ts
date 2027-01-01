import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// En GitHub Pages el sitio se sirve en /banco-de-alimentos/.
// Se puede cambiar con la variable VITE_BASE_PATH del archivo .env (p. ej. "/" con dominio propio).
export default defineConfig(({ command, mode }) => {
  const entorno = loadEnv(mode, process.cwd(), '');
  return {
    base: command === 'build' ? entorno.VITE_BASE_PATH || '/banco-de-alimentos/' : '/',
    plugins: [react()],
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '0.0.1'),
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
