import { useCallback, useEffect, useRef } from 'react';
import type React from 'react';
import './completion-check.css';

const MS_PER_SECOND = 1000;

export interface CompletionCheckProps {
  /** 保持アニメーション(completion-check-hold)が終わったときに1回だけ呼ぶ */
  onDone: () => void;
  className?: string | undefined;
}

/** getComputedStyle の animationDuration 先頭要素をミリ秒に変換する(無効または0なら null) */
const parseDurationMs = (raw: string): number | null => {
  const first = raw.split(',')[0]?.trim() ?? '';
  const match = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(first);
  if (!match) return null;
  const value = Number.parseFloat(match[1] ?? '');
  if (!Number.isFinite(value) || value <= 0) return null;
  return match[2] === 'ms' ? value : value * MS_PER_SECOND;
};

/** 計算完了時のチェックマークアニメーション(装飾専用) */
export function CompletionCheck(
  props: CompletionCheckProps
): React.JSX.Element {
  const { onDone, className } = props;
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const doneRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onDoneRef.current();
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const durationMs = parseDurationMs(
      getComputedStyle(root).animationDuration
    );
    if (durationMs === null) return;
    timerRef.current = setTimeout(() => {
      finish();
    }, durationMs * 2);
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [finish]);

  const handleAnimationEnd = (event: React.AnimationEvent<HTMLSpanElement>) => {
    if (
      event.target === event.currentTarget &&
      event.animationName === 'completion-check-hold'
    ) {
      finish();
    }
  };

  const rootClass = className
    ? `completion-check ${className}`
    : 'completion-check';

  return (
    <span
      ref={rootRef}
      className={rootClass}
      aria-hidden="true"
      onAnimationEnd={handleAnimationEnd}
    >
      <svg
        className="completion-check__svg"
        viewBox="0 0 48 48"
        aria-hidden="true"
        focusable="false"
      >
        <circle className="completion-check__ring" cx={24} cy={24} r={18} />
        <polyline
          className="completion-check__mark"
          points="15 24.5 21.5 31 33 18"
        />
      </svg>
    </span>
  );
}
