import type React from 'react';
import type { Tile as CoreTile } from '../../core/tile';
import type { CandidateStat } from '../../engine/types';
import { Slider } from '../md';
import { ShantenBody, TempaiBody, summarizeAcceptance } from '../result/slots';
import { Tile } from '../tile';
import { TurnChart } from './TurnChart';
import {
  CANDIDATE_LINE_STYLES,
  CHART_TURNS,
  RANK_METRICS,
  type RankMetric,
  formatEv,
  formatPercent,
  isShantenBack,
  rankCandidates,
  statAt,
  tintStyle,
  toCandidateSeries,
  toRateSeries
} from './chart-series';
import '../result/result.css';
import './engine.css';

export interface EngineResultProps {
  candidates: CandidateStat[];
  displayTurn: number;
  /** 表示する巡目の変更(1〜18)。再計算はしない */
  onTurnChange: (turn: number) => void;
  /** 14枚入力の候補行の並びに使う列 */
  rankMetric: RankMetric;
  onRankMetricChange: (metric: RankMetric) => void;
}

export function EngineSummary({
  candidate,
  displayTurn
}: {
  candidate: CandidateStat;
  displayTurn: number;
}): React.JSX.Element {
  const s = statAt(candidate, displayTurn);
  // 和了率・聴牌率のカードは、グラフの折れ線(toRateSeries)と同じ色で染め、見出しの横に短い縦線を置く(凡例を兼ねる)
  const colorOf = (id: string): string | undefined =>
    toRateSeries(candidate).find(x => x.id === id)?.colorToken;
  const lineProps = (id: string) => {
    const token = colorOf(id);
    return token
      ? {
          'data-tint': 'true',
          style: tintStyle(token) as React.CSSProperties
        }
      : {};
  };
  const Mark = () => (
    <span className="engine-summary__mark" aria-hidden="true" />
  );
  return (
    <dl className="engine-summary">
      <div className="engine-summary__item" {...lineProps('win')}>
        <dt>
          <Mark />
          和了率
        </dt>
        <dd className="tabular-nums">{formatPercent(s.win)}</dd>
      </div>
      <div className="engine-summary__item" {...lineProps('tenpai')}>
        <dt>
          <Mark />
          聴牌率
        </dt>
        <dd className="tabular-nums">{formatPercent(s.tenpai)}</dd>
      </div>
      <div className="engine-summary__item">
        <dt>期待値</dt>
        <dd className="tabular-nums">{formatEv(s.ev)}</dd>
      </div>
    </dl>
  );
}

const shantenLabel = (shanten: number): string =>
  shanten === 0 ? '聴牌' : `${shanten}向聴`;

