import { useSyncExternalStore } from 'react';
import { MVP_TAGS } from './prefs';
import type { AvoidTag } from './types';

/**
 * 어려워하는 것은 사람마다 다르고 잘 안 바뀐다. 한 번 고르면 다음 검색에도 그대로 쓴다.
 * 이 기기에만 남고 서버로 따로 모으지 않는다.
 */
const KEY = 'easy-route:avoid';
const NONE: AvoidTag[] = [];

let current: AvoidTag[] | null = null;
const listeners = new Set<() => void>();

function read(): AvoidTag[] {
  if (current) return current;
  try {
    const raw = (localStorage.getItem(KEY) ?? '').split(',');
    current = MVP_TAGS.filter((t) => raw.includes(t));
  } catch {
    current = NONE; // 저장을 막아둔 브라우저에서도 고르기는 돼야 한다
  }
  return current;
}

export function toggleSavedTag(tag: AvoidTag) {
  const now = read();
  current = now.includes(tag) ? now.filter((t) => t !== tag) : [...now, tag];
  try {
    localStorage.setItem(KEY, current.join(','));
  } catch {
    // 저장이 안 되면 이번 검색에만 쓴다
  }
  listeners.forEach((l) => l());
}

export function useSavedTags(): AvoidTag[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => NONE,
  );
}
