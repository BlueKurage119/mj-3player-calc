import { setTimeout as nodeSetTimeout } from 'node:timers';
import { afterEach } from 'vitest';

// 各テストの後にマクロタスクを挟み、ワーカーと本体の RPC の応答を処理させる(Issue #146)。
// setImmediate 1回では、同期計算が長いテストが続くと vitest の RPC の期限(60 秒)を超えた。
// fake timers や happy-dom の差し替えを受けないよう、globalThis ではなく node:timers の関数を使う
const YIELD_MS = 20;

afterEach(
  () =>
    new Promise<void>(resolve => {
      nodeSetTimeout(resolve, YIELD_MS);
    })
);
