import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrdenCompraLibertya } from "./types";

/**
 * Punto de enchufe: Etapa 4 del manual de arquitectura.
 *
 * Hoy Compras genera la OC a mano en Libertya, tipeando `solicitudes.numero`
 * (ej. "REQ-000105") en el campo Referencia, y sube el PDF a mano en la UI
 * de OmniBuy. Cuando exista integración, este es el lugar para automatizar
 * ese paso: Libertya (o un proceso intermedio) llama a esta función con el
 * número de OC y el importe total, y acá se valida contra lo autorizado y
 * se deja la solicitud en 'en_compra'.
 *
 * El control de desvío de precio (bloqueo si el importe de la OC supera lo
 * cotizado/autorizado) se resuelve acá mismo, antes del update.
 */
export async function registrarOrdenCompraDesdeLibertya(
  oc: OrdenCompraLibertya,
) {
  const supabase = createAdminClient();

  const { data: solicitud, error: fetchError } = await supabase
    .from("solicitudes")
    .select("id, monto_autorizado, monto_estimado, estado")
    .eq("numero", oc.referencia_omnibuy)
    .single();

  if (fetchError || !solicitud) {
    throw new Error(
      `No se encontró ninguna solicitud con numero=${oc.referencia_omnibuy}`,
    );
  }

  const montoAutorizado = solicitud.monto_autorizado ?? solicitud.monto_estimado ?? 0;
  if (montoAutorizado > 0 && oc.importe_total > montoAutorizado) {
    // Desvío de precio: no se aplica el cambio automáticamente. Queda para
    // que Gerencia lo revise manualmente en la solicitud.
    throw new Error(
      `Desvío de precio: la OC ${oc.numero_oc} ($${oc.importe_total}) supera lo autorizado ($${montoAutorizado}) para ${oc.referencia_omnibuy}`,
    );
  }

  const { error: updateError } = await supabase
    .from("solicitudes")
    .update({
      estado: "en_compra",
      oc_referencia_libertya: oc.numero_oc,
      oc_pdf_url: oc.pdf_url ?? null,
    })
    .eq("id", solicitud.id);

  if (updateError) throw updateError;

  return { solicitudId: solicitud.id };
}
