import { NextResponse } from "next/server";
import { verificarTokenLibertya } from "@/lib/integrations/libertya/auth";
import { syncProveedoresDesdeLibertya } from "@/lib/integrations/libertya/sync-proveedores";
import type { ProveedorLibertya } from "@/lib/integrations/libertya/types";

// Enchufe de integración: Libertya (o el proceso que sincroniza) hace un
// POST acá con la lista completa o incremental de proveedores.
// body: { proveedores: ProveedorLibertya[] }
export async function POST(request: Request) {
  if (!verificarTokenLibertya(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = (await request.json()) as { proveedores?: ProveedorLibertya[] };

  if (!Array.isArray(body.proveedores)) {
    return NextResponse.json(
      { error: "Se espera { proveedores: ProveedorLibertya[] }" },
      { status: 400 },
    );
  }

  try {
    const resultado = await syncProveedoresDesdeLibertya(body.proveedores);
    return NextResponse.json(resultado);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error desconocido" },
      { status: 500 },
    );
  }
}
