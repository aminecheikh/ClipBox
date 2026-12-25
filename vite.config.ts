import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    target: ['safari15.4', 'chrome100', 'firefox100'],
    // The page rules in public/_headers refuse files packed into the code.
    assetsInlineLimit: 0,
  },
});
