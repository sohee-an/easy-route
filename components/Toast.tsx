'use client';

import { useEffect, useState } from 'react';

/**
 * 고른 조건이 이 구간에 없을 때 알려주는 알림.
 *
 * 골랐는데 결과가 그대로면 사용자는 앱이 무시했다고 느낀다.
 * "원래 없어요"라고 말해주면 같은 결과가 오히려 확인이 된다.
 */
export function Toast({ message, ttl = 10000 }: { message: string; ttl?: number }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // 마운트 직후 한 프레임 뒤에 띄워야 전환이 보인다
    const inTimer = setTimeout(() => setShow(true), 30);
    const outTimer = setTimeout(() => setShow(false), ttl);
    return () => {
      clearTimeout(inTimer);
      clearTimeout(outTimer);
    };
  }, [ttl, message]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-5"
    >
      <button
        type="button"
        onClick={() => setShow(false)}
        className={[
          'pointer-events-auto max-w-md rounded-xl bg-neutral-900/95 px-4 py-3 text-left text-[13px] leading-relaxed text-white shadow-lg backdrop-blur transition-all duration-300 dark:bg-neutral-100/95 dark:text-neutral-900',
          show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0',
        ].join(' ')}
      >
        {message}
        <span className="ml-2 opacity-50">닫기</span>
      </button>
    </div>
  );
}
