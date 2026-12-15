import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createScrollLockManager, type ScrollEnv } from '../src/hooks/scrollLockManager.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function makeMockEnv(initialScrollY = 420, scrollbarWidth = 15): {
  env: ScrollEnv;
  getState: () => { scrollY: number; scrollCalls: number[]; pathname: string };
  setPathname: (next: string) => void;
} {
  let scrollY = initialScrollY;
  let pathname = '/';
  const scrollCalls: number[] = [];

  const env: ScrollEnv = {
    getScrollY: () => scrollY,
    scrollToY: (y: number) => {
      scrollY = y;
      scrollCalls.push(y);
    },
    getPathname: () => pathname,
    getInnerWidth: () => 1280,
    getClientWidth: () => 1280 - scrollbarWidth,
    getBodyComputedPaddingRight: () => 0,
    docElStyle: { overscrollBehavior: '' },
    bodyStyle: {
      overflow: '',
      position: '',
      top: '',
      left: '',
      right: '',
      width: '',
      paddingRight: '',
    },
  };

  return {
    env,
    getState: () => ({ scrollY, scrollCalls, pathname }),
    setPathname: (next: string) => {
      pathname = next;
    },
  };
}

function run() {
  // 1. Single overlay lock + scrollbar compensation + restore
  const mgr = createScrollLockManager();
  const mock = makeMockEnv(420, 15);

  mgr.acquire(mock.env);
  assert.equal(mgr.getActiveCount(), 1);
  assert.equal(mock.env.bodyStyle.overflow, 'hidden');
  assert.equal(mock.env.bodyStyle.position, 'fixed');
  assert.equal(mock.env.bodyStyle.top, '-420px');
  assert.equal(mock.env.bodyStyle.paddingRight, '15px');
  assert.equal(mock.env.docElStyle.overscrollBehavior, 'none');

  // 2. Nested overlay must keep document locked until final overlay closes
  mgr.acquire(mock.env);
  assert.equal(mgr.getActiveCount(), 2);
  mgr.release(mock.env, true);
  assert.equal(mgr.getActiveCount(), 1);
  assert.equal(mock.env.bodyStyle.position, 'fixed', 'Body must stay locked while inner overlay closes');
  assert.equal(mock.getState().scrollCalls.length, 0);

  mgr.release(mock.env, true);
  assert.equal(mgr.getActiveCount(), 0);
  assert.equal(mock.env.bodyStyle.overflow, '');
  assert.equal(mock.env.bodyStyle.position, '');
  assert.equal(mock.env.bodyStyle.top, '');
  assert.equal(mock.env.bodyStyle.paddingRight, '');
  assert.deepEqual(mock.getState().scrollCalls, [420]);

  // 3. Navigation close must unlock styles WITHOUT jumping new route scroll back to 420
  const navMock = makeMockEnv(600, 0);
  mgr.acquire(navMock.env);
  navMock.setPathname('/weather');
  mgr.release(navMock.env, false);
  assert.equal(navMock.env.bodyStyle.position, '');
  assert.deepEqual(navMock.getState().scrollCalls, []);

  // 4. Verify AppShell removed brand-adjacent green dot while keeping LIVE badge components
  const appShellSource = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'layout', 'AppShell.tsx'),
    'utf8'
  );
  assert.equal(appShellSource.includes('h-2 w-2 shrink-0 rounded-full'), false, 'Mobile header dot must be removed');
  assert.equal(appShellSource.includes('useBodyScrollLock'), true);
  assert.equal(appShellSource.includes("event.key === 'Escape'"), true);

  console.log('ALL_OVERLAY_SCROLL_LOCK_AND_HEADER_TESTS_PASSED');
}

run();
