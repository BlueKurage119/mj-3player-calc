import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// プレビュー専用テスト(*.preview.test.*)は vitest.preview.config.ts で実行するため、既定の実行から除外する
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      exclude: [...configDefaults.exclude, '**/*.preview.test.{ts,tsx}']
    }
  })
);
