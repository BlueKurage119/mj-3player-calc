import { useId, useState } from 'react';
import type React from 'react';
import type { UserPreset } from '../../core/user-presets';
import { Button, Checkbox, Dialog } from '../md';

export interface DeletePresetDialogProps {
  open: boolean;
  presets: readonly UserPreset[];
  /** 「削除する」で、選んだ名前(保存順)を渡す。閉じるのは呼び出し側(open=false) */
  onDelete: (names: string[]) => void;
  /** 「キャンセル」で呼ぶ。閉じるのは呼び出し側(open=false) */
  onCancel: () => void;
  /** md-dialog の close イベント(Escape・背景クリックを含む) */
  onClose: () => void;
  /** closed イベント */
  onClosed: () => void;
}

export function DeletePresetDialog({
  open,
  presets,
  onDelete,
  onCancel,
  onClose,
  onClosed
}: DeletePresetDialogProps): React.JSX.Element {
  const baseId = useId();
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSelected(new Set());
    }
  }

  const selectedNames = presets
    .filter(preset => selected.has(preset.name))
    .map(preset => preset.name);

  return (
    <Dialog
      open={open}
      headline="プリセットを削除"
      onClose={() => onClose()}
      onClosed={onClosed}
      actions={
        <>
          <Button
            variant="text"
            className="settings-preset-delete__confirm"
            disabled={selectedNames.length === 0}
            onClick={() => onDelete(selectedNames)}
          >
            削除する
          </Button>
          <Button variant="text" onClick={onCancel}>
            キャンセル
          </Button>
        </>
      }
    >
      <div className="settings-dialog-options settings-preset-delete__list">
        {presets.map((preset, index) => {
          const id = `${baseId}-${index}`;
          return (
            <label
              key={preset.name}
              htmlFor={id}
              className="settings-dialog-option"
            >
              <Checkbox
                id={id}
                label={preset.name}
                checked={selected.has(preset.name)}
                onCheckedChange={checked => {
                  setSelected(prev => {
                    const next = new Set(prev);
                    if (checked) {
                      next.add(preset.name);
                    } else {
                      next.delete(preset.name);
                    }
                    return next;
                  });
                }}
              />
              <span className="settings-dialog-option__label settings-preset-delete__name">
                {preset.name}
              </span>
            </label>
          );
        })}
      </div>
    </Dialog>
  );
}
