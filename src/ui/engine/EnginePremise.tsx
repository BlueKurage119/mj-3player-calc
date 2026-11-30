import type React from 'react';
import type { Rule } from '../../core/rule';
import type { Table } from '../../core/table';
import type { Tile as CoreTile } from '../../core/tile';
import { SummaryDoraRowView, SummaryStatusRow } from '../screen/SummaryCard';
import { isNukiEnabled } from '../state';
import { premiseRuleLabels } from './premise-rules';
import './engine.css';

export interface EnginePremiseProps {
  table: Table;
  /** ドラ表示牌 */
  dora: CoreTile[];
  /** 抜き北の枚数 */
  nuki: number;
  /** 対局ルール(Issue 190: ピル表示と抜き北の有無の判定に使う) */
  rule: Rule;
}

/**
 * 計算の前提。初期画面の要約カードと同じ部品・表記(場風・自風の文字、積み棒・供託・北のピル、ドラの牌)を使う。
 * 積み棒・供託は計算に使わない値なので出さない。抜き北は、共通役牌モードでなければ 0 枚でも出す(共通役牌モードでは「共通役牌」ピルを出し北の枚数は出さない)。ドラは入力があるときだけ。裏ドラは牌が決まらないので出さない
 */
export function EnginePremise(props: EnginePremiseProps): React.JSX.Element {
  const { table, dora, nuki, rule } = props;
  const rulePills = premiseRuleLabels(rule);
  return (
    <section className="engine-premise" aria-label="計算の前提">
      <SummaryStatusRow
        table={table}
        nuki={isNukiEnabled(rule) ? nuki : undefined}
        showCounters={false}
        extra={rulePills.map(item => (
          <span
            key={item.key}
            className="summary-card__pill engine-premise__rule"
            data-keep-stuck={item.keepWhenStuck ? 'true' : 'false'}
          >
            <span className="summary-card__count">{item.label}</span>
          </span>
        ))}
      />
      {dora.length > 0 ? <SummaryDoraRowView dora={dora} /> : null}
    </section>
  );
}
