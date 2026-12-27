/** 길 페이지 20개가 엉뚱한 장소로 잡히지 않는지 눈으로 확인한다. */
import { buildFrontier } from '../lib/frontier';
import { geocode } from '../lib/kakao';
import { ROADS } from '../lib/roads';

async function main() {
  for (let i = 0; i < ROADS.length; i += 4) {
    const lines = await Promise.all(
      ROADS.slice(i, i + 4).map(async (r) => {
        try {
          const [a, b] = await Promise.all([geocode(r.fromQuery), geocode(r.toQuery)]);
          const { choices } = await buildFrontier(a, b);
          const c = choices[0].candidate;
          return `${r.slug} | ${a.name} (${a.address}) → ${b.name} (${b.address}) | ${(c.distance / 1000).toFixed(1)}km ${Math.round(c.duration / 60)}분 | 후보 ${choices.length} | 미확인 코드 ${c.score.unknownTypes.join(',') || '없음'}`;
        } catch (e) {
          return `${r.slug} | 실패: ${e instanceof Error ? e.message : e}`;
        }
      }),
    );
    console.log(lines.join('\n'));
  }
}
main();
