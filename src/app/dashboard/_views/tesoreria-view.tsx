import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section, EmptyState } from "@/components/dashboard/section";
import { formatCurrency, formatDate } from "@/lib/format";
import type { PerfilActual } from "@/lib/auth/get-profile";

function inicioDeSemana(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function TesoreriaView({}: { perfil: PerfilActual }) {
  const supabase = await createClient();

  const { data: cerradas } = await supabase
    .from("solicitudes")
    .select(
      "id, numero, monto_autorizado, monto_estimado, factura_numero, factura_vencimiento, sectores(nombre), proyectos(nombre)",
    )
    .eq("estado", "cerrada")
    .not("factura_vencimiento", "is", null)
    .order("factura_vencimiento", { ascending: true });

  const items = cerradas ?? [];
  const totalProyectado = items.reduce(
    (acc, s) => acc + (s.monto_autorizado ?? s.monto_estimado ?? 0),
    0,
  );

  const porSemana = new Map<string, number>();
  for (const s of items) {
    if (!s.factura_vencimiento) continue;
    const inicio = inicioDeSemana(new Date(s.factura_vencimiento));
    const key = inicio.toISOString().slice(0, 10);
    porSemana.set(key, (porSemana.get(key) ?? 0) + (s.monto_autorizado ?? s.monto_estimado ?? 0));
  }
  const semanas = Array.from(porSemana.entries()).sort(([a], [b]) => a.localeCompare(b));
  const maxSemana = Math.max(1, ...semanas.map(([, monto]) => monto));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Flujo de fondos proyectado
        </h1>
        <p className="text-sm text-slate-500">
          Compromisos con ciclo completo (facturados y con vencimiento
          cargado), listos para planificar el pago en Libertya.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Compromisos con luz verde"
          value={String(items.length)}
        />
        <StatCard
          label="Monto total proyectado"
          value={formatCurrency(totalProyectado)}
        />
      </div>

      <Section
        title="Vencimientos por semana"
        description="Agrupado por semana de vencimiento de factura."
      >
        {semanas.length === 0 ? (
          <EmptyState message="Todavía no hay facturas cerradas con vencimiento cargado." />
        ) : (
          <div className="flex items-end gap-3 overflow-x-auto pb-2">
            {semanas.map(([semana, monto]) => (
              <div key={semana} className="flex flex-col items-center gap-1">
                <div className="flex h-32 w-14 items-end">
                  <div
                    className="w-full rounded-t bg-slate-700"
                    style={{ height: `${Math.max(4, (monto / maxSemana) * 100)}%` }}
                    title={formatCurrency(monto)}
                  />
                </div>
                <span className="text-[10px] text-slate-400">
                  {formatDate(semana)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Detalle de compromisos"
        description="Ordenados por fecha de vencimiento."
      >
        {items.length === 0 ? (
          <EmptyState message="Sin compromisos pendientes de pago." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Número</th>
                  <th className="py-2 pr-4">Sector</th>
                  <th className="py-2 pr-4">Proyecto</th>
                  <th className="py-2 pr-4">Factura</th>
                  <th className="py-2 pr-4">Vencimiento</th>
                  <th className="py-2 pr-4">Monto</th>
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
                      {s.factura_numero ?? "-"}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {formatDate(s.factura_vencimiento)}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {formatCurrency(s.monto_autorizado ?? s.monto_estimado)}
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
