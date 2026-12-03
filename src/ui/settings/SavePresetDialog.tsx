import type React from 'react';
import {
  normalizePresetName,
  validatePresetName
} from '../../core/user-presets';
import { Button, Dialog } from '../md';

export interface SavePresetDialogProps {
  open: boolean;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onClose: () => void;
  onClosed: () => void;
}

export function SavePresetDialog({
  open,
  value,
  onValueChange,
  onSubmit,
  onCancel,
  onClose,
  onClosed
}: SavePresetDialogProps): React.JSX.Element {
  const normalized = normalizePresetName(value);
  const error = validatePresetName(normalized);
  const canSubmit = error === null;
  const errorMessage =
    error === 'too-long'
      ? '20文字以内'
      : error === 'builtin'
        ? '組み込みのプリセットと同じ名前です'
        : null;

  const setInputRef = (el: HTMLInputElement | null) => {
    // React 19 は autoFocus を DOM 属性に出力しないため、md-dialog 側の autofocus 探索用に属性を付与する
    el?.setAttribute('autofocus', '');
  };

  return (
    <Dialog
      open={open}
      headline="現在のルールを保存"
      onClose={() => onClose()}
      onClosed={onClosed}
      actions={
        <>
          <Button variant="text" onClick={onCancel}>
            キャンセル
          </Button>
          <Button variant="filled" disabled={!canSubmit} onClick={onSubmit}>
            保存
          </Button>
        </>
      }
    >
      <input
        ref={setInputRef}
        type="text"
        className="settings-preset-save__input"
        aria-label="名前"
        enterKeyHint="done"
        value={value}
        onChange={e => onValueChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && canSubmit) {
            onSubmit();
          }
        }}
      />
      {errorMessage ? (
        <p className="settings-preset-save__error">{errorMessage}</p>
      ) : null}
    </Dialog>
  );
}
