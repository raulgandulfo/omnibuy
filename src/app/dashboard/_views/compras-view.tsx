import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section, EmptyState } from "@/components/dashboard/section";
import { EstadoBadge } from "@/components/dashboard/estado-badge";
import { formatCurrency, formatDate } from "@/lib/format";
import type { PerfilActual } from "@/lib/auth/get-profile";

export async function ComprasView({}: { perfil: PerfilActual }) {
  const supabase = await createClient();

  const [{ data: bandeja }, { data: articulos }, { count: proveedoresActivos }] =
    await Promise.all([
      supabase
        .from("solicitudes")
        .select(
          "id, numero, estado, ruta, fecha_necesidad, monto_estimado, sectores(nombre), proyectos(nombre), solicitante:perfiles!solicitudes_solicitante_id_fkey(nombre_completo)",
        )
        .in("estado", ["pendiente_stock", "pendiente_cotizacion"])
        .order("created_at", { ascending: true })
        .limit(20),
      supabase
        .from("articulos")
        .select("id, codigo, descripcion, stock_actual, stock_minimo, insumo_critico")
        .eq("activo", true),
      supabase
        .from("proveedores")
        .select("id", { count: "exact", head: true })
        .eq("activo", true),
    ]);

  const bajoStock = (articulos ?? [])
    .filter((a) => a.stock_actual < a.stock_minimo)
    .sort((a, b) => a.stock_actual / a.stock_minimo - b.stock_actual / b.stock_minimo);

  const items = bandeja ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Bandeja de Compras
        </h1>
        <p className="text-sm text-slate-500">
          Verificación de stock, cotizaciones pendientes y reposición.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Requerimientos en bandeja"
          value={String(items.length)}
          tone={items.length > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Artículos bajo stock mínimo"
          value={String(bajoStock.length)}
          tone={bajoStock.length > 0 ? "danger" : "success"}
        />
        <StatCard
          label="Proveedores activos"
          value={String(proveedoresActivos ?? 0)}
        />
      </div>

      <Section
        title="Requerimientos por verificar / cotizar"
        description="Ruta A: verificar stock físico. Ruta B: cargar cotizaciones de proveedores."
      >
        {items.length === 0 ? (
          <EmptyState message="No hay requerimientos pendientes en tu bandeja." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Número</th>
                  <th className="py-2 pr-4">Solicitante</th>
                  <th className="py-2 pr-4">Sector</th>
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
                      {s.solicitante?.nombre_completo ?? "-"}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {s.sectores?.nombre ?? "-"}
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

      <Section
        title="Alerta de reposición"
        description="Artículos con stock por debajo del mínimo definido."
      >
        {bajoStock.length === 0 ? (
          <EmptyState message="Todos los artículos están dentro de su stock mínimo." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Código</th>
                  <th className="py-2 pr-4">Descripción</th>
                  <th className="py-2 pr-4">Stock actual</th>
                  <th className="py-2 pr-4">Stock mínimo</th>
                  <th className="py-2 pr-4">Crítico</th>
                </tr>
              </thead>
              <tbody>
                {bajoStock.map((a) => (
                  <tr key={a.id} className="border-b border-slate-50">
                    <td className="py-2 pr-4 font-medium text-slate-700">
                      {a.codigo}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {a.descripcion}
                    </td>
                    <td className="py-2 pr-4 text-red-600">
                      {a.stock_actual}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">
                      {a.stock_minimo}
                    </td>
                    <td className="py-2 pr-4">
                      {a.insumo_critico ? (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                          Insumo crítico
                        </span>
                      ) : (
                        "-"
                      )}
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
