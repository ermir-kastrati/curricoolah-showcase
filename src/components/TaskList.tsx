"use client";

import { ArrowDown, ArrowRight, ArrowUp, CheckSquare, ChevronRight, Pin, X } from "lucide-react";
import { useState } from "react";
import { orderBetween } from "@/lib/useTable";
import type { TableApi } from "@/lib/table";
import type { Task } from "@/lib/types";
import { Button, Card, cx, EditableText, Empty, ErrorNote, IconButton, SectionTitle } from "@/components/ui";

/** To-dos oder Merkzettel (wie im Spielfilmtyp Studio). Bekommt die ganze tasks-Tabelle und filtert selbst. */
export function TaskList({ table: t, kind, title }: { table: TableApi<Task>; kind: "todo" | "merken"; title: string }) {
  const [draft, setDraft] = useState("");
  const [showDone, setShowDone] = useState(false);

  const mine = t.rows.filter((r) => r.kind === kind);
  const open = mine.filter((r) => !r.done).sort((a, b) => a.sort_order - b.sort_order);
  const done = mine.filter((r) => r.done);

  async function add() {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    await t.insert({ kind, text, done: false, sort_order: orderBetween(undefined, open[0]?.sort_order) });
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= open.length) return;
    // neuen Platz zwischen den Nachbarn am Ziel berechnen
    const target = dir === -1 ? orderBetween(open[j - 1]?.sort_order, open[j].sort_order) : orderBetween(open[j].sort_order, open[j + 1]?.sort_order);
    t.update(open[i].id, { sort_order: target });
  }

  return (
    <Card>
      <SectionTitle icon={kind === "todo" ? CheckSquare : Pin} count={open.length}>
        {title}
      </SectionTitle>
      <ErrorNote error={t.error && /tasks|schema cache|does not exist/i.test(t.error) ? "Die Tabelle für Aufgaben fehlt noch: Migration 0002 im Supabase SQL Editor einspielen." : t.error} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="mb-1"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={kind === "todo" ? "Neues To-do …" : "Merken …"}
          aria-label={kind === "todo" ? "Neues To-do" : "Merken"}
          className="h-9 w-full rounded-control border border-dashed border-border bg-transparent px-3 text-body outline-none placeholder:text-faint focus:border-solid focus:border-accent"
        />
      </form>
      {!t.loading && open.length === 0 && (
        <Empty compact>{kind === "todo" ? "Nichts offen. Stark." : "Nichts gemerkt."}</Empty>
      )}
      <ul className="flex flex-col">
        {open.map((task, i) => (
          <li key={task.id} className="group flex items-start gap-1 border-b border-border/70 py-0.5 last:border-0">
            {kind === "todo" ? (
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => t.update(task.id, { done: true })}
                className="mt-2.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
                aria-label="Erledigt"
              />
            ) : (
              <span className="mt-3.5 h-1 w-1 shrink-0 rounded-full bg-faint" aria-hidden />
            )}
            <EditableText value={task.text} onSave={(text) => t.update(task.id, { text })} className="py-1.5 text-body" />
            <div className="flex shrink-0 pt-0.5 opacity-100 transition md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
              <IconButton size="sm" icon={ArrowUp} label="Nach oben" onClick={() => move(i, -1)} disabled={i === 0} />
              <IconButton size="sm" icon={ArrowDown} label="Nach unten" onClick={() => move(i, 1)} disabled={i === open.length - 1} />
              {kind === "merken" && (
                <IconButton size="sm" icon={ArrowRight} label="Zum To-do machen" onClick={() => t.update(task.id, { kind: "todo", sort_order: -Date.now() / 1000 })} />
              )}
              <IconButton size="sm" tone="danger" icon={X} label="Löschen" onClick={() => t.remove(task.id)} />
            </div>
          </li>
        ))}
      </ul>
      {done.length > 0 && (
        <div className="mt-2">
          <button className="flex items-center gap-1 text-meta text-muted hover:text-text" onClick={() => setShowDone(!showDone)} aria-expanded={showDone}>
            <ChevronRight size={14} className={cx("transition-transform", showDone && "rotate-90")} aria-hidden />
            {done.length} erledigt
          </button>
          {showDone && (
            <ul className="mt-1">
              {done.map((task) => (
                <li key={task.id} className="flex items-center gap-2 py-1 text-body text-faint line-through">
                  <input type="checkbox" checked onChange={() => t.update(task.id, { done: false })} className="h-4 w-4 accent-[var(--accent)]" aria-label="Wieder öffnen" />
                  <span className="flex-1">{task.text}</span>
                </li>
              ))}
              <li>
                <Button variant="ghost" size="sm" className="mt-1" onClick={() => done.forEach((d) => t.remove(d.id))}>
                  Erledigte löschen
                </Button>
              </li>
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}
