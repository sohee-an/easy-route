import type {
  Candidate,
  Coord,
  DirectionsResponse,
  Guide,
  Place,
  Road,
  Route,
  RouteOptions,
  ScoreOptions,
} from './types';
import { scoreRoute } from './score';
import type { Parking } from './parking';

const NAVI = 'https://apis-navi.kakaomobility.com/v1/directions';
const NAVI_WP = 'https://apis-navi.kakaomobility.com/v1/waypoints/directions';
const LOCAL = 'https://dapi.kakao.com/v2/local/search/keyword.json';
const LOCAL_CATEGORY = 'https://dapi.kakao.com/v2/local/search/category.json';
/** 길을 보는 데 꼭 필요한 정보는 아니라 늦으면 뺀다. */
const PARKING_TIMEOUT_MS = 3000;

function restKey(): string {
  const key = process.env.KAKAO_REST_KEY;
  if (!key) throw new Error('KAKAO_REST_KEY 가 없습니다 (.env 확인)');
  return key;
}

/**
 * 후보를 Promise.all 로 부르므로 하나만 늘어져도 화면 전체가 기다린다.
 * 실측에서 71초가 찍혔다. 끊고 그 후보만 버리는 편이 낫다.
 */
const TIMEOUT_MS = 8000;
/** 우회 후보는 여러 개를 덤으로 찾는 것이다. 하나가 늦다고 사람을 8초씩 세워두지 않는다. */
const DETOUR_TIMEOUT_MS = 3500;

async function kakaoFetch(url: string, timeoutMs = TIMEOUT_MS): Promise<unknown> {
  const res = await fetch(url, {
    headers: { Authorization: `KakaoAK ${restKey()}` },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`카카오 API ${res.status}: ${body.slice(0, 300)}`);
  }
  return JSON.parse(body);
}

/** 좌표는 x=경도, y=위도. */
export async function searchPlace(
  query: string,
  size = 5,
  near?: { at: Coord; radius: number; timeoutMs?: number },
): Promise<Place[]> {
  const around = near ? `&x=${near.at.x}&y=${near.at.y}&radius=${near.radius}` : '';
  const url = `${LOCAL}?query=${encodeURIComponent(query)}&size=${size}${around}`;
  const json = (await kakaoFetch(url, near?.timeoutMs)) as {
    documents: Array<{
      id: string;
      place_name: string;
      address_name: string;
      road_address_name: string;
      x: string;
      y: string;
    }>;
  };
  return json.documents.map((d) => ({
    id: d.id,
    name: d.place_name,
    address: d.address_name,
    roadAddress: d.road_address_name,
    x: Number(d.x),
    y: Number(d.y),
  }));
}

/** 도착지에서 가까운 순서로 주차장을 찾는다. 자리와 요금은 카카오가 주지 않는다. */
export async function parkingAround(at: Coord, radius: number): Promise<Parking[]> {
  const url = `${LOCAL_CATEGORY}?category_group_code=PK6&x=${at.x}&y=${at.y}&radius=${radius}&sort=distance&size=15`;
  const json = (await kakaoFetch(url, PARKING_TIMEOUT_MS)) as {
    documents: Array<{ id: string; place_name: string; category_name: string; distance: string; x: string; y: string }>;
  };
  return json.documents.map((d) => ({
    id: d.id,
    name: d.place_name,
    isPublic: d.category_name.includes('공영주차장'),
    meters: Number(d.distance),
    x: Number(d.x),
    y: Number(d.y),
  }));
}

export async function geocode(query: string): Promise<Place> {
  const [first] = await searchPlace(query, 1);
  if (!first) throw new Error(`장소를 찾지 못했습니다: ${query}`);
  return first;
}

export function directionsUrl(
  origin: Coord,
  destination: Coord,
  opts: RouteOptions = {},
): string {
  const params = new URLSearchParams({
    origin: `${origin.x},${origin.y}`,
    destination: `${destination.x},${destination.y}`,
    priority: opts.priority ?? 'RECOMMEND',
    alternatives: String(opts.alternatives ?? false),
    road_details: String(opts.roadDetails ?? true),
    car_type: '1',
    car_fuel: 'GASOLINE',
  });
  // 복수 회피 조건은 파이프로 잇는다
  if (opts.avoid?.length) params.set('avoid', opts.avoid.join('|'));
  return `${NAVI}?${params.toString()}`;
}

export async function getDirections(
  origin: Coord,
  destination: Coord,
  opts: RouteOptions = {},
): Promise<DirectionsResponse> {
  return (await kakaoFetch(
    directionsUrl(origin, destination, opts),
    opts.timeoutMs,
  )) as DirectionsResponse;
}

/**
 * 경유지를 심어 경로를 강제한다. avoid 옵션에 없는 것(차로 변경·골목)을 피하는 유일한 방법.
 * 응답은 경유지에서 섹션이 쪼개져 오는데, scoreRoute 가 섹션별로 처리하므로 road_index 는 그대로 맞는다.
 */
export async function getWaypointDirections(
  origin: Coord,
  destination: Coord,
  waypoints: Coord[],
  opts: RouteOptions = {},
): Promise<DirectionsResponse> {
  const body: Record<string, unknown> = {
    origin,
    destination,
    waypoints: waypoints.map((w, i) => ({ name: `w${i + 1}`, x: w.x, y: w.y })),
    priority: opts.priority ?? 'RECOMMEND',
    road_details: opts.roadDetails ?? true,
    car_type: 1,
    car_fuel: 'GASOLINE',
  };
  if (opts.avoid?.length) body.avoid = opts.avoid;

  const res = await fetch(NAVI_WP, {
    method: 'POST',
    headers: { Authorization: `KakaoAK ${restKey()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(DETOUR_TIMEOUT_MS),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`카카오 경유지 API ${res.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text) as DirectionsResponse;
}

export function flattenGuides(route: Route): Guide[] {
  return (route.sections ?? []).flatMap((s) => s.guides ?? []);
}

export function flattenRoads(route: Route): Road[] {
  return (route.sections ?? []).flatMap((s) => s.roads ?? []);
}

export function toCandidate(
  label: string,
  options: RouteOptions,
  route: Route,
  scoreOptions: ScoreOptions = {},
): Candidate {
  return {
    label,
    options,
    distance: route.summary?.distance ?? 0,
    duration: route.summary?.duration ?? 0,
    toll: route.summary?.fare?.toll ?? 0,
    score: scoreRoute(route.sections ?? [], scoreOptions),
    guides: flattenGuides(route),
    roads: flattenRoads(route),
  };
}

export async function fetchCandidates(
  label: string,
  origin: Coord,
  destination: Coord,
  options: RouteOptions = {},
  scoreOptions: ScoreOptions = {},
): Promise<Candidate[]> {
  const res = await getDirections(origin, destination, options);
  const ok = res.routes.filter((r) => r.result_code === 0);
  if (ok.length === 0) {
    const msg = res.routes[0]?.result_msg ?? '경로 없음';
    throw new Error(`${label}: ${msg} (code ${res.routes[0]?.result_code})`);
  }
  return ok.map((r, i) =>
    toCandidate(ok.length > 1 ? `${label} #${i + 1}` : label, options, r, scoreOptions),
  );
}
