import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Cliente con la Service Role Key: se salta RLS por completo.
// SOLO para uso server-side (jobs, futuras rutas de sincronización con
// Libertya, tareas administrativas). Nunca importar desde un componente de
// cliente ni exponer esta key con el prefijo NEXT_PUBLIC_.
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
