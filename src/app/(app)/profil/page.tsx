"use client";

import { useCallback, useEffect, useState } from "react";
import { FileUp, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import type { Doc, Profile } from "@/lib/types";
import { useTable } from "@/lib/useTable";
import { ProfileView } from "@/components/views/ProfileView";
import { CvImport } from "@/components/CvImport";
import { Attachments } from "@/components/Attachments";
import { Button, Empty, ErrorNote, PageHeader, Skeleton } from "@/components/ui";

const BLANK: Omit<Profile, "user_id" | "updated_at"> = {
  full_name: "",
  headline: "",
  summary: "",
  location: "",
  email: "",
  phone: "",
  links: [],
  languages: [],
  skills: [],
  soft_skills: [],
  hobbies: [],
  experience: [],
  education: [],
  learning: [],
  search: {},
};

export default function ProfilPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const docs = useTable<Doc>("documents", { order: [{ column: "sort_order" }], live: false });

  useEffect(() => {
    supabase()
      .from("profiles")
      .select("*")
      .maybeSingle()
      .then(({ data, error }) => {
        setProfile(data as Profile | null);
        setError(error?.message ?? null);
        setLoading(false);
      });
  }, []);

  // Sofort anzeigen, dann speichern. Gibt es noch kein Profil, wird es angelegt.
  const save = useCallback(
    async (patch: Partial<Profile>) => {
      const db = supabase();
      if (!profile) {
        const { data, error } = await db.from("profiles").insert({ ...BLANK, ...patch }).select("*").single();
        setError(error?.message ?? null);
        if (data) setProfile(data as Profile);
        return;
      }
      setProfile((p) => (p ? { ...p, ...patch } : p));
      const { error } = await db.from("profiles").update(patch).eq("user_id", profile.user_id);
      setError(error ? `Nicht gespeichert: ${error.message}` : null);
    },
    [profile],
  );

  if (loading) return <Skeleton rows={6} />;

  return (
    <>
      <ErrorNote error={error} />
      {profile ? (
        <>
          <ProfileView profile={profile} save={save} onImport={() => setImporting(true)} />
          <div id="anlagen" className="mt-4 scroll-mt-4">
            <Attachments table={docs} />
          </div>
        </>
      ) : (
        <>
          <PageHeader title="Profil" sub="Die Fakten über dich. Daraus entstehen Match-Score, Anschreiben, Lebenslauf und Website." />
          <Empty
            icon={UserRound}
            action={
              <Button variant="primary" icon={FileUp} onClick={() => setImporting(true)}>
                Lebenslauf einlesen
              </Button>
            }
          >
            Noch kein Profil. Lies deinen Lebenslauf ein, Claude füllt die Felder.
          </Empty>
        </>
      )}
      <CvImport open={importing} onClose={() => setImporting(false)} current={profile} onApply={save} />
    </>
  );
}
