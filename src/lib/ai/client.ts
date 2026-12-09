"use client";

export type AiKind = "profile_from_cv" | "job_analyze" | "application_draft" | "application_translate" | "company_address";

export class AiError extends Error {
  constructor(
    message: string,
    public data: Record<string, unknown>,
  ) {
    super(message);
  }
}

export async function runAi<T, X = Record<string, unknown>>(kind: AiKind, extra?: Record<string, unknown>): Promise<{ result: T; runId: string | null } & X> {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind, ...extra }),
  });
  const data = await res.json().catch(() => ({ error: `Fehler ${res.status}` }));
  if (!res.ok) throw new AiError(data.error ?? "KI-Fehler", data);
  return data;
}

export function markAccepted(runId: string | null, accepted = true) {
  if (!runId) return;
  fetch("/api/ai", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ runId, accepted }) });
}
