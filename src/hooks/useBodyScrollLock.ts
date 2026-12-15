'use client';

import { useEffect, type RefObject } from 'react';
import { sharedScrollLockManager, type ScrollEnv } from './scrollLockManager';

export interface BodyScrollLockOptions {
  scrollableRef?: RefObject<HTMLElement | null>;
  restoreScrollRef?: RefObject<boolean>;
}

function getBrowserScrollEnv(): ScrollEnv {
  return {
    getScrollY: () => window.scrollY || window.pageYOffset || 0,
    scrollToY: (y: number) => window.scrollTo(0, y),
    getPathname: () => window.location.pathname,
    getInnerWidth: () => window.innerWidth,
    getClientWidth: () => document.documentElement.clientWidth,
    getBodyComputedPaddingRight: () =>
      Number.parseFloat(window.getComputedStyle(document.body).paddingRight) || 0,
    docElStyle: document.documentElement.style,
    bodyStyle: document.body.style,
  };
}

/**
 * Locks background page scrolling while an overlay/drawer/modal is open.
 * Reference-counted for nested overlays, preserves scroll position without
 * layout shifts, and permits independent scrolling inside `scrollableRef`.
 */
export function useBodyScrollLock(isLocked: boolean, options?: BodyScrollLockOptions) {
  const scrollableRef = options?.scrollableRef;
  const restoreScrollRef = options?.restoreScrollRef;

  useEffect(() => {
    if (!isLocked || typeof window === 'undefined') {
      return;
    }

    const env = getBrowserScrollEnv();
    sharedScrollLockManager.acquire(env);

    const canTargetScrollInsideOverlay = (target: EventTarget | null): boolean => {
      const container = scrollableRef?.current;
      if (!container || !(target instanceof Node) || !container.contains(target)) {
        return false;
      }
      return container.scrollHeight > container.clientHeight;
    };

    const handleWheel = (event: WheelEvent) => {
      const container = scrollableRef?.current;
      if (!canTargetScrollInsideOverlay(event.target) || !container) {
        event.preventDefault();
        return;
      }
      const atTop = container.scrollTop <= 0 && event.deltaY < 0;
      const atBottom =
        container.scrollTop + container.clientHeight >= container.scrollHeight - 1 &&
        event.deltaY > 0;
      if (atTop || atBottom) {
        event.preventDefault();
      }
    };

    let touchStartY = 0;
    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 1) {
        touchStartY = event.touches[0].clientY;
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      const container = scrollableRef?.current;
      if (!canTargetScrollInsideOverlay(event.target) || !container) {
        event.preventDefault();
        return;
      }
      if (event.touches.length === 1) {
        const deltaY = touchStartY - event.touches[0].clientY;
        const atTop = container.scrollTop <= 0 && deltaY < 0;
        const atBottom =
          container.scrollTop + container.clientHeight >= container.scrollHeight - 1 &&
          deltaY > 0;
        if (atTop || atBottom) {
          event.preventDefault();
        }
      }
    };

    document.addEventListener('wheel', handleWheel, { passive: false });
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      document.removeEventListener('wheel', handleWheel);
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);

      const shouldRestore = restoreScrollRef ? restoreScrollRef.current : true;
      sharedScrollLockManager.release(env, shouldRestore);
    };
  }, [isLocked, scrollableRef, restoreScrollRef]);
}
