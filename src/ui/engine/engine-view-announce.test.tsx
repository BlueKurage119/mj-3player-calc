// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_RULE } from '../../core/rule';
import type { CandidateStat, TurnStat } from '../../engine/types';
import { EngineView, type EngineViewProps } from './EngineView';
import { CHART_TURNS } from './chart-series';

// happy-dom 21.x は HTMLElement.prototype.attachInternals 未実装のため、
// Material Web (@material/web) の form-associated 要素がマウント時に呼ぶ最小シムを定義する
if (
  typeof HTMLElement !== 'undefined' &&
  typeof HTMLElement.prototype.attachInternals !== 'function'
) {
  HTMLElement.prototype.attachInternals = function (): ElementInternals {
    return {
      form: null,
      labels: [] as unknown as NodeList,
      shadowRoot: this.shadowRoot,
      states: new Set() as unknown as CustomStateSet,
      validationMessage: '',
      validity: {} as ValidityState,
      willValidate: true,
      checkValidity: () => true,
      reportValidity: () => true,
      setFormValue: () => {},
      setValidity: () => {}
    } as unknown as ElementInternals;
  };
}

const noop = () => {};
const TABLE = { round: 'east', seat: 'east', continue: 0, deposit: 0 } as const;

const sampleCand: CandidateStat = {
  discard: null,
  shanten: 1,
  tenpai: 0.5,
  win: 0.25,
  ev: 1000,
  perTurn: Array.from(
    { length: CHART_TURNS },
    (_, i): TurnStat => ({
      draw: i + 1,
      tenpai: 0.5,
      win: 0.25,
      ev: 1000
    })
  ),
  acceptance: []
};

const baseView = (run: EngineViewProps['run']): EngineViewProps => ({
  onBack: noop,
  onOpenHelp: noop,
  hand: [{ type: 'z', n: 1 }],
  melds: [],
  premise: { table: TABLE, dora: [], nuki: 0, rule: DEFAULT_RULE },
  available: true,
  methodChoice: true,
  detailed: false,
  onDetailedChange: noop,
  slow: false,
  run,
  onRun: noop,
  onCancel: noop,
  onCheckDone: noop,
  result: {
    displayTurn: 3,
    onTurnChange: noop,
    rankMetric: 'ev',
    onRankMetricChange: noop
  }
});

describe('EngineView 読み上げ領域の状態遷移 (Issue #162)', () => {
  afterEach(() => {
    cleanup();
  });

  it('162-V3: checking から done では文言が残り、running・idle・failed や初期 done では空になる', () => {
    const { container, rerender } = render(
      <EngineView
        {...baseView({
          status: 'checking',
          candidates: [sampleCand],
          elapsedMs: 12_000,
          waitedMs: 12_500,
          key: 'k'
        })}
      />
    );
    const status = () =>
      container.querySelector('[role="status"]')?.textContent;
    expect(status()).toBe('計算が終わりました');

    // checking -> done: 結果が表示され、文言は残る
    rerender(
      <EngineView
        {...baseView({
          status: 'done',
          candidates: [sampleCand],
          elapsedMs: 12_000,
          key: 'k'
        })}
      />
    );
    expect(container.querySelector('.engine-result')).not.toBeNull();
    expect(status()).toBe('計算が終わりました');

    // done -> running: 文言は空になる
    rerender(
      <EngineView
        {...baseView({
          status: 'running',
          startedAt: 0,
          elapsedMs: 0
        })}
      />
    );
    expect(status()).toBe('');

    // checking -> idle: 文言は空になる
    rerender(
      <EngineView
        {...baseView({
          status: 'checking',
          candidates: [sampleCand],
          elapsedMs: 12_000,
          waitedMs: 12_500,
          key: 'k'
        })}
      />
    );
    expect(status()).toBe('計算が終わりました');
    rerender(<EngineView {...baseView({ status: 'idle' })} />);
    expect(status()).toBe('');

    // checking -> failed: 文言は空になる
    rerender(
      <EngineView
        {...baseView({
          status: 'checking',
          candidates: [sampleCand],
          elapsedMs: 12_000,
          waitedMs: 12_500,
          key: 'k'
        })}
      />
    );
    expect(status()).toBe('計算が終わりました');
    rerender(
      <EngineView
        {...baseView({
          status: 'failed',
          reason: 'error',
          key: 'k'
        })}
      />
    );
    expect(status()).toBe('');

    // 最初から done(キャッシュ再表示): 文言は空
    cleanup();
    const cached = render(
      <EngineView
        {...baseView({
          status: 'done',
          candidates: [sampleCand],
          elapsedMs: 12_000,
          key: 'k'
        })}
      />
    );
    expect(cached.container.querySelector('[role="status"]')?.textContent).toBe(
      ''
    );
  });
});
