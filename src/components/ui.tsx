"use client";

import { Check, ChevronDown, Copy, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------------ */
/* Seitenrahmen                                                              */
/* ------------------------------------------------------------------------ */

export function PageHeader({ title, kicker, sub, actions }: { title: string; kicker?: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {kicker && <p className="mb-1 font-mono text-label uppercase text-muted">{kicker}</p>}
        <h1 className="text-display font-semibold">{title}</h1>
        {sub && <p className="mt-1 text-body text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ children, className, flush }: { children: ReactNode; className?: string; flush?: boolean }) {
  return <section className={cx("rounded-card border border-border bg-surface", !flush && "p-4", className)}>{children}</section>;
}

/** Mono-Kicker über einem Abschnitt, wie die Beschriftung auf einer Filmklappe. */
export function SectionTitle({ children, right, icon: Icon, count }: { children: ReactNode; right?: ReactNode; icon?: LucideIcon; count?: number }) {
  return (
    <div className="mb-3 flex min-h-7 items-center justify-between gap-2">
      <h2 className="flex items-center gap-1.5 font-mono text-label uppercase text-muted">
        {Icon && <Icon size={13} strokeWidth={2} aria-hidden />}
        {children}
        {count !== undefined && <span className="rounded-full bg-surface-2 px-1.5 text-text tabular-nums">{count}</span>}
      </h2>
      {right}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Bedienelemente                                                            */
/* ------------------------------------------------------------------------ */

type ButtonVariant = "default" | "primary" | "ghost" | "danger" | "subtle";
type ButtonSize = "sm" | "md" | "lg";

const BTN_VARIANT: Record<ButtonVariant, string> = {
  default: "border border-border bg-surface text-text hover:border-border-strong hover:bg-surface-2",
  primary: "bg-accent text-on-accent hover:brightness-105 active:brightness-95",
  ghost: "text-muted hover:bg-surface-2 hover:text-text",
  subtle: "bg-surface-2 text-text hover:bg-surface-3",
  danger: "text-danger hover:bg-danger-soft",
};
const BTN_SIZE: Record<ButtonSize, string> = {
  sm: "h-8 gap-1 rounded-control px-2.5 text-meta",
  md: "h-9 gap-1.5 rounded-control px-3 text-body",
  lg: "h-12 gap-2 rounded-control px-4 text-read",
};

export function Button({
  children,
  onClick,
  variant = "default",
  size = "md",
  icon: Icon,
  type = "button",
  disabled,
  title,
  className,
}: {
  children?: ReactNode;
  onClick?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  type?: "button" | "submit";
  disabled?: boolean;
  title?: string;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cx(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition disabled:pointer-events-none disabled:opacity-45",
        BTN_SIZE[size],
        BTN_VARIANT[variant],
        className,
      )}
    >
      {Icon && <Icon size={size === "lg" ? 20 : size === "sm" ? 14 : 16} strokeWidth={2} aria-hidden />}
      {children}
    </button>
  );
}

/** Quadratischer Knopf nur mit Icon; das Label ist Tooltip + Screenreader-Text. */
export function IconButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  active,
  tone = "muted",
  size = "md",
  className,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
  tone?: "muted" | "accent" | "danger";
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-control transition disabled:pointer-events-none disabled:opacity-30",
        size === "sm" ? "h-7 w-7" : "h-9 w-9",
        active ? "bg-accent-soft text-accent" : tone === "accent" ? "text-accent hover:bg-accent-soft" : tone === "danger" ? "text-muted hover:bg-danger-soft hover:text-danger" : "text-muted hover:bg-surface-2 hover:text-text",
        className,
      )}
    >
      <Icon size={size === "sm" ? 15 : 17} strokeWidth={2} aria-hidden />
    </button>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cx(
        "h-9 w-full rounded-control border border-border bg-surface px-3 text-body outline-none transition placeholder:text-faint focus:border-accent",
        props.className,
      )}
    />
  );
}

