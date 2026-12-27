'use client';

import { useEffect, useRef, useState } from 'react';
import type { Hazard } from '@/lib/hazard';
import type { ChoiceView } from '@/lib/view';
import type { Coord } from '@/lib/types';

/** SDK에서 실제로 쓰는 것만 좁게 선언한다. */
type KakaoLatLng = object;
type KakaoBounds = { extend: (ll: KakaoLatLng) => void };
type KakaoPolyline = { setOptions: (o: Record<string, unknown>) => void; setZIndex: (z: number) => void };
type KakaoMap = {
  setBounds: (b: KakaoBounds, ...pad: number[]) => void;
  /** 컨테이너 크기가 바뀌면 이걸 불러야 타일이 다시 맞는다 */
  relayout: () => void;
};
type KakaoOverlay = { setMap: (m: KakaoMap | null) => void };
type KakaoMaps = {
  load: (cb: () => void) => void;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new () => KakaoBounds;
  Map: new (el: HTMLElement, opts: Record<string, unknown>) => KakaoMap;
  Polyline: new (opts: Record<string, unknown>) => KakaoPolyline;
  CustomOverlay: new (opts: Record<string, unknown>) => KakaoOverlay;
};
declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

const SDK_ID = 'kakao-maps-sdk';

/** 재탐색마다 스크립트를 새로 넣으면 안 된다. */
function loadSdk(appKey: string): Promise<KakaoMaps> {
  return new Promise((resolve, reject) => {
    if (window.kakao?.maps) return resolve(window.kakao.maps);

    const existing = document.getElementById(SDK_ID) as HTMLScriptElement | null;
    const script = existing ?? document.createElement('script');
    const onLoad = () => {
      if (!window.kakao?.maps) return reject(new Error('SDK 로드 실패'));
      window.kakao.maps.load(() => resolve(window.kakao!.maps));
    };

    if (existing) {
      script.addEventListener('load', onLoad, { once: true });
      script.addEventListener('error', () => reject(new Error('SDK 요청 실패')), { once: true });
      return;
    }

    script.id = SDK_ID;
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${appKey}&autoload=false`;
    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', () => reject(new Error('SDK 요청 실패')), { once: true });
    document.head.appendChild(script);
  });
}

const ACTIVE = '#1d6b4a';
const IDLE = '#8a978f';

type Props = {
  choices: ChoiceView[];
  selected: number;
  /** 목록에 지금 보이는 지점들. 번호가 목록과 같아야 한다 */
  hazards: Hazard[];
  origin: Coord;
  destination: Coord;
};

export function RouteMap({ choices, selected, hazards, origin, destination }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const lines = useRef<KakaoPolyline[]>([]);
  const pins = useRef<KakaoOverlay[]>([]);
  const map = useRef<KakaoMap | null>(null);
  /** 경로 전체가 보이게 맞춘다. 크기가 바뀔 때도 다시 불러야 출발지가 밖으로 안 밀린다 */
  const fit = useRef<() => void>(() => {});
  const sdk = useRef<KakaoMaps | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  // 지도는 비동기로 뜬다. 핀 그리는 effect 가 먼저 돌면 아무것도 안 찍히고,
  // 의존성이 안 바뀌어 다시 돌지도 않는다
  const [ready, setReady] = useState(0);
  const appKey = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

  useEffect(() => {
    if (!appKey) return;
    let dead = false;

    loadSdk(appKey)
      .then((maps) => {
        if (dead || !box.current) return;

        const m = new maps.Map(box.current, {
          center: new maps.LatLng(destination.y, destination.x),
          level: 6,
        });
        map.current = m;
        sdk.current = maps;
        const bounds = new maps.LatLngBounds();

        lines.current = choices.map((c, i) => {
          const pts = c.path.map(([x, y]) => new maps.LatLng(y, x));
          pts.forEach((p) => bounds.extend(p));
          const line = new maps.Polyline({
            map: m,
            path: pts,
            strokeWeight: 5,
            strokeColor: i === selected ? ACTIVE : IDLE,
            strokeOpacity: i === selected ? 0.95 : 0.5,
            strokeStyle: 'solid',
          });
          line.setZIndex(i === selected ? 10 : 1);
          return line;
        });

        for (const [p, name] of [
          [origin, '출발'],
          [destination, '도착'],
        ] as const) {
          const ll = new maps.LatLng(p.y, p.x);
          bounds.extend(ll);
          const el = document.createElement('div');
          el.className = 'rounded-full bg-[#1d6b4a] px-2.5 py-1 text-[12px] font-bold text-white shadow';
          el.textContent = name;
          new maps.CustomOverlay({ map: m, position: ll, content: el, yAnchor: 1.7, zIndex: 30 });
        }

        fit.current = () => m.setBounds(bounds, 40, 24, 24, 24);
        fit.current();
        setReady((n) => n + 1);
      })
      .catch((e: Error) => {
        if (!dead) setFailed(e.message);
      });

    return () => {
      dead = true;
    };
    // 경로가 바뀌면 통째로 다시 그린다. 선택 변경은 아래 effect 가 색만 바꾼다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appKey, choices, origin, destination]);

  // 화면을 돌리면 컨테이너 크기가 바뀐다. relayout() 없이는 타일과 선이 옛 크기로 남는다
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      map.current?.relayout();
      fit.current();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready]);

  useEffect(() => {
    lines.current.forEach((line, i) => {
      line.setOptions({
        strokeColor: i === selected ? ACTIVE : IDLE,
        strokeOpacity: i === selected ? 0.95 : 0.5,
      });
      line.setZIndex(i === selected ? 10 : 1);
    });

    // 고른 경로에만 찍는다. 전부 찍으면 경고가 아니라 소음이 된다
    const maps = sdk.current;
    const m = map.current;
    pins.current.forEach((p) => p.setMap(null));
    pins.current = [];
    if (!maps || !m) return;

    pins.current = hazards.map((h, i) => {
      const el = document.createElement('div');
      el.className = [
        'flex h-6 w-6 items-center justify-center rounded-full border-2 border-white',
        'text-[11px] font-bold text-white shadow',
        h.tight ? 'bg-[#b93226]' : 'bg-[#a34a07]',
      ].join(' ');
      el.textContent = String(i + 1);
      el.title = [h.toward, h.label, h.advice].filter(Boolean).join('. ');
      return new maps.CustomOverlay({
        map: m,
        position: new maps.LatLng(h.y, h.x),
        content: el,
        zIndex: 20,
      });
    });
  }, [selected, hazards, ready]);

  const problem = appKey ? failed : '지도 키가 없습니다 (NEXT_PUBLIC_KAKAO_JS_KEY).';
  const origin_ = typeof window === 'undefined' ? '' : window.location.origin;

  if (problem) {
    return (
      <div className="rounded-2xl bg-tile px-4 py-5 text-[13px] leading-relaxed text-sub">
        <p className="font-medium text-ink">지도를 불러오지 못했습니다.</p>
        {process.env.NODE_ENV === 'development' && (
          <>
            <p className="mt-1.5 text-sub">
              카카오 developers → <span className="whitespace-nowrap">앱 설정 → 플랫폼 → Web</span> 에 아래 주소를
              등록해야 합니다.
            </p>
            <code className="mt-2 block rounded-lg bg-tile px-2.5 py-1.5 font-mono text-[12px] text-ink">
              {origin_}
            </code>
          </>
        )}
        <p className="mt-2 text-[12px] text-sub">경로 비교와 안내 링크는 지도 없이도 그대로 됩니다.</p>
      </div>
    );
  }

  return (
    <div className="map-tone overflow-hidden rounded-2xl bg-tile">
      <div ref={box} className="h-72 w-full md:h-[62vh]" />
    </div>
  );
}
