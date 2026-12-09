"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

/**
 * Was eine Ansicht von einer Tabelle braucht. `useTable` (Supabase) erfüllt
 * das genauso wie `useLocalTable` (Beispieldaten auf /styleguide) — so
 * rendern dieselben Komponenten echte und Beispieldaten.
 */
export type TableApi<T extends { id: string }> = {
  rows: T[];
  loading: boolean;
  error: string | null;
  insert: (values: Partial<T>) => Promise<T | null>;
  update: (id: string, values: Partial<T>) => Promise<void> | void;
  remove: (id: string) => Promise<void> | void;
  updateMany: (ids: string[], values: Partial<T>) => Promise<void> | void;
  removeMany: (ids: string[]) => Promise<void> | void;
};

/** Tabelle nur im Speicher, für Beispieldaten ohne Datenbank. */
export function useLocalTable<T extends { id: string }>(initial: T[], defaults: Partial<T> = {}): TableApi<T> {
  const [rows, setRows] = useState(initial);
  const insert = useCallback(
    async (values: Partial<T>) => {
      const row = { ...defaults, ...values, id: `local-${Math.random().toString(36).slice(2)}` } as T;
      setRows((r) => [...r, row]);
      return row;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defaults sind konstante Beispielwerte
    [],
  );
  const update = useCallback((id: string, values: Partial<T>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...values } : x))), []);
  const remove = useCallback((id: string) => setRows((r) => r.filter((x) => x.id !== id)), []);
  const updateMany = useCallback((ids: string[], values: Partial<T>) => setRows((r) => r.map((x) => (ids.includes(x.id) ? { ...x, ...values } : x))), []);
  const removeMany = useCallback((ids: string[]) => setRows((r) => r.filter((x) => !ids.includes(x.id))), []);
  return { rows, loading: false, error: null, insert, update, remove, updateMany, removeMany };
}

const MOBILE = "(max-width: 767px)";

/** true unterhalb von 768 px (iPhone). Beim Vorrendern immer false. */
export function useIsMobile() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(MOBILE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(MOBILE).matches,
    () => false,
  );
}
