import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// プレビュー専用テスト(*.preview.test.*)は vitest.preview.config.ts で実行するため、既定の実行から除外する
// .claude 配下(作業用 worktree 等)のテストは本リポジトリの検査対象ではないため、あわせて除外する
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      exclude: [
        ...configDefaults.exclude,
        '**/*.preview.test.{ts,tsx}',
        '.claude/**'
      ]
    }
  })
);
