import { defineConfig } from 'vite';
import { box } from './tools/box.mjs';

export default defineConfig({
  base: './',
  plugins: [box()],
  server: {
    host: '127.0.0.1',
    port: 5187,
    // Ask AI in Build starts at the connector, "pnpm connector". The live site has both at one address.
    proxy: { '/connect': { target: 'http://127.0.0.1:5188' } },
  },
  // Pages load these on demand. Preparing one late would make Vite reload the page.
  optimizeDeps: {
    include: [
      '@ui-sdk/web/dialog',
      '@ui-sdk/web/menu',
      '@ui-sdk/web/popover',
      '@ui-sdk/web/select',
      '@ui-sdk/web/slider',
      'posthog-js/dist/module.slim.no-external',
      'three',
      'three/addons/controls/OrbitControls.js',
      'three/addons/geometries/RoundedBoxGeometry.js',
      'three/addons/utils/BufferGeometryUtils.js',
    ],
  },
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
          if (id.includes('/posthog-js/')) return 'posthog';
        },
      },
    },
  },
});
