# JartosDTo: edición pública

Edición autónoma estática de Next.js conservando el sistema visual oscuro/violeta del cliente original. Las rutas administrativas, autenticación, SDKs privados, servidor FastAPI, ejecución de código y RAG del cliente original quedan **fuera del export público**; su fuente permanece intacta. No se conectan credenciales ni datos previos del servidor.

## Construcción

Desde `apps/jartosdto/client`: `npm ci`; `npm run test:public`; `npm run build:public`. Artefacto `public-edition/out/` con `basePath: /app/jartosdto`. Publicar sólo el export, no el código original ni `node_modules/.next`.

## Capacidades

- Conversaciones reales de texto con el Worker público `msb-public-ai`, scope `jartosdto`, task `assist`; estado comprobado antes de consulta, Turnstile y consentimiento por envío, modelo realmente devuelto. Presupuesto Free, sin fallback a pago/clave privada.
- Conversaciones locales (navegador/origen, no sincronizadas), nueva sesión, selección, eliminación explícita y export Markdown.
- Contexto reciente opcional, adjuntos UTF-8 (TXT, MD, CSV, JSON, LOG, XML, YAML y código textual) de hasta 6000 bytes, revisión editable del texto exacto enviado. No se suben archivos binarios, no se cargan imágenes o enlaces de respuestas automáticamente. No enviar información privada. No se conserva ningún token/clave.
- Dictado Web Speech API previa interacción (si el navegador lo soporta; el servicio de voz del navegador podría procesar audio), lectura TTS de respuestas, copiar y exportar texto. No hay transcripción de audio grabado, visión ni vídeo. No hay búsqueda en red ni ejecución de herramientas o código: no se simula conexión a estas capacidades.
- Si un proveedor no responde, se conserva la consulta para reintento explícito y se muestra el error. No se registra una respuesta inventada.

Pruebas offline: `npm run test:public` (4 casos: límites UTF-8, adjuntos e historial, consentimiento/contrato exacto, error sin reintento). La edición pública no realiza inferencias durante el build.
