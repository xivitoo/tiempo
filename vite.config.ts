import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig, type Plugin} from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function normalizeBasePath(rawBase?: string): string {
  const trimmed = (rawBase || '/').trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function buildWebManifest(basePath: string) {
  return {
    id: basePath,
    name: 'Tiempo by XivIoT',
    short_name: 'Tiempo by XivIoT',
    description:
      'Consulta el tiempo actual, evolución por horas, índice UV y previsión de 7 días con modo offline real.',
    start_url: basePath,
    scope: basePath,
    display: 'standalone',
    orientation: 'portrait-primary',
    lang: 'es-ES',
    theme_color: '#000000',
    background_color: '#000000',
    categories: ['weather', 'utilities'],
    icons: [
      {
        src: `${basePath}icons/pwa-192x192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${basePath}icons/pwa-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${basePath}icons/pwa-maskable-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}

function collectDistFiles(dir: string, rootDir: string): string[] {
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  const collected: string[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.')) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collected.push(...collectDistFiles(fullPath, rootDir));
    } else {
      const rel = path.relative(rootDir, fullPath).split(path.sep).join('/');
      if (rel === 'sw.js' || rel === 'manifest.webmanifest') {
        continue;
      }
      if (/\.(html|js|css|png|jpg|jpeg|svg|webp|woff2?|json)$/i.test(rel)) {
        collected.push(rel);
      }
    }
  }

  return collected;
}

function renderServiceWorker(
  swTemplate: string,
  basePath: string,
  precacheUrls: string[],
  buildVersion: string,
): string {
  return swTemplate
    .replace(/__BASE_PATH__/g, basePath)
    .replace(/__PRECACHE_URLS__/g, JSON.stringify(precacheUrls))
    .replace(/__BUILD_VERSION__/g, buildVersion);
}

function tiempoPwaPlugin(basePath: string): Plugin {
  const buildVersion = `v${Date.now()}`;

  return {
    name: 'tiempo-xiviot-pwa',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const reqPath = (req.url || '/').split('?')[0];
        const manifestPaths = new Set([`${basePath}manifest.webmanifest`, '/manifest.webmanifest']);
        const swPaths = new Set([`${basePath}sw.js`, '/sw.js']);

        if (manifestPaths.has(reqPath)) {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(JSON.stringify(buildWebManifest(basePath), null, 2));
          return;
        }

        if (swPaths.has(reqPath)) {
          const swSourcePath = path.resolve(__dirname, 'public/sw.js');
          if (fs.existsSync(swSourcePath)) {
            const template = fs.readFileSync(swSourcePath, 'utf-8');
            const rendered = renderServiceWorker(
              template,
              basePath,
              [
                basePath,
                `${basePath}index.html`,
                `${basePath}manifest.webmanifest`,
                `${basePath}icons/pwa-192x192.png`,
                `${basePath}icons/pwa-512x512.png`,
              ],
              'dev',
            );
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
            res.end(rendered);
            return;
          }
        }

        next();
      });
    },
    closeBundle(error?: Error) {
      if (error) {
        return;
      }
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) {
        return;
      }

      const manifest = buildWebManifest(basePath);
      fs.writeFileSync(
        path.join(distDir, 'manifest.webmanifest'),
        JSON.stringify(manifest, null, 2),
        'utf-8',
      );

      const swSourcePath = path.resolve(__dirname, 'public/sw.js');
      if (fs.existsSync(swSourcePath)) {
        const swTemplate = fs.readFileSync(swSourcePath, 'utf-8');
        const files = collectDistFiles(distDir, distDir);
        const precacheSet = new Set<string>([
          basePath,
          `${basePath}index.html`,
          `${basePath}manifest.webmanifest`,
          ...files.map((file) => `${basePath}${file}`),
        ]);
        const renderedSw = renderServiceWorker(
          swTemplate,
          basePath,
          Array.from(precacheSet),
          buildVersion,
        );
        fs.writeFileSync(path.join(distDir, 'sw.js'), renderedSw, 'utf-8');
      }
    },
  };
}

export default defineConfig(() => {
  const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      tiempoPwaPlugin(basePath),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
