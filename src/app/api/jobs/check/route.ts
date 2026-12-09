import { supabaseServer } from "@/lib/supabase/server";
import { fetchJobPage, linkStatus } from "@/lib/jobs/page";

export const maxDuration = 120;

/** Prüft bis zu 20 Links auf einmal: ok, tot oder ungeprüft (JavaScript-Seiten, Login-Wände). */
export async function POST(req: Request) {
  const db = await supabaseServer();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return Response.json({ error: "Nicht eingeloggt" }, { status: 401 });
  const { urls } = (await req.json()) as { urls: string[] };
  const list = [...new Set((urls ?? []).filter(Boolean))].slice(0, 20);
  const results: { url: string; link_status: "ok" | "tot" | "ungeprueft" }[] = [];
  // 5 gleichzeitig, damit kein Job-Portal uns als Bot sperrt
  for (let i = 0; i < list.length; i += 5) {
    const batch = await Promise.all(list.slice(i, i + 5).map(async (url) => ({ url, link_status: linkStatus(await fetchJobPage(url)) })));
    results.push(...batch);
  }
  return Response.json({ results });
}
