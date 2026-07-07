# Integración con Libertya (a completar)

Esta carpeta es el único lugar del código donde debería aparecer lógica
específica de Libertya. El resto de OmniBuy no sabe nada del ERP: lee y
escribe siempre contra las tablas de Supabase.

## Qué hay hecho

| Archivo | Qué hace | Quién lo llama hoy |
|---|---|---|
| `sync-proveedores.ts` | Upsert de proveedores por `libertya_id` | Nadie todavía |
| `sync-subfamilias.ts` | Upsert de subfamilias por `libertya_id` | Nadie todavía |
| `registrar-orden-compra.ts` | Valida el importe de la OC contra lo autorizado y marca la solicitud `en_compra` | Nadie todavía |
| `../../app/api/integrations/libertya/*/route.ts` | Endpoints HTTP que exponen las tres funciones de arriba, protegidos por un token compartido (`LIBERTYA_SYNC_TOKEN`) | Se pueden invocar por `curl`/Postman para probar |

## Qué falta (tarea del encargado de sistemas)

1. **Definir quién dispara la sincronización**: ¿un cron en el servidor de
   Libertya que hace POST a estos endpoints? ¿un job en OmniBuy que hace
   polling contra la base de Libertya? Ambos son válidos, el schema no
   cambia en ninguno de los dos casos.
2. **Mapear los campos reales** de Libertya a `ProveedorLibertya` /
   `SubfamiliaLibertya` en `types.ts`. Los nombres de acá son un contrato
   razonable, no lo que expone Libertya literalmente.
3. **Endurecer la autenticación** de los endpoints si van a quedar
   expuestos fuera de la red interna (hoy es un bearer token simple).
4. **Subida del PDF de la OC**: falta decidir dónde se guarda el archivo
   (Supabase Storage es lo más directo) y completar `oc_pdf_url` en
   `registrar-orden-compra.ts` con la URL final.
5. Repetir el patrón para lo que falta de las Etapas 5-7 (ingreso de
   factura, vencimiento, liberación de pago) si también se automatizan.

## Variables de entorno necesarias

```
SUPABASE_SERVICE_ROLE_KEY=...   # ya usada por src/lib/supabase/admin.ts
LIBERTYA_SYNC_TOKEN=...          # token compartido para los endpoints de este módulo
```
