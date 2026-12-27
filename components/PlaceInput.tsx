'use client';

import { useEffect, useRef, useState } from 'react';
import type { Coord, Place } from '@/lib/types';

export type Picked = { name: string; coord: Coord };

/** "127.11,37.39" 처럼 좌표를 직접 넣은 경우. 장소 검색이 막혔을 때의 우회로다. */
function asCoord(text: string): Coord | null {
  const m = text.trim().match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/);
  if (!m) return null;
  const [a, b] = [Number(m[1]), Number(m[2])];
  // 국내 기준으로 경도가 위도보다 크다 — 순서가 바뀌어 들어와도 받아준다
  return a > b ? { x: a, y: b } : { x: b, y: a };
}

type Props = {
  label: string;
  value: Picked | null;
  onChange: (p: Picked | null) => void;
  onSearchError: (message: string) => void;
  showLocate?: boolean;
};

export function PlaceInput({ label, value, onChange, onSearchError, showLocate }: Props) {
  const [text, setText] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const query = value ? '' : text.trim();
  const searchable = query.length >= 2 && !asCoord(query);

  useEffect(() => {
    if (!searchable) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setBusy(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = (await res.json()) as { places: Place[]; error?: string };
        if (data.error) onSearchError(data.error);
        setPlaces(data.places);
      } catch {
        onSearchError('장소 검색에 실패했습니다.');
      } finally {
        setBusy(false);
      }
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query, searchable, onSearchError]);

  // 검색어가 비었거나 좌표를 입력 중이면 이전 결과를 안 보여준다.
  // effect 안에서 비우면 렌더가 한 번 더 돌아서 렌더 시점에 걸러낸다.
  const visible = searchable ? places : [];

  function locate() {
    if (!navigator.geolocation) return onSearchError('이 브라우저는 현위치를 지원하지 않습니다.');
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        onChange({ name: '현위치', coord: { x: pos.coords.longitude, y: pos.coords.latitude } });
      },
      () => {
        setBusy(false);
        onSearchError('현위치를 가져오지 못했습니다. 위치 권한을 확인해 주세요.');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  if (value) {
    return (
      <div className="flex min-h-14 items-center gap-3 px-4">
        <span className="shrink-0 text-[14px] font-semibold text-accent">{label}</span>
        <span className="min-w-0 flex-1 truncate text-[16px] font-medium">{value.name}</span>
        <button
          type="button"
          onClick={() => {
            onChange(null);
            setText('');
          }}
          className="shrink-0 rounded-lg px-2.5 py-2 text-[13px] text-sub hover:bg-tile"
        >
          변경
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex min-h-14 items-center gap-3 px-4">
        <span className="shrink-0 text-[14px] font-semibold text-accent">{label}</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            const c = asCoord(text);
            if (c) onChange({ name: text.trim(), coord: c });
            else if (places[0]) onChange({ name: places[0].name, coord: { x: places[0].x, y: places[0].y } });
          }}
          aria-label={label}
          placeholder="장소 이름 또는 좌표"
          className="min-w-0 flex-1 bg-transparent text-[16px] outline-none focus-visible:outline-none placeholder:text-sub"
        />
        {busy && <span className="shrink-0 text-xs text-sub">…</span>}
        {showLocate && (
          <button
            type="button"
            onClick={locate}
            className="shrink-0 rounded-lg bg-tile px-2.5 py-2 text-[13px] font-medium hover:bg-line"
          >
            현위치
          </button>
        )}
      </div>

      {visible.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-line bg-paper shadow-[0_12px_32px_rgb(20_40_30/0.14)]">
          {visible.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onChange({ name: p.name, coord: { x: p.x, y: p.y } })}
                className="block w-full px-4 py-2.5 text-left hover:bg-tile"
              >
                <div className="text-[16px] font-medium">{p.name}</div>
                <div className="truncate text-xs text-sub">{p.roadAddress || p.address}</div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {asCoord(text) && (
        <p className="mt-1 px-4 pb-3 text-[13px] text-sub">좌표로 인식했습니다. Enter를 누르면 적용됩니다.</p>
      )}
    </div>
  );
}
