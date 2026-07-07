// Formas de datos que se espera reciba OmniBuy del lado de Libertya.
// El encargado de sistemas es quien sabe el formato real que expone (o puede
// exponer) el ERP; estos tipos son el contrato mínimo que necesita el resto
// del sistema. Ajustarlos según la integración real sin tocar el resto de la
// app: todo el código de OmniBuy consume proveedores/subfamilias desde las
// tablas de Supabase, nunca desde Libertya directamente.

export interface ProveedorLibertya {
  libertya_id: string;
  razon_social: string;
  cuit?: string | null;
  condicion_pago?: string | null;
  email?: string | null;
  telefono?: string | null;
  activo: boolean;
}

export interface SubfamiliaLibertya {
  libertya_id: string;
  codigo: string;
  nombre: string;
  activo: boolean;
}

export interface OrdenCompraLibertya {
  /** Número de OC generado en Libertya */
  numero_oc: string;
  /** Debe coincidir con solicitudes.numero (lo que Compras tipea en "Referencia") */
  referencia_omnibuy: string;
  importe_total: number;
  pdf_url?: string | null;
}
