'use client';

import { useState } from 'react';
import type { Verdict } from '@/lib/feedback';

const OPTIONS: Array<{ verdict: Verdict; label: string }> = [
  { verdict: 'match', label: '맞았어요' },
  { verdict: 'differ', label: '달랐어요' },
];

export function RoadFeedback({ road }: { road: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle');

  async function send(verdict: Verdict) {
    setState('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ road, verdict }),
      });
      setState(res.ok ? 'done' : 'failed');
    } catch {
      setState('failed');
    }
  }

  return (
    <section className="rounded-2xl border border-neutral-200 p-5 md:flex md:items-center md:justify-between md:gap-6 dark:border-neutral-700">
      <div>
        <h2 className="text-[15px] font-semibold">이 길, 실제로 어땠어요?</h2>
        <p className="mt-0.5 text-[13px] text-neutral-500" aria-live="polite">
          {state === 'done'
            ? '고맙습니다. 다음 사람에게 도움이 됩니다.'
            : state === 'failed'
              ? '저장하지 못했습니다. 잠시 뒤 다시 눌러주세요.'
              : '다녀온 뒤에 눌러주세요. 이름이나 위치는 받지 않습니다.'}
        </p>
      </div>
      {state !== 'done' && (
        <div className="mt-3 grid grid-cols-2 gap-2 md:mt-0 md:w-64 md:shrink-0">
          {OPTIONS.map((o) => (
            <button
              key={o.verdict}
              type="button"
              disabled={state === 'sending'}
              onClick={() => send(o.verdict)}
              className="min-h-11 rounded-xl border border-neutral-200 text-[14px] font-medium transition-colors hover:border-neutral-400 disabled:opacity-40 dark:border-neutral-700"
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
