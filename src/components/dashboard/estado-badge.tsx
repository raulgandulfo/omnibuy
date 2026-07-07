import { ESTADO_BADGE_CLASSES, ESTADO_LABELS } from "@/lib/estado-solicitud";
import type { EstadoSolicitud } from "@/lib/supabase/database.types";

export function EstadoBadge({ estado }: { estado: EstadoSolicitud }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${ESTADO_BADGE_CLASSES[estado]}`}
    >
      {ESTADO_LABELS[estado]}
    </span>
  );
}
