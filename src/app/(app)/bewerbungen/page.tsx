"use client";

import Link from "next/link";
import { ClipboardList, Send, Trash2 } from "lucide-react";
import { useTable } from "@/lib/useTable";
import { confirmDelete, placeholders } from "@/lib/applications";
import { scoreTone } from "@/lib/jobs/analyze";
import { APPLICATION_STATUS, type Application, type Job } from "@/lib/types";
import { Button, Card, cx, Empty, ErrorNote, IconButton, PageHeader, Skeleton } from "@/components/ui";
import { useRouter } from "next/navigation";

export default function BewerbungenPage() {
  const apps = useTable<Application>("applications", { order: [{ column: "updated_at", ascending: false }] });
  const jobs = useTable<Job>("jobs");
  const label = (s: string) => APPLICATION_STATUS.find((x) => x.value === s)?.label ?? s;
  const jobOf = (id: string) => jobs.rows.find((j) => j.id === id);
  const router = useRouter();
  const remove = (a: Application) => {
    const j = jobOf(a.job_id);
    if (!confirmDelete(a, [j?.company, j?.title].filter(Boolean).join(" – ") || "Bewerbung")) return;
    apps.remove(a.id);
    // Stelle zurück auf „Gemerkt“, falls sie noch auf „Bewerben“ steht
    if (j?.status === "bewerben") jobs.update(j.id, { status: "gemerkt" });
  };

  return (
    <>
      <PageHeader
        title="Bewerbungen"
        sub="Jede Bewerbung mit Status, Anschreiben und Lebenslauf."
        actions={
          <Button icon={ClipboardList} onClick={() => router.push("/bewerbungen/nachweis")}>
            Bewerbungsübersicht
          </Button>
        }
      />
      <ErrorNote error={apps.error ?? jobs.error} />
      {apps.loading || jobs.loading ? (
        <Skeleton rows={4} />
      ) : apps.rows.length === 0 ? (
        <Empty icon={Send}>Noch keine Bewerbung. Öffne unter Jobs eine Stelle und klick auf „Bewerben“: Claude schreibt Anschreiben und Lebenslauf dazu.</Empty>
      ) : (
        <Card flush>
          <ul className="divide-y divide-border">
            {apps.rows.map((a) => {
              const j = jobOf(a.job_id);
              const open = placeholders(a.cover_letter);
              return (
                <li key={a.id} className="flex items-center transition hover:bg-surface-2">
                  <Link href={`/bewerbungen/${a.id}`} className="flex min-w-0 flex-1 flex-col gap-1 py-3 pl-4 md:flex-row md:items-center md:gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-body font-medium">{j?.title || "Stelle"}</div>
                      <div className="truncate text-meta text-muted">
                        {[j?.company, a.sent_at && `gesendet ${new Date(a.sent_at).toLocaleDateString("de-DE")}`, a.follow_up_at && !["absage", "angebot", "zurueckgezogen"].includes(a.status) && `nachfassen ${new Date(a.follow_up_at).toLocaleDateString("de-DE")}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {j?.match_score != null && <span className={cx("rounded-full px-2 py-0.5 text-meta tabular-nums", scoreTone(j.match_score))}>{j.match_score}</span>}
                      {a.status === "entwurf" && open > 0 && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-meta text-accent">{open} ✏️</span>}
                      <span className="rounded-full bg-surface-2 px-2 py-0.5 text-meta">{label(a.status)}</span>
                    </div>
                  </Link>
                  <IconButton icon={Trash2} label={a.status === "entwurf" ? "Entwurf löschen" : "Bewerbung löschen"} tone="danger" size="sm" onClick={() => remove(a)} className="mx-2" />
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
