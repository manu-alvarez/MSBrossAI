# Despliegue público — 29/12/2026

- Worker independiente: https://msb-public-ai.manuelalvarezdianez.workers.dev
- Versión activa: 1bfd7308-7611-47e8-b1b4-991bec40f883 (verificada con GET /v1/status tras propagación).
- Widget dedicado MSB Public AI: sitekey pública 0x4AAAAAAHHTDVjQOA4a_Drl, acción msb_assist, managed/no_clearance, 3 hostnames. Secret sólo en binding Cloudflare; archivo temporal eliminado.
- wrangler.toml sigue deshabilitado a propósito para reproducibilidad segura. wrangler.live.toml contiene únicamente configuración de producción y clave pública.
- 18 app IDs y sus tareas: GET /v1/status devuelve enabled=true, siteKey, apps, tasks, models, limits. IT English Coach usa tutor; los demás assist.
- Presupuesto 7.000 neuronas estimadas/día con 3.000 reservadas para otras apps de las 10.000 de Workers Free; límite antiabuso 3/min/IP; los 429/3036/402 detienen sin desviar a claves privadas ni pago.
- Confirmación Workers Free por Manu el 29/12; dashboard Mac sin sesión vigente, scope CLI no permite verificar facturación independientemente. No habilitamos facturación, no se contrataron planes/créditos, no se usa AI Gateway; sólo binding directo. Attestation vence 2027-01-05T08:04:31 UTC: renovar previa verificación Free, no automáticamente sin verificar. Si vence, falla cerrado (status.enabled=false y POST 503).
- 19/19 tests offline; dry-run previo válido. Producción GET status 200 confirma ambos modelos y los 18 IDs. La primera prueba sintética con Turnstile válido en la versión anterior obtuvo 502 de validación de resultado. No hay observabilidad persistente para atribuir un motivo exacto. Se priorizó Granite nativo y se ajustó Gemma al contrato oficial (thinking desactivado, límite max_completion_tokens, store:false y tool_choice:none); tool_calls:null ahora equivale a ausencia, y se rechazan tools reales, respuestas vacías y razonamiento privado. No se hizo otra inferencia desde este despliegue; prueba UI posterior pendiente de coordinación.
- No se modificaron Workers, cuentas, privacidad ni servicios preexistentes.

Fuentes de contrato: https://developers.cloudflare.com/workers-ai/get-started/workers-wrangler/ · https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/ · https://developers.cloudflare.com/workers-ai/models/granite-4.0-h-micro/
