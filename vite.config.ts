/// <reference types="vitest/config" />
import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react-swc';
import type { Plugin, UserConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import wasm from 'vite-plugin-wasm';
import {
  type ResolvedBuildConfig,
  resolveBuildConfig
} from './scripts/build-config.ts';
import {
  type StatusBarColors,
  injectStatusBarColors,
  readStatusBarColors
} from './scripts/theme-colors.ts';

const buildConfig = resolveBuildConfig(process.env);
const tokensCssPath = path.resolve(
  import.meta.dirname,
  'src/ui/theme/tokens.css'
);
const tokensCss = fs.readFileSync(tokensCssPath, 'utf-8');
const statusBarColors = readStatusBarColors(
  tokensCss,
  buildConfig.statusBarColorRole
);
// manifest は1値のみで動的変更できないため、ステータスバー色の役割のダーク値を採る(Issue #158)
const manifestThemeColor = statusBarColors.dark;
const appVersion: string = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf-8')
).version;

function injectThemeColorPlugin(
  colors: StatusBarColors,
  config: ResolvedBuildConfig
): Plugin {
  return {
    name: 'inject-theme-color',
    transformIndexHtml(html) {
      let transformed = injectStatusBarColors(html, colors);
      if (config.isPreview) {
        const htmlTag = '<html lang="ja">';
        if (!transformed.includes(htmlTag)) {
          throw new Error('index.html に <html lang="ja"> が見つかりません。');
        }
        transformed = transformed.replace(
          htmlTag,
          '<html lang="ja" data-app-env="preview">'
        );

        const headCloseTag = '</head>';
        if (!transformed.includes(headCloseTag)) {
          throw new Error('index.html に </head> が見つかりません。');
        }
        transformed = transformed.replace(
          headCloseTag,
          `  <style>:root{--preview-os-quaternary:${colors.light}}:root[data-os-theme="dark"]{--preview-os-quaternary:${colors.dark}}</style>\n  </head>`
        );
      }
      return transformed;
    }
  };
}

export default {
  base: buildConfig.base,
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
    __IS_PREVIEW__: JSON.stringify(buildConfig.isPreview),
    __SHARE_URL__: JSON.stringify(buildConfig.shareUrl)
  },
  plugins: [
    react(),
    wasm(),
    injectThemeColorPlugin(statusBarColors, buildConfig),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: '三麻点数計算機',
        short_name: '三麻計算機',
        description:
          '三人麻雀の点数計算機。和了形・聴牌形の役と打点、向聴数と何切るを表示する',
        lang: 'ja',
        start_url: buildConfig.base,
        scope: buildConfig.base,
        display: 'standalone',
        theme_color: manifestThemeColor,
        background_color: manifestThemeColor,
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        skipWaiting: false,
        clientsClaim: false,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,wasm,svg,png}'],
        globIgnores: ['**/node_modules/**/*', '**/dark-*.svg'],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /\/assets\/dark-[^/]*\.svg$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'tiles-dark',
              expiration: { maxEntries: 64 },
              cacheableResponse: { statuses: [200] }
            }
          }
        ],
        ...(buildConfig.isPreview
          ? { navigateFallbackDenylist: [/^\/robots\.txt$/] }
          : {})
      }
    })
  ],
  build: {
    // top-level await
    target: ['chrome89', 'edge89', 'firefox89', 'safari15', 'es2022']
  },
  worker: {
    format: 'es',
    plugins: () => [wasm()]
  },
  // vitest の全体設定。vitest.config.ts・vitest.preview.config.ts が mergeConfig でこれを引き継ぐ(Issue #146)
  test: {
    setupFiles: ['./src/test/yield-after-each.ts']
  }
} satisfies UserConfig;
