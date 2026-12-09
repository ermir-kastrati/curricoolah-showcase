"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase/client";
import { Logo } from "@/components/AppShell";
import { Button, Input } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setError(error.message === "Invalid login credentials" ? "E-Mail oder Passwort stimmt nicht." : error.message);
    else {
      router.replace("/");
      router.refresh();
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <Logo />
      <h1 className="mt-6 text-display font-semibold tracking-tight">Willkommen zurück</h1>
      <p className="mt-1 text-body text-muted">Jobs finden, Bewerbungen schreiben, den Überblick behalten.</p>
      {!supabaseConfigured ? (
        <p className="mt-4 text-sm text-muted">Supabase ist noch nicht verbunden (.env.local fehlt).</p>
      ) : (
        <form onSubmit={login} className="mt-6 flex flex-col gap-3">
          <Input type="email" autoComplete="email" placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input type="password" autoComplete="current-password" placeholder="Passwort" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" variant="primary" disabled={busy}>
            Einloggen
          </Button>
        </form>
      )}
    </main>
  );
}
