import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const VALID_JS_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function sanitizeProcessViteEnv() {
  for (const key of Object.keys(process.env)) {
    if (!key.startsWith('VITE_') || VALID_JS_IDENTIFIER.test(key)) continue;
    const rawValue = process.env[key];
    const sanitizedKey = key
      .trim()
      .replace(/[^A-Za-z0-9_$]+$/g, '')
      .replace(/[^A-Za-z0-9_$]/g, '_');
    if (
      sanitizedKey &&
      VALID_JS_IDENTIFIER.test(sanitizedKey) &&
      !(sanitizedKey in process.env) &&
      rawValue !== undefined
    ) {
      process.env[sanitizedKey] = rawValue;
    }
    delete process.env[key];
  }
}

export default defineConfig(() => {
  sanitizeProcessViteEnv();
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        devOptions: {
          enabled: false,
        },
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'TheIntelShield.mq5',
          'TheIntelShield.mq4',
        ],
        manifest: {
          name: 'The Intel — Macro News & Behavioral Control',
          short_name: 'The Intel',
          description:
            'Institutional macro news event terminal, live cross-asset telemetry, and behavioral execution guard for traders.',
          theme_color: '#07090E',
          background_color: '#07090E',
          display: 'standalone',
          orientation: 'portrait-primary',
          scope: '/',
          start_url: '/',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: 'icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: ({ url }) =>
                url.pathname.startsWith('/api/') &&
                (url.searchParams.get('force') === 'true' || url.searchParams.has('_t')),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^\/api\/(macro-terminal-feed|historical-ohlcv|bls-latest-feed|market-sentiment|live-market-prices)/,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'intel-api-telemetry',
                networkTimeoutSeconds: 12,
                expiration: {
                  maxEntries: 32,
                  maxAgeSeconds: 60 * 15,
                },
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: false,
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: null,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('firebase')) return 'vendor-firebase';
              if (id.includes('d3')) return 'vendor-d3';
              if (id.includes('lucide-react') || id.includes('motion')) return 'vendor-ui';
              if (id.includes('react-dom') || id.includes('/react/')) return 'vendor-react';
            }
          },
        },
      },
    },
  };
});
