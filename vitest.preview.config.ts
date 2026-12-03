import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// プレビュービルドと同じく __IS_PREVIEW__ を true に置き換え、プレビュー専用テストだけを実行する
export default mergeConfig(
  viteConfig,
  defineConfig({
    define: { __IS_PREVIEW__: 'true' },
    test: {
      include: ['**/*.preview.test.{ts,tsx}'],
      // .claude/worktrees 配下の別作業ツリーのテストを拾わない(vitest.config.ts と同じ理由)
      exclude: [...configDefaults.exclude, '.claude/**']
    }
  })
);
