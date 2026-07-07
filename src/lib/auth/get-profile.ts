import { createClient } from "@/lib/supabase/server";
import type { RolUsuario } from "@/lib/supabase/database.types";

export interface PerfilActual {
  id: string;
  email: string | null;
  nombre_completo: string;
  rol: RolUsuario;
  sector_id: string | null;
  sector_nombre: string | null;
}

/**
 * Perfil de negocio del usuario autenticado (rol + sector), para usar desde
 * Server Components. Devuelve null si no hay sesión o el perfil todavía no
 * fue creado (no debería pasar: lo crea el trigger handle_new_user).
 */
export async function getCurrentProfile(): Promise<PerfilActual | null> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("id, nombre_completo, rol, sector_id, sectores(nombre)")
    .eq("id", user.id)
    .single();

  if (!perfil) return null;

  return {
    id: perfil.id,
    email: user.email ?? null,
    nombre_completo: perfil.nombre_completo,
    rol: perfil.rol,
    sector_id: perfil.sector_id,
    sector_nombre: (perfil.sectores as unknown as { nombre: string } | null)
      ?.nombre ?? null,
  };
}
