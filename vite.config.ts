import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/taskpane',
  base: './', // funciona em qualquer subpasta, como as do GitHub Pages
  publicDir: '../../public',
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
    rollupOptions: { input: 'src/taskpane/taskpane.html' },
  },
});
