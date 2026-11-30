// 計算の実行状態を管理する(React に依存しない。フックは use-engine-run.ts)
import type { EngineClient } from '../../engine/client';
import type { CandidateStat, EngineRequest } from '../../engine/types';

export type EngineFailReason = 'out-of-range' | 'not-applicable' | 'error';

export type EngineRunState =
  | { status: 'idle' }
  | { status: 'running'; startedAt: number; elapsedMs: number }
  | {
      status: 'done';
      candidates: CandidateStat[];
      elapsedMs: number;
      key: string;
    }
  | {
      /** 5秒以上待った計算の完了直後。チェックを見せている間(結果はまだ出さない) */
      status: 'checking';
      candidates: CandidateStat[];
      elapsedMs: number;
      key: string;
      /** 利用者が待った時間(now() - startedAt)。経過時間の最終値として表示する */
      waitedMs: number;
    }
  | { status: 'failed'; reason: EngineFailReason; key: string };

/** この時間以上待った計算の完了時だけ、チェックを見せる(Q1。M3 の Long = Over 5s) */
export const CHECK_MIN_WAIT_MS = 5000;

export const IDLE_STATE: EngineRunState = { status: 'idle' };

/** 現在の key と一致しない結果・チェック中・失敗は捨てて未計算として扱う */
export const visibleRunState = (
  state: EngineRunState,
  key: string
): EngineRunState =>
  (state.status === 'done' ||
    state.status === 'checking' ||
    state.status === 'failed') &&
  state.key !== key
    ? IDLE_STATE
    : state;

const toDone = (
  checking: Extract<EngineRunState, { status: 'checking' }>
): Extract<EngineRunState, { status: 'done' }> => ({
  status: 'done',
  candidates: checking.candidates,
  elapsedMs: checking.elapsedMs,
  key: checking.key
});

/* ---- 直近1件の結果(画面を離れて戻ったとき、同じ入力・条件なら再表示する) ---- */

export interface EngineCache {
  get: (key: string) => Extract<EngineRunState, { status: 'done' }> | null;
  set: (state: Extract<EngineRunState, { status: 'done' }>) => void;
  clear: () => void;
}

export const createEngineCache = (): EngineCache => {
  let last: Extract<EngineRunState, { status: 'done' }> | null = null;
  return {
    get: key => (last !== null && last.key === key ? last : null),
    set: state => {
      last = state;
    },
    clear: () => {
      last = null;
    }
  };
};

/** 画面を離れても保持する直近1件(モジュール内変数) */
export const defaultEngineCache: EngineCache = createEngineCache();

/* ---- 実行の制御 ---- */

export interface EngineRunnerOptions {
  /** client は初回の実行時に生成する(画面を開いただけでは Worker を作らない) */
  createClient: () => EngineClient;
  cache?: EngineCache;
  /** 初期状態(再訪時に直近の結果を表示するとき)。既定は idle */
  initial?: EngineRunState | undefined;
  now?: () => number;
  setIntervalFn?: (fn: () => void, ms: number) => unknown;
  clearIntervalFn?: (handle: unknown) => void;
}

export interface EngineRunner {
  getState: () => EngineRunState;
  subscribe: (listener: () => void) => () => void;
  run: (req: EngineRequest, key: string) => void;
  /** 実行中の要求を取り消して idle に戻す */
  cancel: () => void;
  /** checking を done に進める(チェックの表示が終わったとき)。checking 以外では何もしない */
  finishCheck: () => void;
  /** 取り消して Worker を破棄する(画面を離れるとき)。破棄後も run で再開できる */
  dispose: () => void;
  /**
   * 表示上 idle(visibleRunState が idle)で、cache に key と一致する結果があれば復元する。
   * running 中は何もしない
   */
  restore: (key: string) => void;
}

const TICK_MS = 1000;

export const createEngineRunner = (opts: EngineRunnerOptions): EngineRunner => {
  const cache = opts.cache ?? defaultEngineCache;
  const now = opts.now ?? (() => Date.now());
  const setIntervalFn = opts.setIntervalFn ?? ((fn, ms) => setInterval(fn, ms));
  const clearIntervalFn =
    opts.clearIntervalFn ??
    (h => clearInterval(h as ReturnType<typeof setInterval>));

  let client: EngineClient | null = null;
  let state: EngineRunState = opts.initial ?? IDLE_STATE;
  let token = 0;
  let timer: unknown = null;
  const listeners = new Set<() => void>();

  const emit = (next: EngineRunState) => {
    state = next;
    for (const l of [...listeners]) l();
  };
  const stopTimer = () => {
    if (timer !== null) {
      clearIntervalFn(timer);
      timer = null;
    }
  };

  const cancelRun = () => {
    token++;
    stopTimer();
    client?.dispose();
  };

  return {
    getState: () => state,
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    run: (req, key) => {
      cancelRun();
      const mine = token;
      const startedAt = now();
      client ??= opts.createClient();
      emit({ status: 'running', startedAt, elapsedMs: 0 });
      timer = setIntervalFn(() => {
        if (token !== mine || state.status !== 'running') return;
        emit({ ...state, elapsedMs: now() - startedAt });
      }, TICK_MS);
      client
        .requestEngine(req)
        .then(res => {
          if (token !== mine) return;
          stopTimer();
          if (res.type === 'ok') {
            const waitedMs = now() - startedAt;
            const done = {
              status: 'done' as const,
              candidates: res.candidates,
              elapsedMs: res.elapsedMs,
              key
            };
            cache.set(done);
            emit(
              waitedMs >= CHECK_MIN_WAIT_MS
                ? { ...done, status: 'checking', waitedMs }
                : done
            );
          } else if (res.type === 'error') {
            // 'cancelled' は取り消しの結果なのでエラーとして表示しない(未実行に戻す)
            emit(
              res.message === 'cancelled'
                ? IDLE_STATE
                : { status: 'failed', reason: 'error', key }
            );
          } else {
            emit({ status: 'failed', reason: res.type, key });
          }
        })
        .catch(() => {
          if (token !== mine) return;
          stopTimer();
          emit({ status: 'failed', reason: 'error', key });
        });
    },
    cancel: () => {
      if (state.status !== 'running') return;
      cancelRun();
      emit(IDLE_STATE);
    },
    finishCheck: () => {
      if (state.status !== 'checking') return;
      emit(toDone(state));
    },
    dispose: () => {
      cancelRun();
      client = null;
      if (state.status === 'running') state = IDLE_STATE;
      else if (state.status === 'checking') state = toDone(state);
    },
    restore: key => {
      if (state.status === 'running') return;
      if (state.status === 'checking' && state.key !== key) {
        emit(cache.get(key) ?? toDone(state));
        return;
      }
      if (visibleRunState(state, key).status !== 'idle') return;
      const cached = cache.get(key);
      if (cached !== null) emit(cached);
    }
  };
};
