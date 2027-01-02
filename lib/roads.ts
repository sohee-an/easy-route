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

// 터미널 좌표에서 출발하면 카카오가 도로 통제(코드 105)로 막아 돌아오는 길이 안 나온다
const INCHEON_AIRPORT = '인천국제공항 제1여객터미널 단기주차장';

/** 새 길은 scripts/roads.ts 로 장소와 경로를 확인하고, 돌아오는 길도 나오는지 본 다음 넣는다. */
export const ROAD_GROUPS: { title: string; roads: Road[] }[] = [
  {
    title: '공항 가는 길',
    roads: [
      road('gangnam-incheon-airport', '강남역', '인천공항', '강남역', INCHEON_AIRPORT),
      road('hongdae-incheon-airport', '홍대입구역', '인천공항', '홍대입구역', INCHEON_AIRPORT),
      road('jamsil-incheon-airport', '잠실역', '인천공항', '잠실역', INCHEON_AIRPORT),
      road('suwon-incheon-airport', '수원역', '인천공항', '수원역', INCHEON_AIRPORT),
      road('bupyeong-incheon-airport', '부평역', '인천공항', '부평역', INCHEON_AIRPORT),
      road('seoul-station-gimpo-airport', '서울역', '김포공항', '서울역', '김포국제공항'),
      road('gangnam-gimpo-airport', '강남역', '김포공항', '강남역', '김포국제공항'),
      road('busan-gimhae-airport', '부산역', '김해공항', '부산역', '김해국제공항'),
    ],
  },
  {
    title: '서울과 수도권',
    roads: [
      road('gangnam-pangyo', '강남역', '판교역'),
      road('gangnam-jamsil', '강남역', '잠실역'),
      road('hongdae-yeouido', '홍대입구역', '여의도역'),
      road('pangyo-suwon', '판교역', '수원역'),
      road('bundang-gangnam', '서현역', '강남역'),
      road('ilsan-hongdae', '정발산역', '홍대입구역'),
      road('dongtan-gangnam', '동탄역', '강남역'),
      road('nowon-uijeongbu', '노원역', '의정부역'),
    ],
  },
  {
    title: '수도권 나들이',
    roads: [
      road('suwon-everland', '수원역', '에버랜드'),
      road('gangnam-everland', '강남역', '에버랜드'),
      road('gangnam-folk-village', '강남역', '한국민속촌'),
      road('gangnam-seoul-grand-park', '강남역', '서울대공원', '강남역', '서울대공원 과천'),
      road('gangnam-ikea-gwangmyeong', '강남역', '이케아 광명점'),
      road('jamsil-hanam-starfield', '잠실역', '스타필드 하남'),
      road('jamsil-dumulmeori', '잠실역', '두물머리'),
      road('gangnam-gapyeong', '강남역', '가평역'),
      road('hongdae-heyri', '홍대입구역', '헤이리 예술마을', '홍대입구역', '헤이리예술마을'),
      road('hongdae-ilsan-lake', '홍대입구역', '일산호수공원'),
      road('bupyeong-wolmido', '부평역', '월미도'),
      road('incheon-songdo', '부평역', '송도 센트럴파크', '부평역', '송도센트럴파크'),
    ],
  },
  {
    title: '강원',
    roads: [
      road('jamsil-chuncheon', '잠실역', '춘천역'),
      road('gangnam-sokcho', '강남역', '속초해수욕장'),
      road('gangnam-gangneung', '강남역', '강릉역'),
      road('gangneung-station-gyeongpo', '강릉역', '경포해변', '강릉역', '경포해수욕장'),
    ],
  },
  {
    title: '충청',
    roads: [
      road('daejeon-sejong', '대전역', '정부세종청사'),
      road('daejeon-yuseong', '대전역', '유성온천역'),
      road('cheonan-asan-independence-hall', '천안아산역', '독립기념관'),
      road('cheongju-airport-osong', '청주공항', '오송역', '청주국제공항'),
    ],
  },
  {
    title: '부산, 대구, 경상',
    roads: [
      road('busan-haeundae', '부산역', '해운대해수욕장'),
      road('busan-gwangalli', '부산역', '광안리해수욕장'),
      road('haeundae-lotte-world-busan', '해운대해수욕장', '롯데월드 부산', '해운대해수욕장', '롯데월드 어드벤처 부산'),
      road('gimhae-airport-seomyeon', '김해공항', '서면역', '김해국제공항', '서면역 부산'),
      road('changwon-busan', '창원중앙역', '부산역'),
      road('ulsan-taehwagang', '울산역', '태화강 국가정원', '울산역', '태화강국가정원'),
      road('gyeongju-bulguksa', '경주역', '불국사'),
      road('daegu-station-suseong', '대구역', '수성못'),
    ],
  },
  {
    title: '광주, 전라, 제주',
    roads: [
      road('gwangju-songjeong-chungjang', '광주송정역', '국립아시아문화전당'),
      road('yeosu-hyangiram', '여수엑스포역', '향일암'),
      road('jeju-airport-seongsan', '제주공항', '성산일출봉', '제주국제공항'),
      road('jeju-airport-jungmun', '제주공항', '중문관광단지', '제주국제공항'),
      road('jeju-airport-hyeopjae', '제주공항', '협재해수욕장', '제주국제공항'),
    ],
  },
];

export const ROADS = ROAD_GROUPS.flatMap((g) => g.roads);

export const findRoad = (slug: string) => ROADS.find((r) => r.slug === slug);

/** 목록의 바로 다음 길 하나(모든 길이 어디선가 이어지게), 그다음은 같은 장소가 들어간 길부터 채운다. */
export function relatedRoads(current: Road, max = 4): Road[] {
  const ends = [current.from, current.to];
  const near = (r: Road) => ends.includes(r.from) || ends.includes(r.to);
  const at = ROADS.indexOf(current);
  const next = [...ROADS.slice(at + 1), ...ROADS.slice(0, at)];
  return [next[0], ...next.slice(1).filter(near), ...next.slice(1).filter((r) => !near(r))].slice(0, max);
}
