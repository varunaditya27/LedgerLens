"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

/** The session's own copy, so values still work when the browser refuses to save them. */
const memory = new Map<string, string>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};

/**
 * A value kept in the browser's local storage. The server and the first paint see `fallback`, then the saved value
 * appears. `blocked` turns true if the browser refuses to save (private mode, full disk, storage turned off).
 */
export function useLocal<T>(key: string, fallback: T): [T, (v: T) => void, boolean] {
  const [blocked, setBlocked] = useState(false);
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      const mem = memory.get(key);
      if (mem !== undefined) return mem;
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const value = useMemo(() => {
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);
  const set = useCallback(
    (v: T) => {
      const json = JSON.stringify(v);
      memory.set(key, json);
      try {
        window.localStorage.setItem(key, json);
        setBlocked(false);
      } catch {
        setBlocked(true);
      }
      emit();
    },
    [key],
  );
  return [value, set, blocked];
}
