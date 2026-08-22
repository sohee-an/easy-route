'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { PlaceInput, type Picked } from './PlaceInput';
import { TagChips } from './TagChips';
import { toQuery } from '@/lib/query';
import type { AvoidTag } from '@/lib/types';

export function SearchForm() {
  const router = useRouter();
  const [origin, setOrigin] = useState<Picked | null>(null);
  const [destination, setDestination] = useState<Picked | null>(null);
  const [tags, setTags] = useState<AvoidTag[]>([]);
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
    <div className="space-y-6">
      <div className="space-y-2">
        <PlaceInput label="출발" value={origin} onChange={setOrigin} onSearchError={onSearchError} showLocate />
        <PlaceInput label="도착" value={destination} onChange={setDestination} onSearchError={onSearchError} />
      </div>

      {notice && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {notice}
          <br />
          <span className="text-amber-700 dark:text-amber-300/80">
            그동안은 <code className="font-mono">경도,위도</code> 형식으로 좌표를 직접 넣을 수 있습니다.
          </span>
        </p>
      )}

      <div className="space-y-3">
        <div>
          <h2 className="text-[15px] font-semibold">뭐가 제일 부담되세요?</h2>
          <p className="mt-0.5 text-[13px] text-neutral-500">안 골라도 됩니다. 고르면 그걸 덜 만나는 길을 찾습니다.</p>
        </div>
        <TagChips
          selected={tags}
          onToggle={(t) => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))}
        />
      </div>

      <button
        type="button"
        onClick={submit}
        disabled={!ready}
        className="w-full rounded-xl bg-neutral-900 py-3.5 text-[15px] font-semibold text-white transition-opacity disabled:opacity-30 dark:bg-white dark:text-neutral-900"
      >
        길 찾기
      </button>
    </div>
  );
}
