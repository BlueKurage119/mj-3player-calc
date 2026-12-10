import type React from 'react';
import { Button, Dialog } from '../md';

export interface SharedHandConfirmDialogProps {
  /** 「開く」。閉じるのは呼び出し側 */
  onConfirm: () => void;
  /** 「キャンセル」・Esc・背景クリック */
  onCancel: () => void;
}

export default function SharedHandConfirmDialog({
  onConfirm,
  onCancel
}: SharedHandConfirmDialogProps): React.JSX.Element {
  return (
    <Dialog
      open={true}
      headline="共有された牌姿を開きますか"
      onClose={onCancel}
      actions={
        <>
          <Button variant="text" onClick={onCancel}>
            キャンセル
          </Button>
          <Button variant="text" onClick={onConfirm}>
            開く
          </Button>
        </>
      }
    >
      入力中の内容は置き換わります
    </Dialog>
  );
}
