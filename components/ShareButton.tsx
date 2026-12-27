'use client';

import { useState } from 'react';
import { ShareNetwork } from '@phosphor-icons/react/dist/ssr';

/**
 * 이 길 공유하기.
 *
 * 유입이 검색이 아니라 링크 공유에서 온다(7.2절). 그리고 공유 방향이
 * 초보→초보가 아니라 **경력자→초보**일 가능성이 크다 — 부모가 갓 면허 딴
 * 자녀에게, 강사가 수강생에게. 그래서 "주는 사람"을 위한 자리가 필요하다.
 *
 * 모바일에서는 기본 공유 시트를 띄우고(카톡으로 바로 간다), 안 되면 링크를 복사한다.
 */
export function ShareButton({ title, summary }: { title: string; summary: string }) {
  const [done, setDone] = useState<'copied' | 'failed' | null>(null);

  async function share() {
    const url = window.location.href;
    const text = `${title}\n${summary}`;

    // navigator.share 는 https(또는 localhost)에서만 있다
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // 사용자가 취소한 경우도 여기로 온다 — 복사로 넘어가지 않고 조용히 끝낸다
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setDone('copied');
    } catch {
      setDone('failed');
    }
    setTimeout(() => setDone(null), 2500);
  }

  return (
    <div>
      <button
        type="button"
        onClick={share}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-tile py-3.5 text-[15px] font-medium transition duration-200 hover:bg-line active:scale-[0.98]"
      >
        <ShareNetwork size={18} aria-hidden />
        이 길 공유하기
      </button>
      {done && (
        <p className="mt-1.5 text-center text-[13px] text-sub">
          {done === 'copied' ? '링크를 복사했습니다' : '복사하지 못했습니다. 주소창의 링크를 직접 복사해 주세요.'}
        </p>
      )}
    </div>
  );
}