export function Select({
  value,
  onChange,
  options,
  className,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  label?: string;
}) {
  return (
    <select
      value={value}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className={cx("h-9 rounded-control border border-border bg-surface px-2 text-body outline-none transition focus:border-accent", className)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Umschalter mit 2–4 Optionen (z. B. Woche / Monat). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; icon?: LucideIcon }[];
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div role="tablist" className={cx("flex gap-0.5 rounded-control bg-surface-2 p-0.5", className)}>
      {options.map((o) => {
        const Icon = o.icon;
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className={cx(
              "flex flex-1 items-center justify-center gap-1.5 rounded-[8px] font-medium transition",
              size === "sm" ? "h-7 px-2 text-meta" : "h-8 px-3 text-body",
              on ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
            )}
          >
            {Icon && <Icon size={size === "sm" ? 13 : 15} aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Filter-Chip; mit onRemove bekommt er ein ×. */
export function Chip({ children, onRemove, onClick, active }: { children: ReactNode; onRemove?: () => void; onClick?: () => void; active?: boolean }) {
  const cls = cx(
    "inline-flex h-7 items-center gap-1 rounded-full border text-meta font-medium transition",
    active ? "border-accent/50 bg-accent-soft text-accent" : "border-border bg-surface text-text hover:border-border-strong",
    onRemove ? "pl-2.5 pr-1" : "px-2.5",
  );
  if (onClick && !onRemove)
    return (
      <button type="button" onClick={onClick} className={cls} aria-pressed={active}>
        {children}
      </button>
    );
  return (
    <span className={cls}>
      {children}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label="Filter entfernen" className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-surface-3">
          <X size={12} aria-hidden />
        </button>
      )}
    </span>
  );
}

/**
 * Text, den man direkt anklickt und bearbeitet — wie im Doc.
 * Speichert beim Verlassen des Feldes und nach kurzer Tipp-Pause.
 */
export function EditableText({
  value,
  onSave,
  placeholder,
  multiline = true,
  mono,
  className,
  autoFocus,
  onDone,
}: {
  value: string;
  onSave: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  mono?: boolean;
  className?: string;
  autoFocus?: boolean;
  /** wird nach dem Verlassen des Feldes aufgerufen (z. B. zurück zur formatierten Ansicht) */
  onDone?: () => void;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saved = useRef(value);

  // Änderungen von anderen Geräten übernehmen, solange nicht getippt wird
  useEffect(() => {
    if (!focused && value !== saved.current) {
      saved.current = value;
      setDraft(value);
    }
  }, [value, focused]);

  const commit = (v: string) => {
    clearTimeout(timer.current);
    if (v !== saved.current) {
      saved.current = v;
      onSave(v);
    }
  };

  const common = {
    value: draft,
    placeholder,
    autoFocus,
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false);
      commit(draft);
      onDone?.();
    },
    className: cx(
      "w-full resize-none rounded-lg bg-transparent px-2 py-1 outline-none transition hover:bg-surface-2 focus:bg-surface-2 placeholder:text-faint",
      mono && "font-mono text-[13px]",
      className,
    ),
  };

  if (!multiline) {
    return (
      <input
        {...common}
        onChange={(e) => {
          setDraft(e.target.value);
          clearTimeout(timer.current);
          const v = e.target.value;
          timer.current = setTimeout(() => commit(v), 800);
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      />
    );
  }
  return (
    <textarea
      {...common}
      rows={1}
      onChange={(e) => {
        setDraft(e.target.value);
        clearTimeout(timer.current);
        const v = e.target.value;
        timer.current = setTimeout(() => commit(v), 1200);
      }}
      onKeyDown={(e) => e.key === "Escape" && (e.target as HTMLTextAreaElement).blur()}
    />
  );
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback für ältere iOS-Versionen / unsichere Kontexte
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/**
 * Kopier-Knopf mit eindeutigem Feedback: wird grün, Haken, „Kopiert“.
 * `size="lg"` + `block` ist die große Variante fürs Post Kit am Handy.
 */
export function CopyButton({
  text,
  label = "Kopieren",
  size = "md",
  block,
  variant = "primary",
  className,
}: {
  text: string;
  label?: string;
  size?: ButtonSize;
  block?: boolean;
  variant?: "primary" | "default";
  className?: string;
}) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      disabled={!text}
      onClick={async () => {
        if (!(await copyText(text))) return;
        setDone(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setDone(false), 1800);
      }}
      aria-live="polite"
      className={cx(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition disabled:pointer-events-none disabled:opacity-45",
        BTN_SIZE[size],
        block && "w-full",
        done ? "animate-pop bg-posted text-surface" : variant === "primary" ? BTN_VARIANT.primary : BTN_VARIANT.default,
        className,
      )}
    >
      {done ? <Check size={size === "lg" ? 20 : 16} strokeWidth={2.5} aria-hidden /> : <Copy size={size === "lg" ? 19 : size === "sm" ? 14 : 15} aria-hidden />}
      {done ? "Kopiert" : label}
    </button>
  );
}

/* ------------------------------------------------------------------------ */
/* Status                                                                    */
/* ------------------------------------------------------------------------ */

const STATUS_STYLE: Record<string, { pill: string; dot: string }> = {
  Idee: { pill: "bg-surface-2 text-muted", dot: "bg-faint" },
  Skript: { pill: "bg-pin-soft text-pin", dot: "bg-pin" },
  Gedreht: { pill: "bg-planned-soft text-planned", dot: "bg-planned" },
  Geschnitten: { pill: "bg-planned-soft text-planned", dot: "bg-planned" },
  Gepostet: { pill: "bg-posted-soft text-posted", dot: "bg-posted" },
  offen: { pill: "bg-surface-2 text-muted", dot: "bg-faint" },
  umgesetzt: { pill: "bg-posted-soft text-posted", dot: "bg-posted" },
  verworfen: { pill: "bg-surface-2 text-faint line-through", dot: "bg-faint" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE.Idee;
  return (
    <span className={cx("inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-meta font-medium", s.pill)}>
      <span className={cx("h-1.5 w-1.5 rounded-full", s.dot)} aria-hidden />
      {status}
    </span>
  );
}

/* ------------------------------------------------------------------------ */
/* Leer, Laden, Fehler                                                       */
/* ------------------------------------------------------------------------ */

export function Empty({ children, icon: Icon, action, compact }: { children: ReactNode; icon?: LucideIcon; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx("flex flex-col items-center gap-2 rounded-card border border-dashed border-border text-center text-body text-muted", compact ? "px-3 py-3" : "px-4 py-8")}>
      {Icon && !compact && (
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-2 text-faint">
          <Icon size={18} aria-hidden />
        </span>
      )}
      <div>{children}</div>
      {action}
    </div>
  );
}

export function ErrorNote({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="mb-4 rounded-control bg-danger-soft px-3 py-2 text-body text-danger">Fehler: {error}</p>;
}

/** Platzhalter-Zeilen, solange Daten laden — gleiche Optik auf jeder Seite. */
export function Skeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cx("flex flex-col gap-2", className)} aria-busy="true" aria-label="Lädt">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton h-9 rounded-control" style={{ width: `${100 - ((i * 17) % 35)}%` }} />
      ))}
    </div>
  );
}

