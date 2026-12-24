import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative Asset-Pfade: so läuft der Build unter jedem Unterpfad, also auch
  // unter https://<name>.github.io/<repo>/ und nicht nur im Wurzelverzeichnis.
  base: './',
  server: {
    port: 5173,
    open: false
  }
});
