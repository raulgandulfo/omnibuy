import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section, EmptyState } from "@/components/dashboard/section";
import { formatCurrency, formatDate } from "@/lib/format";
import type { PerfilActual } from "@/lib/auth/get-profile";

const CUARENTA_Y_OCHO_HORAS_MS = 48 * 60 * 60 * 1000;

export async function AdministracionView({}: { perfil: PerfilActual }) {
  const supabase = await createClient();

  const { data: ingresadas } = await supabase
    .from("solicitudes")
    .select(
      "id, numero, monto_autorizado, monto_estimado, fecha_ingreso_almacen, sectores(nombre), proyectos(nombre)",
    )
    .eq("estado", "ingresada_almacen")
    .order("fecha_ingreso_almacen", { ascending: true });

  const items = ingresadas ?? [];
  const ahora = Date.now();
  const huerfanos = items.filter((s) => {
    if (!s.fecha_ingreso_almacen) return false;
    return ahora - new Date(s.fecha_ingreso_almacen).getTime() > CUARENTA_Y_OCHO_HORAS_MS;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Control documental
        </h1>
        <p className="text-sm text-slate-500">
          Cruce de factura contra ingreso real y alerta de bienes sin retirar.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Listas para facturar"
          value={String(items.length)}
        />
        <StatCard
          label="Bienes huérfanos (+48hs)"
          value={String(huerfanos.length)}
          tone={huerfanos.length > 0 ? "danger" : "success"}
          hint="Ingresaron a almacén pero el sector no dio Recibido Conforme"
        />
      </div>

      <Section
        title="Mercadería ingresada a almacén"
        description="Bloqueo preventivo: solo se puede cerrar la factura si Almacén ya marcó el ingreso físico."
      >
        {items.length === 0 ? (
          <EmptyState message="No hay solicitudes esperando control de factura." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Número</th>
                  <th className="py-2 pr-4">Sector</th>
                  <th className="py-2 pr-4">Proyecto</th>
                  <th className="py-2 pr-4">Ingreso a almacén</th>
                  <th className="py-2 pr-4">Monto autorizado</th>
                  <th className="py-2 pr-4">Estado mercadería</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => {
                  const esHuerfano = huerfanos.some((h) => h.id === s.id);
                  return (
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
                        {formatDate(s.fecha_ingreso_almacen)}
                      </td>
                      <td className="py-2 pr-4 text-slate-600">
                        {formatCurrency(s.monto_autorizado ?? s.monto_estimado)}
                      </td>
                      <td className="py-2 pr-4">
                        {esHuerfano ? (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                            Sin retirar +48hs
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            Ingresada a almacén
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
