/**
 * 길 페이지가 바뀌었다고 검색엔진에 알린다. 배포한 뒤에 실행한다.
 *   npx tsx scripts/indexnow.ts https://easy-route-weld.vercel.app
 *
 * 키는 비밀이 아니다. public/<키>.txt 로 공개해서 사이트 주인임을 확인받는 값이다.
 * 구글은 IndexNow 를 받지 않아 서치 콘솔에서 따로 요청해야 한다.
 */
import { readdirSync } from 'node:fs';
import { ROADS } from '../lib/roads';

const base = process.argv[2]?.replace(/\/$/, '');
const key = readdirSync('public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, -4);
if (!base || !key) throw new Error('사이트 주소나 public/<키>.txt 가 없습니다');

const body = JSON.stringify({
  host: new URL(base).host,
  key,
  keyLocation: `${base}/${key}.txt`,
  urlList: [base, `${base}/practice`, `${base}/road`, ...ROADS.map((r) => `${base}/road/${r.slug}`)],
});

async function submit() {
  for (const url of ['https://searchadvisor.naver.com/indexnow', 'https://api.indexnow.org/indexnow']) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    console.log(new URL(url).host, res.status, (await res.text()).slice(0, 200));
  }
}
submit();
