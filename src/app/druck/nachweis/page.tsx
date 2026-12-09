"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import type { Application, Job, Profile } from "@/lib/types";
import { defaultRange, nachweisRows } from "@/lib/nachweis";
import { NachweisDoc } from "@/components/NachweisDoc";

function Druck() {
  const q = useSearchParams();
  const [data, setData] = useState<{ apps: Application[]; jobs: Job[]; profile: Profile } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const db = supabase();
      const [{ data: apps, error: e1 }, { data: jobs, error: e2 }, { data: profile }] = await Promise.all([
        db.from("applications").select("*"),
        db.from("jobs").select("*"),
        db.from("profiles").select("*").maybeSingle<Profile>(),
      ]);
      if (e1 || e2 || !profile) return setError(e1?.message ?? e2?.message ?? "Profil fehlt");
      setData({ apps: (apps ?? []) as Application[], jobs: (jobs ?? []) as Job[], profile });
    })();
  }, []);

  if (error) return <p style={{ padding: 24 }}>{error}</p>;
  if (!data) return <p style={{ padding: 24 }}>Lädt …</p>;
  const range = defaultRange(data.apps);
  const from = q.get("von") || range.from;
  const to = q.get("bis") || range.to;
  const rows = nachweisRows(data.apps, data.jobs, from, to);
  const name = `${data.profile.full_name} – Übersicht Bewerbungen ${from} bis ${to}`;

  return (
    <div className="druck">
      <style>{`
        @page { size: A4 landscape; margin: 12mm 14mm; }
        html, body { background: #e9e6e1 !important; }
        .druck .bar { position: sticky; top: 0; display: flex; gap: 12px; align-items: center; justify-content: center; padding: 10px; background: #1a1a1a; color: #fff; font: 13px system-ui; z-index: 10; }
        .druck .bar button { background: #8a5a3b; color: #fff; border: 0; border-radius: 8px; padding: 6px 14px; font-weight: 600; cursor: pointer; }
        .druck .page { width: 297mm; min-height: 210mm; margin: 16px auto; padding: 12mm 14mm; background: #fff; box-shadow: 0 2px 16px rgba(0,0,0,.15); }
        @media print {
          html, body { background: #fff !important; }
          .druck .bar { display: none; }
          .druck .page { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none; }
        }
      `}</style>
      <div className="bar">
        <button onClick={() => { document.title = name; window.print(); }}>Drucken / als PDF speichern</button>
        <span>{rows.length} Bewerbungen</span>
      </div>
      <div className="page">
        <NachweisDoc rows={rows} profile={data.profile} from={from} to={to} showLearning={q.get("wb") !== "0"} />
      </div>
    </div>
  );
}

export default function DruckNachweis() {
  return (
    <Suspense>
      <Druck />
    </Suspense>
  );
}
