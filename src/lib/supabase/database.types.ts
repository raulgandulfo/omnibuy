// ============================================================================
// Tipos generados a mano a partir de supabase/migrations/*.sql
// ----------------------------------------------------------------------------
// Si en el futuro se instala la Supabase CLI localmente, estos tipos se
// pueden regenerar automáticamente con:
//   npx supabase gen types typescript --project-id <project-id> > src/lib/supabase/database.types.ts
// ============================================================================

export type RolUsuario =
  | "solicitante"
  | "compras"
  | "jefatura"
  | "gerencia"
  | "administracion"
  | "tesoreria"
  | "admin";

export type OrigenDato = "local" | "libertya";

export type EstadoProyecto = "abierto" | "cerrado";

export type OrigenSolicitud = "automatico" | "manual";

export type RutaSolicitud = "A" | "B";

export type EstadoSolicitud =
  | "borrador"
  | "pendiente_stock"
  | "pendiente_cotizacion"
  | "pendiente_aprobacion_jefatura"
  | "pendiente_aprobacion_gerencia"
  | "rechazada"
  | "aprobada"
  | "en_compra"
  | "ingresada_almacen"
  | "recibida_conforme"
  | "cerrada";

export interface Database {
  public: {
    Tables: {
      sectores: {
        Row: {
          id: string;
          codigo: string;
          nombre: string;
          activo: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          codigo: string;
          nombre: string;
          activo?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sectores"]["Insert"]>;
        Relationships: [];
      };
      perfiles: {
        Row: {
          id: string;
          nombre_completo: string;
          rol: RolUsuario;
          sector_id: string | null;
          activo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          nombre_completo: string;
          rol?: RolUsuario;
          sector_id?: string | null;
          activo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["perfiles"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "perfiles_sector_id_fkey";
            columns: ["sector_id"];
            isOneToOne: false;
            referencedRelation: "sectores";
            referencedColumns: ["id"];
          },
        ];
      };
      proveedores: {
        Row: {
          id: string;
          libertya_id: string | null;
          razon_social: string;
          cuit: string | null;
          condicion_pago: string | null;
          email: string | null;
          telefono: string | null;
          origen: OrigenDato;
          activo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          libertya_id?: string | null;
          razon_social: string;
          cuit?: string | null;
          condicion_pago?: string | null;
          email?: string | null;
          telefono?: string | null;
          origen?: OrigenDato;
          activo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["proveedores"]["Insert"]>;
        Relationships: [];
      };
      subfamilias: {
        Row: {
          id: string;
          libertya_id: string | null;
          codigo: string;
          nombre: string;
          origen: OrigenDato;
          activo: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          libertya_id?: string | null;
          codigo: string;
          nombre: string;
          origen?: OrigenDato;
          activo?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["subfamilias"]["Insert"]>;
        Relationships: [];
      };
      articulos: {
        Row: {
          id: string;
          codigo: string;
          descripcion: string;
          subfamilia_id: string;
          unidad_medida: string;
          stock_actual: number;
          stock_minimo: number;
          insumo_critico: boolean;
          activo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          codigo: string;
          descripcion: string;
          subfamilia_id: string;
          unidad_medida?: string;
          stock_actual?: number;
          stock_minimo?: number;
          insumo_critico?: boolean;
          activo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["articulos"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "articulos_subfamilia_id_fkey";
            columns: ["subfamilia_id"];
            isOneToOne: false;
            referencedRelation: "subfamilias";
            referencedColumns: ["id"];
          },
        ];
      };
      proyectos: {
        Row: {
          id: string;
          codigo: string;
          nombre: string;
          presupuesto_total: number;
          presupuesto_consumido: number;
          fecha_inicio: string | null;
          fecha_fin: string | null;
          estado: EstadoProyecto;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          codigo: string;
          nombre: string;
          presupuesto_total?: number;
          presupuesto_consumido?: number;
          fecha_inicio?: string | null;
          fecha_fin?: string | null;
          estado?: EstadoProyecto;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["proyectos"]["Insert"]>;
        Relationships: [];
      };
      presupuestos_subfamilia: {
        Row: {
          id: string;
          sector_id: string;
          subfamilia_id: string;
          periodo: string;
          monto_asignado: number;
          monto_consumido: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          sector_id: string;
          subfamilia_id: string;
          periodo: string;
          monto_asignado?: number;
          monto_consumido?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["presupuestos_subfamilia"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "presupuestos_subfamilia_sector_id_fkey";
            columns: ["sector_id"];
            isOneToOne: false;
            referencedRelation: "sectores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "presupuestos_subfamilia_subfamilia_id_fkey";
            columns: ["subfamilia_id"];
            isOneToOne: false;
            referencedRelation: "subfamilias";
            referencedColumns: ["id"];
          },
        ];
      };
      recetas_bom: {
        Row: {
          id: string;
          articulo_id: string;
          unidad_producto: string;
          cantidad_por_unidad: number;
          descripcion: string | null;
          activo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          articulo_id: string;
          unidad_producto: string;
          cantidad_por_unidad: number;
          descripcion?: string | null;
          activo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["recetas_bom"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "recetas_bom_articulo_id_fkey";
            columns: ["articulo_id"];
            isOneToOne: false;
            referencedRelation: "articulos";
            referencedColumns: ["id"];
          },
        ];
      };
      registro_faena: {
        Row: {
          id: string;
          fecha: string;
          turno: string | null;
          cabezas_procesadas: number;
          observaciones: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          fecha: string;
          turno?: string | null;
          cabezas_procesadas: number;
          observaciones?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["registro_faena"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "registro_faena_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
      solicitudes: {
        Row: {
          id: string;
          numero: string;
          solicitante_id: string;
          sector_id: string;
          proyecto_id: string | null;
          origen: OrigenSolicitud;
          estado: EstadoSolicitud;
          ruta: RutaSolicitud | null;
          prioridad: string;
          fecha_necesidad: string | null;
          observaciones: string | null;
          monto_estimado: number | null;
          monto_autorizado: number | null;
          aprobado_por: string | null;
          fecha_aprobacion: string | null;
          oc_referencia_libertya: string | null;
          oc_pdf_url: string | null;
          fecha_ingreso_almacen: string | null;
          fecha_recibido_conforme: string | null;
          factura_numero: string | null;
          factura_vencimiento: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          numero?: string;
          solicitante_id: string;
          sector_id: string;
          proyecto_id?: string | null;
          origen?: OrigenSolicitud;
          estado?: EstadoSolicitud;
          ruta?: RutaSolicitud | null;
          prioridad?: string;
          fecha_necesidad?: string | null;
          observaciones?: string | null;
          monto_estimado?: number | null;
          monto_autorizado?: number | null;
          aprobado_por?: string | null;
          fecha_aprobacion?: string | null;
          oc_referencia_libertya?: string | null;
          oc_pdf_url?: string | null;
          fecha_ingreso_almacen?: string | null;
          fecha_recibido_conforme?: string | null;
          factura_numero?: string | null;
          factura_vencimiento?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["solicitudes"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "solicitudes_solicitante_id_fkey";
            columns: ["solicitante_id"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "solicitudes_aprobado_por_fkey";
            columns: ["aprobado_por"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "solicitudes_sector_id_fkey";
            columns: ["sector_id"];
            isOneToOne: false;
            referencedRelation: "sectores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "solicitudes_proyecto_id_fkey";
            columns: ["proyecto_id"];
            isOneToOne: false;
            referencedRelation: "proyectos";
            referencedColumns: ["id"];
          },
        ];
      };
      solicitud_items: {
        Row: {
          id: string;
          solicitud_id: string;
          articulo_id: string;
          cantidad: number;
          cantidad_disponible_stock: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          solicitud_id: string;
          articulo_id: string;
          cantidad: number;
          cantidad_disponible_stock?: number | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["solicitud_items"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "solicitud_items_solicitud_id_fkey";
            columns: ["solicitud_id"];
            isOneToOne: false;
            referencedRelation: "solicitudes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "solicitud_items_articulo_id_fkey";
            columns: ["articulo_id"];
            isOneToOne: false;
            referencedRelation: "articulos";
            referencedColumns: ["id"];
          },
        ];
      };
      cotizaciones: {
        Row: {
          id: string;
          solicitud_id: string;
          proveedor_id: string;
          precio: number;
          forma_pago: string | null;
          observaciones: string | null;
          seleccionada: boolean;
          fundamento_seleccion: string | null;
          creado_por: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          solicitud_id: string;
          proveedor_id: string;
          precio: number;
          forma_pago?: string | null;
          observaciones?: string | null;
          seleccionada?: boolean;
          fundamento_seleccion?: string | null;
          creado_por?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["cotizaciones"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "cotizaciones_solicitud_id_fkey";
            columns: ["solicitud_id"];
            isOneToOne: false;
            referencedRelation: "solicitudes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cotizaciones_proveedor_id_fkey";
            columns: ["proveedor_id"];
            isOneToOne: false;
            referencedRelation: "proveedores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cotizaciones_creado_por_fkey";
            columns: ["creado_por"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_rol: {
        Args: Record<string, never>;
        Returns: RolUsuario;
      };
      current_sector: {
        Args: Record<string, never>;
        Returns: string;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      rol_usuario: RolUsuario;
      origen_dato: OrigenDato;
      estado_proyecto: EstadoProyecto;
      origen_solicitud: OrigenSolicitud;
      ruta_solicitud: RutaSolicitud;
      estado_solicitud: EstadoSolicitud;
    };
  };
}
