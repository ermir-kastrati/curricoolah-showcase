import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Läuft vor jeder Seite: erneuert die Supabase-Session und schickt
// nicht eingeloggte Besucher auf /login. Die eigentliche Absicherung der
// Daten macht Row Level Security in der Datenbank.
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next(); // Setup-Hinweis zeigt die App selbst

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims);
  const path = request.nextUrl.pathname;

  const preview = process.env.NODE_ENV !== "production" && path.startsWith("/vorschau");
  if (!loggedIn && path !== "/login" && !path.startsWith("/api/") && !preview) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (loggedIn && path === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return response;
}

export const config = {
  // Statische Dateien und Icons brauchen keinen Login
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|manifest.webmanifest|.*\\.(?:svg|png|jpg|webp|txt)$).*)"],
};
