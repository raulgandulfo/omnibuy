import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

// Cliente para Server Components / Route Handlers / Server Actions.
// Usa la cookie de sesión del usuario: respeta RLS según su rol.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // setAll fue llamado desde un Server Component sin permiso de
            // escritura de cookies. Se puede ignorar porque el middleware
            // (ver src/middleware.ts) ya se encarga de refrescar la sesión.
          }
        },
      },
    },
  );
}