export function Spinner() {
  return (
    <div className="py-6">
      <div className="skeleton mb-6 h-8 w-48 rounded-control" />
      <Skeleton rows={5} />
      <span className="sr-only">Lädt …</span>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Überlagerungen                                                            */
/* ------------------------------------------------------------------------ */

/** Handy: Bottom-Sheet von unten. Mac: Dialog in der Mitte. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** breiter auf Desktop, z. B. für Detailansichten */
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--overlay)] md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className={cx(
          "animate-sheet max-h-[85vh] w-full overflow-y-auto",
          wide ? "max-w-2xl" : "max-w-md",
          " rounded-t-[20px] border border-border bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-pop md:rounded-card",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong md:hidden" aria-hidden />
        {title && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-title font-semibold">{title}</h3>
            <IconButton icon={X} label="Schließen" onClick={onClose} size="sm" />
          </div>
        )}
        {children}
        {footer && <div className="mt-4 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

/** Kleines Aufklapp-Menü an einem Knopf; schließt bei Klick daneben. */
export function Popover({
  trigger,
  children,
  align = "left",
  width = "w-72",
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "left" | "right";
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          className={cx(
            "animate-sheet absolute top-full z-40 mt-1 max-h-[70vh] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-card border border-border bg-surface p-2 shadow-pop",
            width,
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {typeof children === "function" ? children(close) : children}
        </div>
      )}
    </div>
  );
}

/** Einklappbarer Abschnitt mit Überschrift. */
export function Disclosure({
  title,
  open,
  onToggle,
  right,
  children,
  className,
}: {
  title: ReactNode;
  open: boolean;
  onToggle: () => void;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-8 min-w-0 flex-1 items-center gap-1.5 text-left">
          <ChevronDown size={16} className={cx("shrink-0 text-faint transition-transform", !open && "-rotate-90")} aria-hidden />
          {title}
        </button>
        {right}
      </div>
      {open && <div className="mt-1">{children}</div>}
    </section>
  );
}

/** Reiter über einem Inhalt, z. B. Produktion · Post Kit · Performance. */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string; icon?: LucideIcon }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="mb-4 flex gap-1 border-b border-border">
      {tabs.map((t) => {
        const Icon = t.icon;
        const on = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.value)}
            className={cx(
              "-mb-px flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-1 text-body font-medium transition md:flex-none md:px-4",
              on ? "border-accent text-text" : "border-transparent text-muted hover:text-text",
            )}
          >
            {Icon && <Icon size={15} aria-hidden />}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
