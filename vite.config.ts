//vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: {
    // iPhone y iPad desde iOS 15.4: el CSS y el JS más nuevos se traducen al compilar.
    // Los prefijos salen de la lista "browserslist" de package.json.
    target: ['es2020', 'safari15.4', 'ios15.4', 'chrome96', 'firefox98', 'edge96'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}));
