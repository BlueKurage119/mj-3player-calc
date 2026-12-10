import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import type React from 'react';
import { Snackbar } from '../expressive';
import { useAppDispatch, useAppState } from '../state';
import { isInputEmpty } from './is-input-empty';
import {
  type SharedHand,
  isRuleMismatch,
  parseSharedHand
} from './parse-shared-hand';
import { useSetSharedHandUiFlags } from './SharedHandUiContext';

const SharedHandConfirmDialog = lazy(() => import('./SharedHandConfirmDialog'));

export const SHARED_HAND_NOTICE_DURATION_MS = 6000;
export const INVALID_NOTICE = '共有された牌姿を読み込めませんでした';
export const RULE_MISMATCH_NOTICE = 'いまのルール設定では読み込めない牌姿です';

interface Notice {
  id: number;
  message: string;
}

/**
 * URL のハッシュで渡された牌姿を読み込む(Issue #215)。
 * 起動時と hashchange で処理し、処理したらハッシュを消す
 */
export function SharedHandLoader(): React.JSX.Element {
  const { rule, input } = useAppState();
  const dispatch = useAppDispatch();
  const setFlags = useSetSharedHandUiFlags();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, setPending] = useState<SharedHand | null>(null);
  const noticeSeq = useRef(0);

  const ruleRef = useRef(rule);
  const inputRef = useRef(input);
  const pendingRef = useRef<SharedHand | null>(null);
  ruleRef.current = rule;
  inputRef.current = input;
  pendingRef.current = pending;

  // 通知は pending の間は表示を保留し、ダイアログが閉じてから出す(最新のもので置き換わる)
  const showNotice = useCallback((message: string): void => {
    noticeSeq.current += 1;
    setNotice({ id: noticeSeq.current, message });
  }, []);

  useEffect(() => {
    const handle = (hash: string): void => {
      const result = parseSharedHand(hash, ruleRef.current);
      // none は状態を一切変えない(StrictMode の二重実行で 1 回目の結果を消さないため)
      if (result.kind === 'none') return;
      history.replaceState(
        history.state,
        '',
        window.location.pathname + window.location.search
      );
      if (result.kind === 'invalid') {
        showNotice(INVALID_NOTICE);
        return;
      }
      if (result.kind === 'rule-mismatch') {
        showNotice(RULE_MISMATCH_NOTICE);
        return;
      }
      if (pendingRef.current !== null || !isInputEmpty(inputRef.current)) {
        pendingRef.current = result.value;
        setPending(result.value);
        return;
      }
      dispatch({ type: 'load-shared-hand', value: result.value });
    };

    const onHashChange = (): void => {
      handle(window.location.hash);
    };
    handle(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [dispatch, showNotice]);

  const noticeVisible = notice !== null && pending === null;
  useEffect(() => {
    if (notice === null || !noticeVisible) return;
    const timer = setTimeout(() => {
      setNotice(null);
    }, SHARED_HAND_NOTICE_DURATION_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [notice, noticeVisible]);

  const noticeActive = notice !== null;
  const confirmPending = pending !== null;
  useLayoutEffect(() => {
    setFlags({ noticeActive, confirmPending });
  }, [setFlags, noticeActive, confirmPending]);

  return (
    <>
      <Snackbar
        open={noticeVisible}
        message={notice?.message ?? ''}
        actionLabel="閉じる"
        onAction={() => {
          setNotice(null);
        }}
      />
      {pending !== null ? (
        <Suspense fallback={null}>
          <SharedHandConfirmDialog
            onConfirm={() => {
              setPending(null);
              // 確認待ちの間にルールが変わっていたら適用しない
              if (isRuleMismatch(pending, ruleRef.current)) {
                showNotice(RULE_MISMATCH_NOTICE);
                return;
              }
              dispatch({ type: 'load-shared-hand', value: pending });
            }}
            onCancel={() => {
              setPending(null);
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
