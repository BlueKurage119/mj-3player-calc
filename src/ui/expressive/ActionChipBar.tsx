import type { ReactNode } from 'react';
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
  return (
    <AssistChip
      variant="action"
      label={chip.label}
      aria-label={chip['aria-label']}
      icon={
        chip.content !== undefined ? (
          <span className="action-chip-bar__content">{chip.content}</span>
        ) : undefined
      }
      onClick={chip.onClick}
      className="action-chip-bar__chip"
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
