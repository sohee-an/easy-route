/**
 * 검색으로 들어오는 길 페이지 목록.
 *
 * 카카오 응답(좌표·경로)은 저장·캐싱이 금지된다는 안내가 있어 여기에는 검색어만 둔다.
 * 좌표와 경로는 페이지를 열 때마다 새로 받는다.
 */
export type Road = { slug: string; from: string; to: string; fromQuery: string; toQuery: string };

const road = (slug: string, from: string, to: string, fromQuery = from, toQuery = to): Road => ({
  slug,
  from,
  to,
  fromQuery,
  toQuery,
});

export const METRO_ROADS: Road[] = [
  road('gangnam-pangyo', '강남역', '판교역'),
  road('gangnam-jamsil', '강남역', '잠실역'),
  road('hongdae-yeouido', '홍대입구역', '여의도역'),
  road('seoul-station-gimpo-airport', '서울역', '김포공항', '서울역', '김포국제공항'),
  // 터미널 좌표에서 출발하면 카카오가 도로 통제(코드 105)로 막아 돌아오는 길이 안 나온다
  road('gangnam-incheon-airport', '강남역', '인천공항', '강남역', '인천국제공항 제1여객터미널 단기주차장'),
  road('jamsil-hanam-starfield', '잠실역', '스타필드 하남'),
  road('suwon-everland', '수원역', '에버랜드'),
  road('pangyo-suwon', '판교역', '수원역'),
  road('bundang-gangnam', '서현역', '강남역'),
  road('ilsan-hongdae', '정발산역', '홍대입구역'),
  road('incheon-songdo', '부평역', '송도 센트럴파크', '부평역', '송도센트럴파크'),
  road('gangnam-gapyeong', '강남역', '가평역'),
];

export const OTHER_ROADS: Road[] = [
  road('jamsil-chuncheon', '잠실역', '춘천역'),
  road('gangneung-station-gyeongpo', '강릉역', '경포해변', '강릉역', '경포해수욕장'),
  road('daejeon-sejong', '대전역', '정부세종청사'),
  road('daegu-station-suseong', '대구역', '수성못'),
  road('busan-haeundae', '부산역', '해운대해수욕장'),
  road('gimhae-airport-seomyeon', '김해공항', '서면역', '김해국제공항', '서면역 부산'),
  road('gwangju-songjeong-chungjang', '광주송정역', '국립아시아문화전당'),
  road('jeju-airport-seongsan', '제주공항', '성산일출봉', '제주국제공항'),
];

export const ROADS = [...METRO_ROADS, ...OTHER_ROADS];

export const findRoad = (slug: string) => ROADS.find((r) => r.slug === slug);

/** 같은 장소가 들어간 길을 먼저, 모자라면 목록 순서로 채운다. */
export function relatedRoads(current: Road, max = 4): Road[] {
  const ends = [current.from, current.to];
  const near = (r: Road) => ends.includes(r.from) || ends.includes(r.to);
  const others = ROADS.filter((r) => r !== current);
  return [...others.filter(near), ...others.filter((r) => !near(r))].slice(0, max);
}
