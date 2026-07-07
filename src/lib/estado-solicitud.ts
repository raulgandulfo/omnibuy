import type { EstadoSolicitud, RolUsuario } from "@/lib/supabase/database.types";

export const ESTADO_LABELS: Record<EstadoSolicitud, string> = {
  borrador: "Borrador",
  pendiente_stock: "Verificando stock",
  pendiente_cotizacion: "Pendiente de cotización",
  pendiente_aprobacion_jefatura: "Pendiente aprobación (Jefatura)",
  pendiente_aprobacion_gerencia: "Pendiente aprobación (Gerencia)",
  rechazada: "Rechazada",
  aprobada: "Aprobada",
  en_compra: "En compra (OC generada)",
  ingresada_almacen: "Ingresada a almacén",
  recibida_conforme: "Recibida conforme",
  cerrada: "Cerrada",
};

export const ESTADO_BADGE_CLASSES: Record<EstadoSolicitud, string> = {
  borrador: "bg-slate-100 text-slate-600",
  pendiente_stock: "bg-sky-100 text-sky-700",
  pendiente_cotizacion: "bg-sky-100 text-sky-700",
  pendiente_aprobacion_jefatura: "bg-amber-100 text-amber-700",
  pendiente_aprobacion_gerencia: "bg-orange-100 text-orange-700",
  rechazada: "bg-red-100 text-red-700",
  aprobada: "bg-emerald-100 text-emerald-700",
  en_compra: "bg-indigo-100 text-indigo-700",
  ingresada_almacen: "bg-teal-100 text-teal-700",
  recibida_conforme: "bg-green-100 text-green-700",
  cerrada: "bg-slate-200 text-slate-700",
};

export const ROL_LABELS: Record<RolUsuario, string> = {
  solicitante: "Solicitante",
  compras: "Compras / Almacén",
  jefatura: "Jefatura de Sector",
  gerencia: "Gerencia",
  administracion: "Administración",
  tesoreria: "Tesorería",
  admin: "Administrador del sistema",
};
