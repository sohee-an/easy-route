'use client';

import { useState } from 'react';
import { REASONS, type Reason, type Verdict } from '@/lib/feedback';
import { createSavedSet } from '@/lib/savedSet';
import { ROADS } from '@/lib/roads';

/** 같은 기기에서 같은 길을 여러 번 누르면 숫자가 부풀어 보인다. */
const answered = createSavedSet(
  'easy-route:answered',
  ROADS.map((r) => r.slug),
);

const BUTTON =
  'min-h-11 rounded-xl bg-tile px-4 py-2.5 text-[15px] font-medium transition duration-200 hover:bg-line active:scale-[0.98] disabled:opacity-40';

export function RoadFeedback({ road }: { road: string }) {
  const [state, setState] = useState<'idle' | 'why' | 'sending' | 'failed'>('idle');
  const done = answered.useSaved().includes(road);

  async function send(verdict: Verdict, reason: Reason | null) {
    setState('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ road, verdict, reason }),
      });
      setState(res.ok ? 'idle' : 'failed');
      if (res.ok) answered.toggle(road);
    } catch {
      setState('failed');
    }
  }

  const asking = state === 'why' && !done;
  const message = done
    ? '답해 주셔서 고맙습니다. 안내를 고치는 데 쓰겠습니다.'
    : state === 'failed'
      ? '저장하지 못했습니다. 잠시 뒤 다시 눌러주세요.'
      : asking
        ? '가장 가까운 것 하나를 골라주세요.'
        : '다녀온 뒤에 눌러주세요. 이름이나 위치는 받지 않습니다.';

  return (
    <section className="rounded-2xl bg-paper p-5 md:flex md:items-center md:justify-between md:gap-6">
      <div>
        <h2 className="text-[17px] font-bold">{asking ? '뭐가 달랐어요?' : '이 안내, 실제와 맞았어요?'}</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-sub" aria-live="polite">
          {message}
        </p>
      </div>
      {!done &&
        (asking ? (
          <div className="mt-3 grid gap-2 md:mt-0 md:w-72 md:shrink-0">
            {(Object.keys(REASONS) as Reason[]).map((r) => (
              <button key={r} type="button" onClick={() => send('differ', r)} className={BUTTON}>
                {REASONS[r]}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2 md:mt-0 md:w-72 md:shrink-0">
            <button type="button" disabled={state === 'sending'} onClick={() => send('match', null)} className={BUTTON}>
              맞았어요
            </button>
            <button type="button" disabled={state === 'sending'} onClick={() => setState('why')} className={BUTTON}>
              달랐어요
            </button>
          </div>
        ))}
    </section>
  );
}
