import { searchPlace } from '@/lib/kakao';

/**
 * 장소 검색 프록시.
 *
 * REST 키를 서버에 두려고 있는 라우트다. 클라이언트에서 직접 카카오를 부르면
 * 키가 노출된다.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q')?.trim();
  if (!q) return Response.json({ places: [] });

  try {
    const places = await searchPlace(q, 8);
    return Response.json({ places });
  } catch (e) {
    const message = e instanceof Error ? e.message : '알 수 없는 오류';
    // 앱에 카카오맵/로컬 서비스가 꺼져 있으면 403이 온다. 좌표 직접 입력으로
    // 우회할 수 있으므로 화면이 죽지 않도록 구분해서 돌려준다.
    const disabled = message.includes('OPEN_MAP_AND_LOCAL');
    return Response.json(
      {
        places: [],
        error: disabled
          ? '장소 검색이 꺼져 있습니다. 카카오 developers 콘솔에서 앱의 카카오맵 서비스를 켜주세요.'
          : message,
      },
      { status: disabled ? 200 : 500 },
    );
  }
}
