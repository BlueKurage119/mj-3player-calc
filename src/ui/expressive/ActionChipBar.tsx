import { type ReactNode, useLayoutEffect, useRef } from 'react';
import type React from 'react';
import { AssistChip, ChipSet } from '../md';
import './action-chip-bar.css';

export interface ActionChip {
  id: string;
  label: string;
  'aria-label': string;
  content?: ReactNode | undefined;
  onClick: () => void;
}

export interface ActionChipBarProps {
  'aria-label': string;
  chips: readonly ActionChip[];
}

function ActionChipItem({ chip }: { chip: ActionChip }): React.JSX.Element {
  const chipRef = useRef<HTMLElement | null>(null);
  const ariaLabel = chip['aria-label'];

  useLayoutEffect(() => {
    chipRef.current?.setAttribute('aria-label', ariaLabel);
  }, [ariaLabel]);

  const className = [
    'action-chip-bar__chip',
    chip.content !== undefined && chip.label === ''
      ? 'action-chip-bar__chip--icon-only'
      : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <AssistChip
      ref={chipRef}
      label={chip.label}
      icon={
        chip.content !== undefined ? (
          <span className="action-chip-bar__content">{chip.content}</span>
        ) : undefined
      }
      onClick={chip.onClick}
      className={className}
    />
  );
}

export function ActionChipBar(
  props: ActionChipBarProps
): React.JSX.Element | null {
  const { 'aria-label': ariaLabel, chips } = props;

  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="action-chip-bar">
      <ChipSet
        ref={el => {
          el?.setAttribute('aria-label', ariaLabel);
        }}
        className="action-chip-bar__set"
      >
        {chips.map(chip => (
          <ActionChipItem key={chip.id} chip={chip} />
        ))}
      </ChipSet>
    </div>
  );
}
