/**
 * 사용자 선택 시연 — 조건을 고르면 무엇이 달라지는지 본다.
 *
 *   npm run plan -- "127.1274,37.4404" "127.1112,37.3947"
 *   npm run plan -- "<출발>" "<도착>" motorway,uturn
 */
import { plan } from '../lib/plan';
import { SCORE_TAGS, API_TAGS, TAGS } from '../lib/prefs';
import type { AvoidTag, Coord } from '../lib/types';

try {
  process.loadEnvFile('.env');
} catch {}

const argv = process.argv.slice(2);
const [oArg, dArg, tagArg] = argv;
if (!oArg || !dArg) {
  console.error('사용법: npm run plan -- "경도,위도" "경도,위도" [tag,tag]');
  process.exit(1);
}
const parse = (s: string): Coord => {
  const m = s.match(/^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/);
  if (!m) throw new Error(`좌표 형식이 아닙니다: ${s}`);
  return { x: Number(m[1]), y: Number(m[2]) };
};

const w = (s: string) => [...s].reduce((a, c) => a + (/[\uAC00-\uD7AF\u3000-\u303F]/.test(c) ? 2 : 1), 0);
const pad = (s: string, n: number) => s + ' '.repeat(Math.max(0, n - w(s)));
const padL = (s: string, n: number) => ' '.repeat(Math.max(0, n - w(s))) + s;
const km = (m: number) => `${(m / 1000).toFixed(1)}km`;
const mn = (s: number) => `${Math.round(s / 60)}분`;
const sign = (n: number, f: (v: number) => string) => (n > 0 ? '+' : n < 0 ? '−' : '±') + f(Math.abs(n));

/** 조건을 하나씩 골랐을 때 무슨 일이 나는지 비교한다. */
const CASES: AvoidTag[][] = [[], ...[...API_TAGS, ...SCORE_TAGS].map((t) => [t])];

async function main() {
  const origin = parse(oArg);
  const destination = parse(dArg);
  const only = tagArg ? (tagArg.split(',') as AvoidTag[]) : null;
  const cases = only ? [only] : CASES;

  console.log(
    '\n' + pad('고른 조건', 18) + pad('종류', 8) + padL('거리', 8) + padL('시간', 7) +
      padL('점수', 8) + '  ' + pad('추천 후보', 16) + '역제안',
  );
  console.log('─'.repeat(96));

  for (const tags of cases) {
    const p = await plan(origin, destination, tags);
    const r = p.recommended;
    const name = tags.length ? tags.map((t) => TAGS[t].label).join('+') : '(없음)';
    const kind = tags.length === 0 ? '—' : TAGS[tags[0]].api ? 'API' : '채점';
    const c = p.counter;
    console.log(
      pad(name, 18) + pad(kind, 8) +
        padL(km(r.distance), 8) + padL(mn(r.duration), 7) + padL(r.score.total.toFixed(1), 8) +
        '  ' + pad(r.label, 16) +
        (c
          ? `${c.broke.map((t) => TAGS[t].label).join(',')} 허용하면 −${c.gain.toFixed(0)}% ` +
            `(${sign(c.deltaDistance, km)}, ${sign(c.deltaDuration, mn)}` +
            (c.deltaToll ? `, 통행료 ${sign(c.deltaToll, (v) => v.toLocaleString() + '원')}` : '') + ')'
          : '—'),
    );
  }
  console.log('');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
