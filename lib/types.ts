/** API 는 x=경도, y=위도. 딥링크 스킴은 반대 순서다. */
export type Coord = { x: number; y: number };

export type Place = {
  id: string;
  name: string;
  address: string;
  roadAddress: string;
  x: number;
  y: number;
};

// ── 길찾기 API 응답 ────────────────────────────────────────────────

export type Guide = {
  name: string;
  x: number;
  y: number;
  /** 직전 안내 지점부터의 거리(m). */
  distance: number;
  duration: number;
  type: number;
  guidance: string;
  road_index: number;
};

export type Road = {
  name: string;
  distance: number;
  duration: number;
  traffic_speed: number;
  traffic_state: number;
  vertexes: number[];
};

export type Section = {
  distance: number;
  duration: number;
  bound?: unknown;
  roads?: Road[];
  guides?: Guide[];
};

export type RouteSummary = {
  origin: { name: string; x: number; y: number };
  destination: { name: string; x: number; y: number };
  waypoints: unknown[];
  priority: string;
  fare: { taxi: number; toll: number };
  distance: number;
  duration: number;
};

export type Route = {
  result_code: number;
  result_msg: string;
  summary?: RouteSummary;
  sections?: Section[];
};

export type DirectionsResponse = {
  trans_id: string;
  routes: Route[];
};

// ── 채점 ──────────────────────────────────────────────────────────

/** 안내 지점 하나가 총점에 기여한 내역. 근거 표시도 이 데이터를 쓴다. */
export type ScoreHit = {
  index: number;
  type: number;
  label: string;
  guidance: string;
  distance: number;
  /** 출발지부터의 누적 거리(m) */
  atMeters: number;
  weight: number;
  rush: number;
  /** 진입 직전 도로의 등급 — 차로를 몇 번 옮겨야 하는지의 대리 지표 */
  roadClass: RoadClass;
  /** 도로 등급 배수 (왼쪽 계열 조작에만 적용) */
  laneScale: number;
  points: number;
  x: number;
  y: number;
};

/** 도로명 접미사로 판정한 등급. 도로명주소법 시행령 기준. */
export type RoadClass = '고속' | '대로' | '로' | '길' | '번길' | '미상';

export type AlleyHit = {
  name: string;
  roadClass: RoadClass;
  meters: number;
  points: number;
  /** 가장 긴 조각의 중간 지점 — 우회 대상으로 쓴다 */
  at: Coord;
  /** 그 조각의 진행 방향 (수직 오프셋 계산용) */
  dir: [Coord, Coord];
};

export type ScoreResult = {
  total: number;
  hits: ScoreHit[];
  counts: Record<number, number>;
  guideCount: number;
  /** 코드표에 없어 채점하지 못한 type 들 */
  unknownTypes: number[];
  guidePoints: number;
  alleyPoints: number;
  /** 골목으로 센 거리(m). 출발·도착 접속 구간은 뺀다. */
  alleyMeters: number;
  alleyHits: AlleyHit[];
};

/** 정의는 lib/prefs.ts. */
export type AvoidTag =
  | 'uturn'
  | 'motorway'
  | 'toll'
  | 'schoolzone'
  | 'laneChange'
  | 'leftTurn'
  | 'roundabout'
  | 'merge'
  | 'underpass'
  | 'alley';

/** 각 장치의 효과를 따로 재려고 끌 수 있게 뒀다 (scripts/ablate.ts). */
export type ScoreOptions = {
  laneScaling?: boolean;
  alleyPenalty?: boolean;
  /** 사용자가 고른 축 — 해당 가중치를 올린다. */
  emphasize?: AvoidTag[];
  /** 강조 배수 (기본 2) */
  emphasisFactor?: number;
};

// ── 후보 ──────────────────────────────────────────────────────────

export type Priority = 'RECOMMEND' | 'TIME' | 'DISTANCE';
export type Avoid = 'ferries' | 'toll' | 'motorway' | 'schoolzone' | 'uturn';

export type RouteOptions = {
  /** 많이 부를 때는 늦는 하나를 오래 기다리지 않고 끊는다. */
  timeoutMs?: number;
  priority?: Priority;
  avoid?: Avoid[];
  alternatives?: boolean;
  roadDetails?: boolean;
};

export type Candidate = {
  label: string;
  options: RouteOptions;
  distance: number;
  duration: number;
  toll: number;
  score: ScoreResult;
  guides: Guide[];
  roads: Road[];
};
