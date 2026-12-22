import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5187 },
  build: {
    // The release check needs the chunks loaded on demand as well as the entry point.
    manifest: true,
    // The railway can change without invalidating the cached engine modules.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.core.js')) return 'three-core';
          if (id.includes('/three/build/three.module.js') || id.includes('/three/examples/jsm/'))
            return 'three-webgl';
        },
      },
    },
  },
});
