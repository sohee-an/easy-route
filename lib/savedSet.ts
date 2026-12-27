import { useSyncExternalStore } from 'react';

/** 고른 것들을 이 기기에만 남겨 다음에도 쓴다. 서버로 따로 모으지 않는다. */
export function createSavedSet<T extends string>(key: string, allowed: readonly T[]) {
  const NONE: T[] = [];
  let current: T[] | null = null;
  const listeners = new Set<() => void>();

  function read(): T[] {
    if (current) return current;
    try {
      const raw = (localStorage.getItem(key) ?? '').split(',');
      current = allowed.filter((v) => raw.includes(v));
    } catch {
      current = NONE; // 저장을 막아둔 브라우저에서도 고르기는 돼야 한다
    }
    return current;
  }

  function toggle(value: T) {
    const now = read();
    current = now.includes(value) ? now.filter((v) => v !== value) : [...now, value];
    try {
      localStorage.setItem(key, current.join(','));
    } catch {
      // 저장이 안 되면 이번에만 쓴다
    }
    listeners.forEach((l) => l());
  }

  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };

  return { toggle, useSaved: () => useSyncExternalStore(subscribe, read, () => NONE) };
}
