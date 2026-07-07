import { getCurrentProfile } from "@/lib/auth/get-profile";
import { SolicitanteView } from "./_views/solicitante-view";
import { ComprasView } from "./_views/compras-view";
import { JefaturaView } from "./_views/jefatura-view";
import { GerenciaView } from "./_views/gerencia-view";
import { AdministracionView } from "./_views/administracion-view";
import { TesoreriaView } from "./_views/tesoreria-view";
import { AdminView } from "./_views/admin-view";

export default async function DashboardPage() {
  // El layout ya garantiza que hay sesión; acá perfil no puede ser null.
  const perfil = (await getCurrentProfile())!;

  switch (perfil.rol) {
    case "solicitante":
      return <SolicitanteView perfil={perfil} />;
    case "compras":
      return <ComprasView perfil={perfil} />;
    case "jefatura":
      return <JefaturaView perfil={perfil} />;
    case "gerencia":
      return <GerenciaView perfil={perfil} />;
    case "administracion":
      return <AdministracionView perfil={perfil} />;
    case "tesoreria":
      return <TesoreriaView perfil={perfil} />;
    case "admin":
      return <AdminView perfil={perfil} />;
    default:
      return null;
  }
}
