"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useTable } from "@/lib/useTable";
import type { Application, Job, Profile } from "@/lib/types";
import { NachweisView } from "@/components/views/NachweisView";
import { ErrorNote, Skeleton } from "@/components/ui";

export default function NachweisPage() {
  const apps = useTable<Application>("applications");
  const jobs = useTable<Job>("jobs");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase()
      .from("profiles")
      .select("*")
      .maybeSingle<Profile>()
      .then(({ data, error }) => {
        setProfile(data);
        setError(error?.message ?? (data ? null : "Erst ein Profil anlegen."));
      });
  }, []);

  if (error) return <ErrorNote error={error} />;
  if (!profile || apps.loading || jobs.loading) return <Skeleton rows={6} />;
  return <NachweisView apps={apps} jobs={jobs} profile={profile} />;
}
