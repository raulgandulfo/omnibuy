import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SubfamiliaLibertya } from "./types";

/**
 * Punto de enchufe: sincroniza el plan de cuentas (subfamilias) desde
 * Libertya. Mismo patrón que sync-proveedores.ts: upsert por `libertya_id`.
 *
 * Ojo: `articulos.subfamilia_id` referencia esta tabla, así que borrar una
 * subfamilia que ya tiene artículos va a fallar por la FK. Si Libertya
 * elimina/inactiva una subfamilia, marcarla `activo: false` en vez de
 * borrarla.
 */
export async function syncSubfamiliasDesdeLibertya(
  subfamilias: SubfamiliaLibertya[],
) {
  if (subfamilias.length === 0) {
    return { actualizadas: 0 };
  }

  const supabase = createAdminClient();

  const { error, count } = await supabase
    .from("subfamilias")
    .upsert(
      subfamilias.map((sf) => ({
        libertya_id: sf.libertya_id,
        codigo: sf.codigo,
        nombre: sf.nombre,
        activo: sf.activo,
        origen: "libertya" as const,
      })),
      { onConflict: "libertya_id", count: "exact" },
    );

  if (error) throw error;

  return { actualizadas: count ?? subfamilias.length };
}
