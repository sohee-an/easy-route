'use client';

import { Analytics } from '@vercel/analytics/next';

/**
 * 방문자 수. 결과 주소에는 출발지와 도착지 좌표가 들어 있어 집 위치가 드러날 수 있으므로
 * 주소의 ? 뒤는 떼고 보낸다.
 */
export function VisitorCount() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />;
}
