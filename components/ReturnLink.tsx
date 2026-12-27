'use client';

import Link, { useLinkStatus } from 'next/link';
import { ArrowsLeftRight } from '@phosphor-icons/react/dist/ssr';

/** 갈 때와 올 때는 합류 방향도 좌회전도 달라서 따로 예습해야 한다. */
export function ReturnLink({ href }: { href: string }) {
  return (
    // 미리 불러오면 누르지 않아도 카카오 호출이 나간다
    <Link
      href={href}
      prefetch={false}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-tile py-3.5 text-[15px] font-medium transition duration-200 hover:bg-line active:scale-[0.98]"
    >
      <ArrowsLeftRight size={18} aria-hidden />
      <Label />
    </Link>
  );
}

/** 경로를 새로 계산하는 몇 초 동안 눌린 줄 알 수 있게 한다. */
function Label() {
  const { pending } = useLinkStatus();
  return <span aria-live="polite">{pending ? '찾고 있습니다…' : '돌아오는 길 보기'}</span>;
}
