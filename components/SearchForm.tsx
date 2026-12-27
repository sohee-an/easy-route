'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { PlaceInput, type Picked } from './PlaceInput';
import { TagChips } from './TagChips';
import { toQuery } from '@/lib/query';
import { toggleSavedTag, useSavedTags } from '@/lib/savedTags';

export function SearchForm() {
  const router = useRouter();
  const [origin, setOrigin] = useState<Picked | null>(null);
  const [destination, setDestination] = useState<Picked | null>(null);
  const tags = useSavedTags();
  const [notice, setNotice] = useState<string | null>(null);

  const onSearchError = useCallback((m: string) => setNotice(m), []);
  const ready = origin && destination;

  function submit() {
    if (!origin || !destination) return;
    const q = toQuery({
      origin: origin.coord,
      destination: destination.coord,
      originName: origin.name,
      destinationName: destination.name,
      tags,
    });
    router.push(`/result?${q}`);
  }

  return (
    <div className="space-y-6 md:rounded-2xl md:bg-paper md:p-6">
      <div className="divide-y divide-line rounded-xl border border-line bg-paper transition-colors focus-within:border-accent">
        <PlaceInput label="출발" value={origin} onChange={setOrigin} onSearchError={onSearchError} showLocate />
        <PlaceInput label="도착" value={destination} onChange={setDestination} onSearchError={onSearchError} />
      </div>

      {notice && (
        <p className="rounded-xl bg-caution-soft px-4 py-3 text-[13px] leading-relaxed text-caution">
          {notice}
          <br />
          <span className="text-caution">
            그동안은 <code className="font-mono">경도,위도</code> 형식으로 좌표를 직접 넣을 수 있습니다.
          </span>
        </p>
      )}

      <div className="space-y-3">
        <div>
          <h2 className="text-[16px] font-semibold">뭐가 어려우세요?</h2>
          <p className="mt-0.5 text-[14px] text-sub">{tags.length > 0
              ? '이걸 피해서 찾습니다. 다음에도 쓰도록 이 기기에 기억해 둡니다.'
              : '여러 개 골라도 됩니다. 고르면 그걸 덜 만나는 길을 찾습니다.'}</p>
        </div>
        <TagChips selected={tags} onToggle={toggleSavedTag} />
      </div>

      <button
        type="button"
        onClick={submit}
        disabled={!ready}
        className="w-full rounded-xl bg-accent py-4 text-[16px] font-semibold text-on-accent transition duration-200 hover:bg-accent-hover active:scale-[0.98] disabled:bg-tile disabled:text-sub"
      >
        {tags.length > 0 ? '어려운 것 피해서 길 찾기' : '길 찾기'}
      </button>
    </div>
  );
}
