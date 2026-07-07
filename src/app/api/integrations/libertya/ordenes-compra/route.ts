import { NextResponse } from "next/server";
import { verificarTokenLibertya } from "@/lib/integrations/libertya/auth";
import { registrarOrdenCompraDesdeLibertya } from "@/lib/integrations/libertya/registrar-orden-compra";
import type { OrdenCompraLibertya } from "@/lib/integrations/libertya/types";

// Enchufe de integración: Etapa 4 (Ejecución y Sincronización con Libertya).
// body: OrdenCompraLibertya
export async function POST(request: Request) {
  if (!verificarTokenLibertya(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const oc = (await request.json()) as Partial<OrdenCompraLibertya>;

  if (!oc.numero_oc || !oc.referencia_omnibuy || oc.importe_total === undefined) {
    return NextResponse.json(
      {
        error:
          "Se espera { numero_oc, referencia_omnibuy, importe_total, pdf_url? }",
      },
      { status: 400 },
    );
  }

  try {
    const resultado = await registrarOrdenCompraDesdeLibertya(
      oc as OrdenCompraLibertya,
    );
    return NextResponse.json(resultado);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error desconocido" },
      { status: 500 },
    );
  }
}
