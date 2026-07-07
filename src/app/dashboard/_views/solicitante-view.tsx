import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section, EmptyState } from "@/components/dashboard/section";
import { EstadoBadge } from "@/components/dashboard/estado-badge";
import { formatCurrency, formatDate } from "@/lib/format";
import type { PerfilActual } from "@/lib/auth/get-profile";
import type { EstadoSolicitud } from "@/lib/supabase/database.types";

const EN_CURSO: EstadoSolicitud[] = [
  "borrador",
  "pendiente_stock",
  "pendiente_cotizacion",
  "pendiente_aprobacion_jefatura",
  "pendiente_aprobacion_gerencia",
];
const EN_COMPRA: EstadoSolicitud[] = ["aprobada", "en_compra", "ingresada_almacen"];
const FINALIZADAS: EstadoSolicitud[] = ["recibida_conforme", "cerrada"];

export async function SolicitanteView({ perfil }: { perfil: PerfilActual }) {
  const supabase = await createClient();

  const { data: solicitudes } = await supabase
    .from("solicitudes")
    .select(
      "id, numero, estado, fecha_necesidad, monto_estimado, created_at, sectores(nombre), proyectos(nombre)",
    )
    .eq("solicitante_id", perfil.id)
    .order("created_at", { ascending: false })
    .limit(20);

  const items = solicitudes ?? [];
  const enCurso = items.filter((s) => EN_CURSO.includes(s.estado)).length;
  const enCompra = items.filter((s) => EN_COMPRA.includes(s.estado)).length;
  const finalizadas = items.filter((s) => FINALIZADAS.includes(s.estado)).length;
  const rechazadas = items.filter((s) => s.estado === "rechazada").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Mis solicitudes
        </h1>
        <p className="text-sm text-slate-500">
          Requerimientos que cargaste y su estado en el circuito.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="En curso" value={String(enCurso)} tone="warning" />
        <StatCard label="En compra" value={String(enCompra)} />
        <StatCard
          label="Recibidas / Cerradas"
          value={String(finalizadas)}
          tone="success"
        />
        <StatCard
          label="Rechazadas"
          value={String(rechazadas)}
          tone={rechazadas > 0 ? "danger" : "default"}
        />
      </div>

      <Section
        title="Últimas solicitudes"
        description="Las 20 más recientes, de más nueva a más vieja."
      >
        {items.length === 0 ? (
          <EmptyState message="Todavía no cargaste ninguna solicitud." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Número</th>
                  <th className="py-2 pr-4">Sector</th>
                  <th className="py-2 pr-4">Proyecto</th>
                  <th className="py-2 pr-4">Necesidad</th>
                  <th className="py-2 pr-4">Monto est.</th>
                  <th className="py-2 pr-4">Estado</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className="border-b border-slate-50">
                    <td className="py-2 pr-4 font-medium text-slate-700">
                      {s.numero}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {s.sectores?.nombre ?? "-"}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {s.proyectos?.nombre ?? "-"}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {formatDate(s.fecha_necesidad)}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {formatCurrency(s.monto_estimado)}
                    </td>
                    <td className="py-2 pr-4">
                      <EstadoBadge estado={s.estado} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
