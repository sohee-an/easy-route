/**
 * 선택지 시연 — 하나를 추천하지 않고 "시간 대 난이도"의 선택지를 늘어놓는다.
 *
 *   npm run choices -- "127.1274,37.4404" "127.1112,37.3947"
 *   npm run choices -- "<출발>" "<도착>" laneChange,leftTurn
 */
import { buildFrontier } from '../lib/frontier';
import { MVP_TAGS, TAGS } from '../lib/prefs';
import { NO_REASON, reasonsOf } from '../lib/reasons';
import type { AvoidTag, Coord, ScoreResult } from '../lib/types';

try {
  process.loadEnvFile('.env');
} catch {}

const [oArg, dArg, tagArg] = process.argv.slice(2);
if (!oArg || !dArg) {
  console.error('사용법: npm run choices -- "경도,위도" "경도,위도" [tag,tag]');
  process.exit(1);
}
const parse = (s: string): Coord => {
  const m = s.match(/^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/);
  if (!m) throw new Error(`좌표 형식이 아닙니다: ${s}`);
  return { x: Number(m[1]), y: Number(m[2]) };
};
const tags = tagArg
  ? tagArg === 'all'
    ? MVP_TAGS
    : (tagArg.split(',') as AvoidTag[])
  : [];

const w = (s: string) => [...s].reduce((a, c) => a + (/[\uAC00-\uD7AF\u3000-\u303F]/.test(c) ? 2 : 1), 0);
const pad = (s: string, n: number) => s + ' '.repeat(Math.max(0, n - w(s)));
const padL = (s: string, n: number) => ' '.repeat(Math.max(0, n - w(s))) + s;

const reasons = (sc: ScoreResult) => {
  const rs = reasonsOf(sc);
  return rs.length ? rs.map((r) => `${r.label} ${r.value}`).join(', ') : NO_REASON;
};

async function main() {
  const origin = parse(oArg);
  const destination = parse(dArg);

  const f = await buildFrontier(origin, destination, tags);
  console.log(
    `\n${tags.length ? tags.map((t) => TAGS[t].label).join(' + ') + ' 을(를) 피하고 싶을 때' : '조건 없음'}` +
      `   — 후보 ${f.choices.length}개 (지배당해 버린 것 ${f.dominated}개)\n`,
  );

  console.log(pad('선택지', 16) + padL('시간', 8) + padL('거리', 8) + padL('통행료', 9) + padL('난이도', 9) + '  근거');
  console.log('─'.repeat(96));

  for (const c of f.choices) {
    const t = c.deltaDuration === 0 ? '기준' : `+${Math.round(c.deltaDuration / 60)}분`;
    const relief = c.relief <= 0.5 ? '—' : `${c.relief.toFixed(0)}% 순함`;
    console.log(
      pad(c.candidate.label, 16) +
        padL(`${Math.round(c.candidate.duration / 60)}분`, 8) +
        padL(`${(c.candidate.distance / 1000).toFixed(1)}km`, 8) +
        padL(c.candidate.toll ? `${c.candidate.toll.toLocaleString()}원` : '없음', 9) +
        padL(c.candidate.score.total.toFixed(1), 9) +
        '  ' + pad(reasons(c.candidate.score), 34) +
        (c.deltaDuration ? `  ${t} → ${relief}` : '  기준') +
        (tags.length && c.honored ? '  ✓확인됨' : '') +
        (c.unverified.length ? '  (스쿨존 확인불가)' : ''),
    );
  }
  // 확인할 수 없는 조건은 확인할 수 없다고 말한다. 확인 못 한 것을
  // "피했습니다"라고 표시하면 그게 거짓말이 된다.
  const unver = [...new Set(f.choices.flatMap((c) => c.unverified))];
  if (unver.length) {
    const rows = f.choices.filter((c) => c.unverified.length).map((c) => c.candidate.label);
    console.log(
      `
   ℹ ${unver.map((t) => TAGS[t].label).join(', ')}: ${rows.join(', ')} 에는 회피를 요청했지만` +
        ` 응답에 안내 코드가 없어 실제로 피했는지는 확인할 수 없습니다.`,
    );
  }

  // 조건을 완전히 지킨 후보가 없으면 그렇다고 말한다.
  // "피해드렸습니다"라고 해놓고 안 피한 길을 주면 그게 제일 나쁘다.
  if (tags.length && !f.choices.some((c) => c.honored)) {
    const best = f.choices.reduce((a, b) => (b.candidate.score.total < a.candidate.score.total ? b : a));
    console.log(
      `
   ⚠ ${tags.map((t) => TAGS[t].label).join('+')}을(를) 완전히 피하는 길은 없습니다.` +
        ` 가장 적은 것이 "${best.candidate.label}" — ${reasons(best.candidate.score)}`,
    );
  }
  console.log('');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
