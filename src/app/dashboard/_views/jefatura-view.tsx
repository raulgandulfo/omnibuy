import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section, EmptyState } from "@/components/dashboard/section";
import { formatCurrency, formatDate } from "@/lib/format";
import type { PerfilActual } from "@/lib/auth/get-profile";

function inicioDeMes() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
}

export async function JefaturaView({ perfil }: { perfil: PerfilActual }) {
  const supabase = await createClient();

  if (!perfil.sector_id) {
    return (
      <Section title="Falta asignar sector">
        <p className="text-sm text-slate-500">
          Tu usuario tiene rol Jefatura pero no tiene un sector asignado.
          Pedile a un administrador que lo complete en Supabase (tabla
          perfiles).
        </p>
      </Section>
    );
  }

  const [{ data: pendientes }, { data: presupuestos }] = await Promise.all([
    supabase
      .from("solicitudes")
      .select(
        "id, numero, fecha_necesidad, monto_estimado, observaciones, proyectos(nombre), solicitante:perfiles!solicitudes_solicitante_id_fkey(nombre_completo)",
      )
      .eq("sector_id", perfil.sector_id)
      .eq("estado", "pendiente_aprobacion_jefatura")
      .order("created_at", { ascending: true }),
    supabase
      .from("presupuestos_subfamilia")
      .select("id, monto_asignado, monto_consumido, subfamilias(nombre)")
      .eq("sector_id", perfil.sector_id)
      .eq("periodo", inicioDeMes()),
  ]);

  const items = pendientes ?? [];
  const presupuestosMes = presupuestos ?? [];
  const sinSaldo = presupuestosMes.filter(
    (p) => p.monto_consumido >= p.monto_asignado,
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Aprobaciones de {perfil.sector_nombre}
        </h1>
        <p className="text-sm text-slate-500">
          Solicitudes de tu sector a la espera de tu firma y estado del
          presupuesto mensual.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Pendientes de tu aprobación"
          value={String(items.length)}
          tone={items.length > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Subfamilias sin saldo"
          value={String(sinSaldo)}
          tone={sinSaldo > 0 ? "danger" : "success"}
        />
      </div>

      <Section
        title="Solicitudes pendientes de aprobación"
        description="Se aprueban si hay saldo disponible en el presupuesto o proyecto asignado."
      >
        {items.length === 0 ? (
          <EmptyState message="No tenés solicitudes pendientes de aprobar." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Número</th>
                  <th className="py-2 pr-4">Solicitante</th>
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
        title="Presupuesto del mes por subfamilia"
        description="Cupo asignado vs. consumido en el mes en curso."
      >
        {presupuestosMes.length === 0 ? (
          <EmptyState message="Todavía no se cargó presupuesto para este mes." />
        ) : (
          <div className="space-y-3">
            {presupuestosMes.map((p) => {
              const porcentaje = p.monto_asignado > 0
                ? Math.min(100, Math.round((p.monto_consumido / p.monto_asignado) * 100))
                : 0;
              const agotado = p.monto_consumido >= p.monto_asignado;
              return (
                <div key={p.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">
                      {p.subfamilias?.nombre ?? "-"}
                    </span>
                    <span className="text-slate-500">
                      {formatCurrency(p.monto_consumido)} /{" "}
                      {formatCurrency(p.monto_asignado)}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${agotado ? "bg-red-500" : "bg-emerald-500"}`}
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
