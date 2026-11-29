import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// プレビュービルドと同じく __IS_PREVIEW__ を true に置き換え、プレビュー専用テストだけを実行する
export default mergeConfig(
  viteConfig,
  defineConfig({
    define: { __IS_PREVIEW__: 'true' },
    test: { include: ['**/*.preview.test.{ts,tsx}'] }
  })
);
