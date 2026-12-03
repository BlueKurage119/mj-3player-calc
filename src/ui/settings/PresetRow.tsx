import { useRef, useState } from 'react';
import type React from 'react';
import type { Rule } from '../../core/rule';
import { RULE_PRESETS, findRulePreset } from '../../core/rule-preset';
import { SYMBOL_EXPAND_MORE, SymbolIcon } from '../icons';
import { Menu, MenuItem } from '../md';

export interface PresetRowProps {
  rule: Rule;
  onApplyPreset: (rule: Rule) => void;
}

export function PresetRow({
  rule,
  onApplyPreset
}: PresetRowProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const presetId = findRulePreset(rule);
  const label =
    presetId === 'custom'
      ? 'カスタム'
      : (RULE_PRESETS.find(p => p.id === presetId)?.name ??
        '雀魂・一番街ルール');

  return (
    <div className="settings-preset-row">
      <span className="settings-preset-row__label">{label}</span>
      <button
        type="button"
        className="settings-preset-row__menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        ref={anchorRef}
        onClick={() => setOpen(v => !v)}
      >
        プリセット
        <SymbolIcon d={SYMBOL_EXPAND_MORE} size="1.25rem" />
      </button>
      <Menu open={open} anchor={anchorRef} onClose={() => setOpen(false)}>
        {RULE_PRESETS.map(p => (
          <MenuItem
            key={p.id}
            onSelect={() => {
              onApplyPreset({ ...p.rule });
              setOpen(false);
            }}
          >
            {p.name}
          </MenuItem>
        ))}
      </Menu>
    </div>
  );
}
