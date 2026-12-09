"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase/client";

type Options = {
  order?: { column: string; ascending?: boolean }[];
  /** Spalte = Wert, z.B. { kind: "todo" } */
  match?: Record<string, string | number | boolean | null>;
  /** Live-Updates von anderen Geräten (Supabase Realtime) */
  live?: boolean;
};

/**
 * Lädt eine Tabelle, hält sie live synchron und bietet optimistische
 * Schreib-Operationen. Optimistisch = die UI ändert sich sofort, die
 * Datenbank zieht im Hintergrund nach; bei Fehler wird neu geladen.
 */
export function useTable<T extends { id: string }>(table: string, opts: Options = {}) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const optsKey = JSON.stringify(opts);

  const load = useCallback(async () => {
    const { order = [], match } = JSON.parse(optsKey) as Options;
    let q = supabase().from(table).select("*");
    if (match) {
      for (const [k, v] of Object.entries(match)) q = v === null ? q.is(k, null) : q.eq(k, v);
    }
    for (const o of order) q = q.order(o.column, { ascending: o.ascending ?? true });
    const { data, error } = await q;
    if (error) setError(error.message);
    else {
      setError(null);
      setRows((data ?? []) as T[]);
    }
    setLoading(false);
  }, [table, optsKey]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch from Supabase
    load();
    if ((JSON.parse(optsKey) as Options).live === false) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase()
      .channel(`${table}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => {
        clearTimeout(timer);
        timer = setTimeout(load, 250);
      })
      .subscribe();
    return () => {
      clearTimeout(timer);
      supabase().removeChannel(channel);
    };
  }, [table, optsKey, load]);

  const insert = useCallback(
    async (values: Partial<T>) => {
      const { data, error } = await supabase().from(table).insert(values as Record<string, unknown>).select().single();
      if (error) {
        setError(error.message);
        return null;
      }
      setRows((r) => [...r, data as T]);
      return data as T;
    },
    [table],
  );

  const update = useCallback(
    async (id: string, values: Partial<T>) => {
      setRows((r) => r.map((row) => (row.id === id ? { ...row, ...values } : row)));
      const { error } = await supabase().from(table).update(values as Record<string, unknown>).eq("id", id);
      if (error) {
        setError(error.message);
        load();
      }
    },
    [table, load],
  );

  const remove = useCallback(
    async (id: string) => {
      setRows((r) => r.filter((row) => row.id !== id));
      const { error } = await supabase().from(table).delete().eq("id", id);
      if (error) {
        setError(error.message);
        load();
      }
    },
    [table, load],
  );

  /** Mehrere Zeilen auf einmal ändern (eine Abfrage), z. B. Ideen verschieben */
  const updateMany = useCallback(
    async (ids: string[], values: Partial<T>) => {
      if (!ids.length) return;
      const set = new Set(ids);
      setRows((r) => r.map((row) => (set.has(row.id) ? { ...row, ...values } : row)));
      const { error } = await supabase().from(table).update(values as Record<string, unknown>).in("id", ids);
      if (error) {
        setError(error.message);
        load();
      }
    },
    [table, load],
  );

  const removeMany = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;
      const set = new Set(ids);
      setRows((r) => r.filter((row) => !set.has(row.id)));
      const { error } = await supabase().from(table).delete().in("id", ids);
      if (error) {
        setError(error.message);
        load();
      }
    },
    [table, load],
  );

  return { rows, setRows, loading, error, reload: load, insert, update, remove, updateMany, removeMany };
}

/** Sortierwert zwischen zwei Nachbarn — so muss beim Umsortieren nur eine Zeile geschrieben werden. */
export function orderBetween(before?: number, after?: number) {
  if (before === undefined && after === undefined) return 1000;
  if (before === undefined) return (after as number) - 1000;
  if (after === undefined) return before + 1000;
  return (before + after) / 2;
}
