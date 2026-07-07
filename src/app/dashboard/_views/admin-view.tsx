import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section, EmptyState } from "@/components/dashboard/section";
import { ROL_LABELS } from "@/lib/estado-solicitud";
import type { PerfilActual } from "@/lib/auth/get-profile";
import type { RolUsuario } from "@/lib/supabase/database.types";

async function countOf(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table:
    | "sectores"
    | "perfiles"
    | "proveedores"
    | "subfamilias"
    | "articulos"
    | "proyectos"
    | "solicitudes",
) {
  const { count } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true });
  return count ?? 0;
}

export async function AdminView({}: { perfil: PerfilActual }) {
  const supabase = await createClient();

  const [sectores, perfiles, proveedores, subfamilias, articulos, proyectos, solicitudes] =
    await Promise.all([
      countOf(supabase, "sectores"),
      countOf(supabase, "perfiles"),
      countOf(supabase, "proveedores"),
      countOf(supabase, "subfamilias"),
      countOf(supabase, "articulos"),
      countOf(supabase, "proyectos"),
      countOf(supabase, "solicitudes"),
    ]);

  const { data: perfilesPorRol } = await supabase
    .from("perfiles")
    .select("rol");

  const conteoRoles = (perfilesPorRol ?? []).reduce(
    (acc, p) => {
      acc[p.rol] = (acc[p.rol] ?? 0) + 1;
      return acc;
    },
    {} as Partial<Record<RolUsuario, number>>,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">
          Panel de administración
        </h1>
        <p className="text-sm text-slate-500">
          Vista general del sistema. La gestión de usuarios y roles se hace
          desde el panel de Supabase Auth.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Sectores" value={String(sectores)} />
        <StatCard label="Usuarios" value={String(perfiles)} />
        <StatCard label="Proveedores" value={String(proveedores)} />
        <StatCard label="Subfamilias" value={String(subfamilias)} />
        <StatCard label="Artículos" value={String(articulos)} />
        <StatCard label="Proyectos" value={String(proyectos)} />
        <StatCard label="Solicitudes totales" value={String(solicitudes)} />
      </div>

      <Section
        title="Usuarios por rol"
        description="Cantidad de perfiles activos e inactivos agrupados por rol."
      >
        {Object.keys(conteoRoles).length === 0 ? (
          <EmptyState message="Todavía no hay perfiles creados." />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(Object.keys(ROL_LABELS) as RolUsuario[]).map((rol) => (
              <li
                key={rol}
                className="rounded-md border border-slate-100 px-3 py-2 text-sm"
              >
                <p className="text-slate-500">{ROL_LABELS[rol]}</p>
                <p className="text-base font-semibold text-slate-900">
                  {conteoRoles[rol] ?? 0}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Próximos pasos de configuración">
        <ul className="list-inside list-disc space-y-1 text-sm text-slate-600">
          <li>
            Crear usuarios en Supabase Auth y asignarles rol/sector en la
            tabla <code className="rounded bg-slate-100 px-1">perfiles</code>.
          </li>
          <li>
            Cargar el maestro real de proveedores y subfamilias (o conectar
            la sincronización con Libertya, ver{" "}
            <code className="rounded bg-slate-100 px-1">
              src/lib/integrations/libertya
            </code>
            ).
          </li>
          <li>
            Revisar el presupuesto mensual por sector y subfamilia antes de
            habilitar el circuito de aprobaciones en producción.
          </li>
        </ul>
      </Section>
    </div>
  );
}
