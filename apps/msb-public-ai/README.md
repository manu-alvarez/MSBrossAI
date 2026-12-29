# MSB Public AI — asistente textual de visitantes (staging 0.1.0)

Servicio independiente del gateway **personal** de Manu. Estado actual: código y 15 pruebas offline validadas; no hay despliegue. No sustituir servicios especializados operativos (LogiSearch, Dream_OS, Cuentos Mágicos, CombiPro, etc.), ni activar inteligencia artificial en aplicaciones donde no aporte valor.

## Contrato de integración

Base prevista, aún no publicada: `https://msb-public-ai.manuelalvarezdianez.workers.dev`

- `GET /v1/status`: JSON `{enabled,siteKey,action,apps,tasks,models,limits:{inputBytes,outputTokens}}`. `apps` es un array de IDs permitidos (strings); `tasks` mapea cada ID al array de tareas permitidas; `siteKey` es la clave pública Turnstile, nula cuando no está habilitado. Mostrar el asistente solo cuando `enabled===true`, la app esté en `apps` y la clave sea válida. No realiza inferencia.
- `POST /v1/assist` JSON exacto: `{app,task:"assist",text,consent:true,turnstileToken}`. Excepción: `it-english-coach` usa `task:"tutor"`. Máximo 6000 bytes UTF-8 de texto, 640 tokens salida; no datos sensibles, archivos, enlaces obtenidos del usuario para descarga, claves, historial ni acceso personal. Turnstile por solicitud, acción `msb_assist`, validar origen y hostname en el servidor.
- Éxito `200 {ok:true,app,task,text,model}`; error `{ok:false,error,localFallback:true}`. 400 petición, 403 verificación/origen, 413 tamaño, 415 MIME, 429 cuota, 502 respuesta rechazada, 503 temporal. No fingir respuestas o estado online. No reintentar la misma solicitud automáticamente.
- Orígenes autorizados: `https://manuelalvarez.dev`, `https://manu-alvarez.github.io`, `https://msbross.me`.
- Modelos candidatos primario Gemma 4 26B A4B IT (Chat Completions sin thinking, con max_completion_tokens) y secundario IBM Granite 4.0 H Micro (native text schema), ambos en Cloudflare Workers AI. Solo si la cuenta está en Workers Free sin créditos/prepago. El pool no utiliza los modelos ni secretos del gateway privado. Fallback únicamente ante rechazo de cola por capacidad 3040 con rejectIfBusy (una alternativa); 429 sin código de capacidad y 3036/402 detienen la solicitud. Timeout (30 s por modelo, plazo total 52 s) y errores ambiguos detienen sin reintentar. No bypass de cuota ni reintentos multiplataforma.

### Ejemplo (frontends existentes)

```js
const BASE = "https://msb-public-ai.manuelalvarezdianez.workers.dev";
const APP = "lessence"; // escoger ID exacto del proyecto
const status = await fetch(BASE+"/v1/status", {cache:"no-store"}).then(r => {
  if (!r.ok) throw new Error("public_ai_unavailable");
  return r.json();
});
if (status.enabled && status.apps.includes(APP) && status.siteKey) {
  // Aviso claro: sólo se enviará el texto seleccionado a Cloudflare Workers AI.
  // Cargar la biblioteca oficial de Turnstile en modo explícito y renderizar.
  // Obtener un token nuevo por solicitud tras consentimiento explícito.
  const widgetId = turnstile.render("#verification", {
    sitekey: status.siteKey, action: status.action,
    callback: async token => { /* conservar en memoria; consumir sólo al enviar */ }
  });
  async function ask(text, consent, turnstileToken) {
    if (!consent || !turnstileToken || new TextEncoder().encode(text).length>status.limits.inputBytes) throw new Error("invalid_request");
    try {
      const r=await fetch(BASE+"/v1/assist",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({app:APP,task:"assist",text,consent:true,turnstileToken}),signal:AbortSignal.timeout(35000)});
      const payload=await r.json();
      if(!r.ok||!payload.ok||typeof payload.text!=="string")throw new Error(payload.error||"public_ai_unavailable");
      // Mostrar como texto, nunca HTML; usuario revisa antes de usar código.
      return payload;
    }finally{turnstile.reset(widgetId);}
  }
}
```

Local/BYOK son independientes. No guardar tokens de Turnstile ni claves proveedor en frontend. Los resultados no contienen fuentes verificadas externas porque este Worker **no busca ni ejecuta**; no usar para afirmar disponibilidad, datos de mercado u operaciones que requieran API especializada.

## Límites / privacidad

Turnstile en servidor (hostname+acción), CORS, validación de JSON/bytes, 3 solicitudes/min por IP a través de Rate Limiting, Durable Object único con reservas atómicas de 7000 neuronas estimadas por día de las 10.000 gratuitas compartidas, reinicio UTC, reservando 3000 para servicios ya activos. El presupuesto se deriva del precio publicado por modelo y la longitud de entrada/salida (con margen); no hay tope diario fijo por app. El bloqueo real de Free prevalece si otros Workers consumen cuota. Todo intento de inferencia reserva cuota, incluido fallback fallido. Los límites de Workers Free se aplican además del contador, compartidos con otros servicios de la cuenta. Ninguna clave personal ni gateway de pago. No persiste texto, IP, verificación o respuestas; observabilidad deshabilitada. Los modelos no reciben credenciales, herramientas, accesos a red ni parámetros de modelo controlados por clientes. El único fetch externo del worker es Turnstile Siteverify. Cloudflare procesa contenido conforme a sus términos y privacidad; no enviar datos sensibles.

## Requisitos para activar (no ejecutar sin coordinación)

1. Verificar de forma actual desde panel que la cuenta **Workers Free** (no Paid, ningún crédito prepago/AI Gateway ni facturación automática), revisar cuota compartida actual. Revisar elegibilidad/free plan y licencia de los dos modelos. No activar si no pueden verificarse.
2. Crear widget Turnstile dedicado con los tres hostnames autorizados. Añadir sitekey pública y secreto correspondiente sólo como secret del Worker. No reutilizar secretos/session de LogiSearch ni cuentas/credenciales personales.
3. Verificar identificador Rate Limiting libre y configuración del DO en cuenta. Ajustar si necesario.
4. Actualizar variables `PUBLIC_AI_ENABLED=1`, `FREE_PLAN_ATTESTED=1` y `FREE_PLAN_VERIFIED_UNTIL` UTC con comprobación válida de hasta 7 días. Establecer procedimiento de renovación sólo mientras permanezca Free. Mantener `preview_urls=false`; habilitar workers_dev sólo al hacer deploy aprobado. No incrementar cuotas de proveedor.
5. Validar sintaxis/tests y dry-run; desplegar sin modificar ningún Worker existente. Comprobar `GET /v1/status`, un POST inválido (rechazado sin inferencia), y sólo si se autoriza una inferencia real con texto inocuo. No anunciar disponibilidad hasta ella.

Fuentes oficiales:
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers-ai/platform/data-usage/
- https://developers.cloudflare.com/workers-ai/platform/errors/
- https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/
- https://developers.cloudflare.com/workers-ai/models/granite-4.0-h-micro/
- https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/

Pruebas: `node --test worker.test.mjs`, 21/21 offline y sin acceso a APIs reales.

El origen adicional exacto `https://api.msbross.me` admite únicamente scopes `gas-station`, `jartosdto` y `lessence`, con verificación Turnstile del mismo hostname. Status filtra los IDs de ese origen; los demás orígenes y límites no cambian.