/** 14枚入力: 打牌候補ごとの行。列ヘッダー(和了率・聴牌率・期待値)のタップで、その列の降順に並べ替える */
export function EngineCandidates({
  candidates,
  displayTurn,
  rankMetric,
  onRankMetricChange
}: Pick<
  EngineResultProps,
  'candidates' | 'displayTurn' | 'rankMetric' | 'onRankMetricChange'
>): React.JSX.Element {
  const ranked = rankCandidates(candidates, displayTurn, rankMetric);
  const minShanten =
    candidates.length > 0 ? Math.min(...candidates.map(c => c.shanten)) : 0;
  return (
    <div className="engine-candidates">
      <div className="engine-candidates__header">
        <span className="engine-candidates__shanten">
          {shantenLabel(minShanten)}
        </span>
        {RANK_METRICS.map(m => (
          <button
            key={m.value}
            type="button"
            className="engine-candidates__sort"
            aria-pressed={m.value === rankMetric}
            onClick={() => onRankMetricChange(m.value)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <ul className="engine-candidates__list">
        {ranked.map(({ index, candidate }, rank) => {
          const line = CANDIDATE_LINE_STYLES[rank];
          const s = statAt(candidate, displayTurn);
          const discard: CoreTile | null = candidate.discard;
          const back = isShantenBack(candidate, candidates);
          const { kinds, total } = summarizeAcceptance(candidate.acceptance);
          return (
            <li key={index}>
              <div
                className="engine-candidates__row"
                data-tint={line ? 'true' : undefined}
                style={
                  line
                    ? (tintStyle(line.colorToken) as React.CSSProperties)
                    : undefined
                }
              >
                <span className="engine-candidates__tile">
                  {/* 上位5行は折れ線の色の短い縦線。6位以降は同じ幅の見えないスペーサーで、牌の位置を全行でそろえる */}
                  <span
                    className="engine-candidates__mark"
                    data-line={line ? 'true' : 'none'}
                    aria-hidden="true"
                    style={
                      line
                        ? { backgroundColor: `var(${line.colorToken})` }
                        : undefined
                    }
                  />
                  {discard ? <Tile tile={discard} /> : null}
                  <span
                    className="engine-candidates__info"
                    data-back={back ? 'true' : 'false'}
                  >
                    {back ? (
                      <span className="engine-candidates__chip">向聴戻し</span>
                    ) : null}
                    <span className="engine-candidates__acceptance tabular-nums">
                      {kinds}種 {total}枚
                    </span>
                  </span>
                </span>
                <span className="engine-candidates__value tabular-nums">
                  {formatPercent(s.win)}
                </span>
                <span className="engine-candidates__value tabular-nums">
                  {formatPercent(s.tenpai)}
                </span>
                <span className="engine-candidates__value tabular-nums">
                  {formatEv(s.ev)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** 14枚入力のグラフ: 候補行の並びの上位5候補の折れ線(指標は列ヘッダーの選択に従う) */
function CandidateChart({
  candidates,
  displayTurn,
  rankMetric
}: Pick<
  EngineResultProps,
  'candidates' | 'displayTurn' | 'rankMetric'
>): React.JSX.Element {
  const { series, axis } = toCandidateSeries(
    candidates,
    displayTurn,
    rankMetric
  );
  return (
    <TurnChart
      series={series}
      displayTurn={displayTurn}
      axis={axis}
      legend={false}
    />
  );
}

/** 計算結果の表示(要約・候補行・グラフ・巡目別の表)。表示巡目の変更では再計算しない */
export function EngineResult(props: EngineResultProps): React.JSX.Element {
  const {
    candidates,
    displayTurn,
    onTurnChange,
    rankMetric,
    onRankMetricChange
  } = props;
  const is14 = candidates.some(c => c.discard !== null);
  const ranked = rankCandidates(candidates, displayTurn, rankMetric);
  const current = ranked[0]?.candidate;
  return (
    <div className="engine-result">
      {current ? (
        <div className="engine-result__chart">
          {is14 ? (
            <CandidateChart
              candidates={candidates}
              displayTurn={displayTurn}
              rankMetric={rankMetric}
            />
          ) : (
            <TurnChart
              series={toRateSeries(current)}
              legend={false}
              displayTurn={displayTurn}
            />
          )}
          <div className="engine-result__slider-row">
            <output className="engine-result__turn-label tabular-nums">
              {displayTurn}巡目
            </output>
            <Slider
              className="engine-result__slider"
              label="巡目"
              min={1}
              max={CHART_TURNS}
              step={1}
              value={displayTurn}
              labeled
              onValueChange={onTurnChange}
            />
          </div>
        </div>
      ) : null}
      {is14 ? (
        <EngineCandidates
          candidates={candidates}
          displayTurn={displayTurn}
          rankMetric={rankMetric}
          onRankMetricChange={onRankMetricChange}
        />
      ) : current ? (
        <>
          <EngineSummary candidate={current} displayTurn={displayTurn} />
          <div className="engine-acceptance">
            {current.shanten === 0 ? (
              <TempaiBody tileAvailabilities={current.acceptance} />
            ) : (
              <ShantenBody
                shanten={current.shanten}
                tileAvailabilities={current.acceptance}
              />
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
