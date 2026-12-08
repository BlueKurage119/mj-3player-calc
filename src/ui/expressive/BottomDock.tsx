import type { ReactNode } from 'react';
import type React from 'react';
import { useLayoutEffect, useRef } from 'react';
import './bottom-dock.css';

export interface BottomDockProps {
  children?: ReactNode;
}

const DOCK_HEIGHT_VAR = '--bottom-dock-height';

/**
 * 画面最下部の汎用ドック(中身を知らない)。
 * シートが閉じている間にチップ列などを置く。自身の高さを --bottom-dock-height に書く。
 * 中身が空のときは高さ 0・セーフエリア余白なし。
 */
export function BottomDock(props: BottomDockProps): React.JSX.Element {
  const { children } = props;
  const dockRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const dockEl = dockRef.current;
    if (!dockEl) return;

    const update = () => {
      root.style.setProperty(
        DOCK_HEIGHT_VAR,
        `${Math.round(dockEl.getBoundingClientRect().height)}px`
      );
    };

    update();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      observer.observe(dockEl);
    }

    return () => {
      observer?.disconnect();
      root.style.setProperty(DOCK_HEIGHT_VAR, '0px');
    };
  }, []);

  return (
    <div ref={dockRef} className="bottom-dock">
      {children}
    </div>
  );
}
