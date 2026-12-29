# Despliegue público — 29/12/2026

- Worker independiente: https://msb-public-ai.manuelalvarezdianez.workers.dev
- Versión activa: 2cde92c3-9ef4-4a38-8b50-5e9624ea7079 (verificada con GET /v1/status tras propagación).
- Widget dedicado MSB Public AI: sitekey pública 0x4AAAAAAHHTDVjQOA4a_Drl, acción msb_assist, managed/no_clearance, 3 hostnames. Secret sólo en binding Cloudflare; archivo temporal eliminado.
- wrangler.toml sigue deshabilitado a propósito para reproducibilidad segura. wrangler.live.toml contiene únicamente configuración de producción y clave pública.
- 16 app IDs y sus tareas: GET /v1/status devuelve enabled=true, siteKey, apps, tasks, models, limits. IT English Coach usa tutor; los demás assist.
- Presupuesto 7.000 neuronas estimadas/día con 3.000 reservadas para otras apps de las 10.000 de Workers Free; límite antiabuso 3/min/IP; los 429/3036/402 detienen sin desviar a claves privadas ni pago.
- Confirmación Workers Free por Manu el 29/12; dashboard Mac sin sesión vigente, scope CLI no permite verificar facturación independientemente. No habilitamos facturación, no se contrataron planes/créditos, no se usa AI Gateway; sólo binding directo. Attestation vence 2027-01-05T08:04:31 UTC: renovar previa verificación Free, no automáticamente sin verificar. Si vence, falla cerrado (status.enabled=false y POST 503).
- 15/15 tests offline; dry-run previo válido. Producción GET status 200; POST inválido HTTP400; CORS preflight 204. No se realizó inferencia real: exigir token Turnstile legítimo desde frontend y una única prueba sintética durante la publicación, sin evadir controles ni consumir cuotas de proyectos existentes.
- No se modificaron Workers, cuentas, privacidad ni servicios preexistentes.
