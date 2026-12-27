'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { PlaceInput, type Picked } from './PlaceInput';
import { toHomeQuery } from '@/lib/query';

export function PracticeForm({ home }: { home: Picked | null }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Picked | null>(home);
  const [notice, setNotice] = useState<string | null>(null);
  const onSearchError = useCallback((m: string) => setNotice(m), []);
  // 이미 보여주고 있는 곳이면 다시 누를 이유가 없다
  const shown = picked !== null && picked === home;

  return (
    <div className="mt-6 space-y-3">
      <div className="rounded-xl border border-line bg-paper transition-colors focus-within:border-accent">
        <PlaceInput label="출발" value={picked} onChange={setPicked} onSearchError={onSearchError} showLocate />
      </div>
      <p className="text-[14px] leading-relaxed text-sub">집 주소 대신 가까운 역이나 건물 이름을 넣어도 됩니다.</p>
      {notice && <p className="rounded-xl bg-caution-soft px-4 py-3 text-[14px] leading-relaxed text-caution">{notice}</p>}
      {!shown && (
        <button
          type="button"
          disabled={!picked}
          onClick={() => picked && router.push(`/practice?${toHomeQuery(picked)}`)}
          className="w-full rounded-xl bg-accent py-4 text-[16px] font-semibold text-on-accent transition duration-200 hover:bg-accent-hover active:scale-[0.98] disabled:bg-tile disabled:text-sub"
        >
          연습 코스 찾기
        </button>
      )}
    </div>
  );
}
