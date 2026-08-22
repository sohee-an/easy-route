/**
 * 우회 생성 시연 — 싫어하는 조작을 실제로 피해 돌아가는 길을 만든다.
 *
 *   npm run detour -- "127.1274,37.4404" "127.1112,37.3947"
 *   npm run detour -- "<출발>" "<도착>" laneChange
 */
import { detourAround, pickTarget } from '../lib/detour';
import { fetchCandidates } from '../lib/kakao';
import { TAGS } from '../lib/prefs';
import type { AvoidTag, Coord } from '../lib/types';

try {
  process.loadEnvFile('.env');
} catch {}

const [oArg, dArg, tagArg] = process.argv.slice(2);
if (!oArg || !dArg) {
  console.error('사용법: npm run detour -- "경도,위도" "경도,위도" [tag]');
  process.exit(1);
}
const parse = (s: string): Coord => {
  const m = s.match(/^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/);
  if (!m) throw new Error(`좌표 형식이 아닙니다: ${s}`);
  return { x: Number(m[1]), y: Number(m[2]) };
};
const tags = tagArg ? (tagArg.split(',') as AvoidTag[]) : [];

const w = (s: string) => [...s].reduce((a, c) => a + (/[\uAC00-\uD7AF\u3000-\u303F]/.test(c) ? 2 : 1), 0);
const pad = (s: string, n: number) => s + ' '.repeat(Math.max(0, n - w(s)));
const padL = (s: string, n: number) => ' '.repeat(Math.max(0, n - w(s))) + s;
const km = (m: number) => `${(m / 1000).toFixed(1)}km`;
const mn = (s: number) => `${Math.round(s / 60)}분`;

async function main() {
  const origin = parse(oArg);
  const destination = parse(dArg);
  const scoreOptions = { emphasize: tags };

  const [base] = await fetchCandidates('기본', origin, destination, {}, scoreOptions);
  console.log(
    `\n기본 경로  ${km(base.distance)}  ${mn(base.duration)}  ${base.score.total.toFixed(1)}점` +
      (tags.length ? `   (${tags.map((t) => TAGS[t].label).join('+')} 강조)` : ''),
  );

  const target = pickTarget(base, tags);
  if (!target) {
    console.log('피할 지점이 없습니다.');
    return;
  }
  console.log(
    `피할 지점  ${target.label}  ${target.points.toFixed(1)}점 (전체의 ${((target.points / base.score.total) * 100).toFixed(0)}%)` +
      `  "${target.guidance}"\n`,
  );

  const d = await detourAround(origin, destination, base, target, scoreOptions);
  if (d.candidates.length === 0) {
    console.log(`우회 실패 — 시도한 경유지가 전부 같은 지점으로 되돌아왔습니다 (${d.returned}개).`);
    return;
  }

  console.log(pad('후보', 16) + padL('거리', 8) + padL('시간', 7) + padL('점수', 8) + padL('vs 기본', 10) + '  판정');
  console.log('─'.repeat(64));
  console.log(pad('기본', 16) + padL(km(base.distance), 8) + padL(mn(base.duration), 7) + padL(base.score.total.toFixed(1), 8) + padL('—', 10));
  for (const c of d.candidates) {
    const diff = ((c.score.total - base.score.total) / base.score.total) * 100;
    console.log(
      pad(c.label, 16) + padL(km(c.distance), 8) + padL(mn(c.duration), 7) +
        padL(c.score.total.toFixed(1), 8) + padL(`${diff >= 0 ? '+' : ''}${diff.toFixed(0)}%`, 10) +
        '  ' + (diff < -5 ? '★ 더 순함' : diff > 5 ? '더 어려움' : '차이 없음'),
    );
  }
  console.log(`\n같은 지점으로 되돌아온 시도: ${d.returned}개`);
  console.log('');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
