import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section, EmptyState } from "@/components/dashboard/section";
import { formatCurrency, formatDate } from "@/lib/format";
import type { PerfilActual } from "@/lib/auth/get-profile";

export async function GerenciaView({}: { perfil: PerfilActual }) {
  const supabase = await createClient();

  const [{ data: escaladas }, { data: proyectos }] = await Promise.all([
    supabase
      .from("solicitudes")
      .select(
        "id, numero, fecha_necesidad, monto_estimado, observaciones, sectores(nombre), proyectos(nombre), solicitante:perfiles!solicitudes_solicitante_id_fkey(nombre_completo)",
      )
      .eq("estado", "pendiente_aprobacion_gerencia")
      .order("created_at", { ascending: true }),
    supabase
      .from("proyectos")
      .select("id, codigo, nombre, presupuesto_total, presupuesto_consumido, estado")
      .order("created_at", { ascending: false }),
  ]);

  const items = escaladas ?? [];
  const listaProyectos = proyectos ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Excepciones y proyectos
        </h1>
        <p className="text-sm text-slate-500">
          Aprobaciones que superan el presupuesto ordinario y seguimiento de
          inversión por proyecto.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Escaladas a tu firma"
          value={String(items.length)}
          tone={items.length > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Proyectos abiertos"
          value={String(listaProyectos.filter((p) => p.estado === "abierto").length)}
        />
      </div>

      <Section
        title="Solicitudes por autorizar (excepción)"
        description="Llegan acá porque no hay saldo ordinario o superan el límite de Jefatura."
      >
        {items.length === 0 ? (
          <EmptyState message="No hay solicitudes esperando tu autorización." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Número</th>
                  <th className="py-2 pr-4">Solicitante</th>
                  <th className="py-2 pr-4">Sector</th>
                  <th className="py-2 pr-4">Proyecto</th>
                  <th className="py-2 pr-4">Necesidad</th>
                  <th className="py-2 pr-4">Monto est.</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className="border-b border-slate-50">
                    <td className="py-2 pr-4 font-medium text-slate-700">
                      {s.numero}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {s.solicitante?.nombre_completo ?? "-"}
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section
        title="Seguimiento de proyectos"
        description="Presupuesto total asignado vs. consumido acumulado."
      >
        {listaProyectos.length === 0 ? (
          <EmptyState message="Todavía no hay proyectos cargados." />
        ) : (
          <div className="space-y-3">
            {listaProyectos.map((p) => {
              const porcentaje = p.presupuesto_total > 0
                ? Math.min(100, Math.round((p.presupuesto_consumido / p.presupuesto_total) * 100))
                : 0;
              return (
                <div key={p.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">
                      {p.codigo} · {p.nombre}
                      {p.estado === "cerrado" && (
                        <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-600">
                          Cerrado
                        </span>
                      )}
                    </span>
                    <span className="text-slate-500">
                      {formatCurrency(p.presupuesto_consumido)} /{" "}
                      {formatCurrency(p.presupuesto_total)} ({porcentaje}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${porcentaje >= 100 ? "bg-red-500" : "bg-indigo-500"}`}
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}
