import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ProveedorLibertya } from "./types";

/**
 * Punto de enchufe: sincroniza el maestro de proveedores desde Libertya.
 *
 * Quién la llama todavía no está definido (puede ser un cron, un webhook
 * que dispare Libertya al dar de alta un proveedor, o un botón "Sincronizar"
 * en el panel de admin) — por eso vive separada de cualquier trigger
 * concreto. Hace upsert por `libertya_id`, que es la clave estable entre
 * ambos sistemas; nunca pisa proveedores cargados a mano (origen = 'local').
 */
export async function syncProveedoresDesdeLibertya(
  proveedores: ProveedorLibertya[],
) {
  if (proveedores.length === 0) {
    return { actualizados: 0 };
  }

  const supabase = createAdminClient();

  const { error, count } = await supabase
    .from("proveedores")
    .upsert(
      proveedores.map((p) => ({
        libertya_id: p.libertya_id,
        razon_social: p.razon_social,
        cuit: p.cuit ?? null,
        condicion_pago: p.condicion_pago ?? null,
        email: p.email ?? null,
        telefono: p.telefono ?? null,
        activo: p.activo,
        origen: "libertya" as const,
      })),
      { onConflict: "libertya_id", count: "exact" },
    );

  if (error) throw error;

  return { actualizados: count ?? proveedores.length };
}
