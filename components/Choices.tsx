import { ResultView } from '@/components/ResultView';
import { Toast } from '@/components/Toast';
import type { Frontier } from '@/lib/frontier';
import { object, subject } from '@/lib/korean';
import { TAGS } from '@/lib/prefs';
import type { Search } from '@/lib/query';
import type { AvoidTag } from '@/lib/types';
import { toView } from '@/lib/view';

export function Choices({ search, frontier }: { search: Search; frontier: Frontier }) {
  const gentlest = frontier.choices.reduce((a, b) =>
    b.candidate.score.total < a.candidate.score.total ? b : a,
  );
  // 후보가 하나뿐이면 "가장 순함"이라고 붙일 이유가 없다
  const views = frontier.choices.map((c) =>
    toView(c, search.origin, search.destination, c === gentlest && frontier.choices.length > 1),
  );
  const unmet = search.tags.length > 0 && !frontier.choices.some((c) => c.honored);
  const notice = absenceNotice(frontier.absent);
  const unmetLabels = search.tags.map((t) => TAGS[t].label).join(', ');

  return (
    <>
      {unmet && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {unmetLabels}
          {object(unmetLabels)} 완전히 피하는 길은 없습니다. 가장 적게 만나는 길을 보여드립니다.
        </p>
      )}

      {/*
        key 가 없으면 URL 은 바뀌는데 주 화면이 옛 선택에 머문다 — useState 초기값은
        마운트할 때 한 번만 돌기 때문이다. 피하겠다고 고른 걸 그대로 보여주게 된다.
      */}
      <ResultView
        key={search.tags.join(',')}
        choices={views}
        search={search}
        primary={frontier.primary}
      />

      {notice && <Toast message={notice} />}

      {frontier.choices.length === 1 && (
        <p className="mt-4 text-[13px] leading-relaxed text-neutral-500">
          이 구간은 후보가 하나뿐입니다. 다른 길로 가도 더 순해지지 않습니다.
        </p>
      )}
    </>
  );
}

/** 고른 조건이 이 구간에 애초에 없을 때의 문구. */
function absenceNotice(absent: AvoidTag[]): string | null {
  if (!absent.length) return null;
  const labels = absent.map((t) => TAGS[t].label).join(', ');
  return `이 구간엔 ${labels}${subject(labels)} 없습니다. 안 골라도 같은 결과예요.`;
}

export function Failure({ message }: { message: string }) {
  return (
    <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] leading-relaxed text-red-900 dark:bg-red-950/40 dark:text-red-200">
      경로를 찾지 못했습니다. 출발지나 도착지 주변에 차로 갈 수 있는 도로가 없을 수 있습니다.
      <br />
      <span className="opacity-70">{message}</span>
    </p>
  );
}
