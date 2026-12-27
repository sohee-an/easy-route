'use client';

import { useMemo, useState } from 'react';
import { Compare } from './Compare';
import { RouteMap } from './RouteMap';
import { RoutePreview } from './RoutePreview';
import { RetryTags } from './RetryTags';
import { TagResults } from './TagResults';
import { returnHref, type Search } from '@/lib/query';
import type { ChoiceView } from '@/lib/view';

/**
 * 예습 → 걸리는 것 빼기 → 비교 순서. 선택지부터 늘어놓으면 고를 근거가 없다.
 * 넓은 화면에서는 지도를 왼쪽에 고정해 위험 지점을 읽으면서 핀 위치를 볼 수 있게 한다.
 */
export function ResultView({
  choices,
  search,
  primary,
  parking,
}: {
  choices: ChoiceView[];
  search: Search;
  primary: number;
  parking: React.ReactNode;
}) {
  const [selected, setSelected] = useState(primary);
  const [all, setAll] = useState(false);
  const every = choices[selected].hazards;
  const hazards = useMemo(() => (all ? every : every.filter((h) => h.main)), [all, every]);

  return (
    <div className="md:grid md:grid-cols-[minmax(0,1fr)_380px] md:items-start md:gap-8">
      <div className="md:sticky md:top-8">
        <RouteMap
          choices={choices}
          selected={selected}
          hazards={hazards}
          origin={search.origin}
          destination={search.destination}
        />
      </div>

      <div className="mt-4 space-y-7 md:mt-0">
        <TagResults results={choices[selected].tagResults} />

        <RoutePreview
          choice={choices[selected]}
          hazards={hazards}
          expanded={all}
          onExpand={setAll}
          tagsSelected={search.tags.length > 0}
          shareTitle={`${search.originName} → ${search.destinationName}`}
          returnHref={returnHref(search)}
        />

        {parking}

        <RetryTags search={search} present={choices[selected].present} />

        <Compare
          choices={choices}
          selected={selected}
          onSelect={setSelected}
          tagsSelected={search.tags.length > 0}
        />
      </div>
    </div>
  );
}
