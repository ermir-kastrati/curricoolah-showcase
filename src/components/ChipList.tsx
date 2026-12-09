"use client";

import { useState } from "react";
import { Chip, cx } from "@/components/ui";

/** Liste kurzer Einträge als Chips: × entfernt, Enter im Feld fügt hinzu (Komma trennt mehrere). */
export function ChipList({
  items,
  onChange,
  placeholder = "Hinzufügen …",
  className,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const next = draft
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && !items.includes(s));
    if (next.length) onChange([...items, ...next]);
    setDraft("");
  };

  return (
    <div className={cx("flex flex-wrap items-center gap-1.5", className)}>
      {items.map((item) => (
        <Chip key={item} onRemove={() => onChange(items.filter((i) => i !== item))}>
          {item}
        </Chip>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        onBlur={add}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-7 min-w-28 flex-1 rounded-full bg-transparent px-2.5 text-meta outline-none placeholder:text-faint hover:bg-surface-2 focus:bg-surface-2"
      />
    </div>
  );
}
