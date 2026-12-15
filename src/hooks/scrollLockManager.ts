export interface ScrollEnv {
  getScrollY: () => number;
  scrollToY: (y: number) => void;
  getPathname: () => string;
  getInnerWidth: () => number;
  getClientWidth: () => number;
  getBodyComputedPaddingRight: () => number;
  docElStyle: { overscrollBehavior: string };
  bodyStyle: {
    overflow: string;
    position: string;
    top: string;
    left: string;
    right: string;
    width: string;
    paddingRight: string;
  };
}

interface SavedBodyStyles {
  overflow: string;
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  paddingRight: string;
  htmlOverscrollBehavior: string;
}

export function createScrollLockManager() {
  let activeLockCount = 0;
  let savedScrollY = 0;
  let lockedPathname = '';
  let savedStyles: SavedBodyStyles | null = null;

  function acquire(env: ScrollEnv) {
    activeLockCount += 1;
    if (activeLockCount !== 1) return;

    savedScrollY = env.getScrollY();
    lockedPathname = env.getPathname();

    const scrollbarWidth = Math.max(0, env.getInnerWidth() - env.getClientWidth());
    savedStyles = {
      overflow: env.bodyStyle.overflow,
      position: env.bodyStyle.position,
      top: env.bodyStyle.top,
      left: env.bodyStyle.left,
      right: env.bodyStyle.right,
      width: env.bodyStyle.width,
      paddingRight: env.bodyStyle.paddingRight,
      htmlOverscrollBehavior: env.docElStyle.overscrollBehavior,
    };

    env.docElStyle.overscrollBehavior = 'none';
    env.bodyStyle.overflow = 'hidden';
    env.bodyStyle.position = 'fixed';
    env.bodyStyle.top = `-${savedScrollY}px`;
    env.bodyStyle.left = '0';
    env.bodyStyle.right = '0';
    env.bodyStyle.width = '100%';

    if (scrollbarWidth > 0) {
      env.bodyStyle.paddingRight = `${env.getBodyComputedPaddingRight() + scrollbarWidth}px`;
    }
  }

  function release(env: ScrollEnv, shouldRestoreScroll: boolean) {
    activeLockCount = Math.max(0, activeLockCount - 1);
    if (activeLockCount !== 0 || !savedStyles) return;

    env.docElStyle.overscrollBehavior = savedStyles.htmlOverscrollBehavior;
    env.bodyStyle.overflow = savedStyles.overflow;
    env.bodyStyle.position = savedStyles.position;
    env.bodyStyle.top = savedStyles.top;
    env.bodyStyle.left = savedStyles.left;
    env.bodyStyle.right = savedStyles.right;
    env.bodyStyle.width = savedStyles.width;
    env.bodyStyle.paddingRight = savedStyles.paddingRight;

    const restoreTargetY = savedScrollY;
    const samePath = env.getPathname() === lockedPathname;
    savedStyles = null;

    if (shouldRestoreScroll && samePath) {
      env.scrollToY(restoreTargetY);
    }
  }

  function getActiveCount() {
    return activeLockCount;
  }

  return { acquire, release, getActiveCount };
}

export const sharedScrollLockManager = createScrollLockManager();
