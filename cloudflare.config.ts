import { defineConfig } from 'cf/config';

// Each host has its own static deployment. Only the apex serves the application.
export default defineConfig(({ mode }) => {
  if (mode && mode !== 'production' && mode !== 'www') throw new Error('Unknown deployment mode');
  const redirect = mode === 'www';
  return {
    worker: {
      name: redirect ? 'layoutyard-www' : 'layoutyard',
      compatibilityDate: '2026-12-20',
      domains: [redirect ? 'www.layoutyard.com' : 'layoutyard.com'],
      workersDev: false,
      previewUrls: false,
      // The app uses query strings. Missing files must return a real 404.
      assets: { notFoundHandling: 'none' },
      observability: {
        enabled: true,
        redactQueryString: true,
        headSamplingRate: 0.1,
        traces: { enabled: true, headSamplingRate: 0.1 },
      },
    },
  };
});
