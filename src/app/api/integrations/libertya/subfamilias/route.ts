import { NextResponse } from "next/server";
import { verificarTokenLibertya } from "@/lib/integrations/libertya/auth";
import { syncSubfamiliasDesdeLibertya } from "@/lib/integrations/libertya/sync-subfamilias";
import type { SubfamiliaLibertya } from "@/lib/integrations/libertya/types";

// Enchufe de integración: sincronización del plan de cuentas (subfamilias).
// body: { subfamilias: SubfamiliaLibertya[] }
export async function POST(request: Request) {
  if (!verificarTokenLibertya(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = (await request.json()) as { subfamilias?: SubfamiliaLibertya[] };

  if (!Array.isArray(body.subfamilias)) {
    return NextResponse.json(
      { error: "Se espera { subfamilias: SubfamiliaLibertya[] }" },
      { status: 400 },
    );
  }

  try {
    const resultado = await syncSubfamiliasDesdeLibertya(body.subfamilias);
    return NextResponse.json(resultado);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error desconocido" },
      { status: 500 },
    );
  }
}
