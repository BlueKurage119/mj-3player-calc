import { useRef, useState } from 'react';
import type React from 'react';
import type { Rule } from '../../core/rule';
import { RULE_PRESETS, matchPreset } from '../../core/rule-preset';
import {
  USER_PRESET_LIMIT,
  type UserPreset,
  normalizePresetName,
  validatePresetName
} from '../../core/user-presets';
import { SYMBOL_EXPAND_MORE, SymbolIcon } from '../icons';
import { Button, Dialog, Divider, Menu, MenuItem } from '../md';
import { DeletePresetDialog } from './DeletePresetDialog';
import { SavePresetDialog } from './SavePresetDialog';

export interface PresetRowProps {
  rule: Rule;
  onApplyPreset: (rule: Rule) => void;
  userPresets?: readonly UserPreset[] | undefined;
  onSaveUserPreset?: ((name: string) => void) | undefined;
  onRemoveUserPresets?: ((names: readonly string[]) => void) | undefined;
}

type PresetDialogKind = 'none' | 'save' | 'overwrite' | 'delete';
type ClosedNextTarget = 'none' | 'save' | 'overwrite' | 'anchor';

const EMPTY_PRESETS: readonly UserPreset[] = [];

export function PresetRow({
  rule,
  onApplyPreset,
  userPresets = EMPTY_PRESETS,
  onSaveUserPreset,
  onRemoveUserPresets
}: PresetRowProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<PresetDialogKind>('none');
  const [saveName, setSaveName] = useState('');
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const nextRef = useRef<ClosedNextTarget>('none');

  const matched = matchPreset(rule, userPresets);
  const label = matched.kind === 'custom' ? 'カスタム' : matched.name;
  const saveDisabled =
    matched.kind !== 'custom' || userPresets.length >= USER_PRESET_LIMIT;
  const deleteDisabled = userPresets.length === 0;

  const normalizedSaveName = normalizePresetName(saveName);

  const handleDialogClosed = () => {
    setDialog('none');
    const next = nextRef.current;
    nextRef.current = 'none';
    if (next === 'save' || next === 'overwrite') {
      setDialog(next);
    } else if (next === 'anchor') {
      setSaveName('');
      anchorRef.current?.focus();
    }
  };

  const handleSaveSubmit = () => {
    if (validatePresetName(normalizedSaveName) !== null) {
      return;
    }
    if (userPresets.some(p => p.name === normalizedSaveName)) {
      nextRef.current = 'overwrite';
      setDialog('none');
    } else {
      onSaveUserPreset?.(normalizedSaveName);
      nextRef.current = 'anchor';
      setDialog('none');
    }
  };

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
      <Menu
        open={open}
        anchor={anchorRef}
        className="settings-preset-menu"
        onClose={() => setOpen(false)}
      >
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
        {userPresets.length > 0 ? <Divider /> : null}
        {userPresets.map(p => (
          <MenuItem
            key={p.name}
            onSelect={() => {
              onApplyPreset({ ...p.rule });
              setOpen(false);
            }}
          >
            {p.name}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          disabled={saveDisabled}
          onSelect={() => {
            setSaveName('');
            setOpen(false);
            setDialog('save');
          }}
        >
          現在のルールを保存…
        </MenuItem>
        <MenuItem
          disabled={deleteDisabled}
          onSelect={() => {
            setOpen(false);
            setDialog('delete');
          }}
        >
          プリセットを削除…
        </MenuItem>
      </Menu>

      <SavePresetDialog
        open={dialog === 'save'}
        value={saveName}
        onValueChange={setSaveName}
        onSubmit={handleSaveSubmit}
        onCancel={() => {
          nextRef.current = 'anchor';
          setDialog('none');
        }}
        onClose={() => {
          if (nextRef.current === 'none') {
            nextRef.current = 'anchor';
          }
        }}
        onClosed={handleDialogClosed}
      />

      <Dialog
        open={dialog === 'overwrite'}
        headline={`「${normalizedSaveName}」を上書きしますか`}
        onClose={() => {
          if (nextRef.current === 'none') {
            nextRef.current = 'save';
          }
        }}
        onClosed={handleDialogClosed}
        actions={
          <>
            <Button
              variant="text"
              onClick={() => {
                nextRef.current = 'save';
                setDialog('none');
              }}
            >
              キャンセル
            </Button>
            <Button
              variant="filled"
              onClick={() => {
                onSaveUserPreset?.(normalizedSaveName);
                nextRef.current = 'anchor';
                setDialog('none');
              }}
            >
              上書き
            </Button>
          </>
        }
      />

      <DeletePresetDialog
        open={dialog === 'delete'}
        presets={userPresets}
        onDelete={names => {
          onRemoveUserPresets?.(names);
          nextRef.current = 'anchor';
          setDialog('none');
        }}
        onCancel={() => {
          nextRef.current = 'anchor';
          setDialog('none');
        }}
        onClose={() => {
          if (nextRef.current === 'none') {
            nextRef.current = 'anchor';
          }
        }}
        onClosed={handleDialogClosed}
      />
    </div>
  );
}
