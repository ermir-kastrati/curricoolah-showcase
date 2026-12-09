import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Für Route Handler: pro Request ein neuer Client mit den Cookies des Users,
// d.h. alle Queries laufen mit seinen Rechten (RLS greift auch hier).
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // In manchen Kontexten nicht setzbar; der Proxy erneuert die Session.
          }
        },
      },
    },
  );
}
