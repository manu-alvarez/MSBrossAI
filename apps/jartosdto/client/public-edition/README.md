# JartosDTo: edición pública

Edición autónoma estática de Next.js conservando el sistema visual oscuro/violeta del cliente original. Las rutas administrativas, autenticación, SDKs privados, servidor FastAPI, ejecución de código y RAG del cliente original quedan **fuera del export público**; su fuente permanece intacta. No se conectan credenciales ni datos previos del servidor.

## Construcción

Desde `apps/jartosdto/client`: `npm ci`; `npm run test:public`; `npm run build:public`. Artefacto `public-edition/out/` con `basePath: /app/jartosdto`. Publicar sólo el export, no el código original ni `node_modules/.next`.

## Capacidades

- Conversaciones reales de texto con el Worker público `msb-public-ai`, scope `jartosdto`, task `assist`; estado comprobado antes de consulta, Turnstile y consentimiento por envío, modelo realmente devuelto. Presupuesto Free, sin fallback a pago/clave privada.
- Conversaciones locales (navegador/origen, no sincronizadas), nueva sesión, selección, eliminación explícita y export Markdown.
- Contexto reciente opcional, adjuntos UTF-8 (TXT, MD, CSV, JSON, LOG, XML, YAML y código textual) de hasta 6000 bytes, revisión editable del texto exacto enviado. Los archivos PDF/DOCX se extraen localmente con PDF.js/fflate (hasta 20 MB, 120 páginas PDF, 512 KB texto por documento; memoria de hasta 8 documentos y 2 MB de texto). Una búsqueda léxica local ofrece fragmentos exactos con página/párrafo; sólo se incorporan al borrador si se eligen. No se suben archivos binarios ni la biblioteca local, no se cargan imágenes o enlaces de respuestas automáticamente. PDF escaneado sin texto requiere OCR externo al proyecto. No enviar información privada. No se conserva ningún token/clave.
- Dictado Web Speech API previa interacción (si el navegador lo soporta; el servicio de voz del navegador podría procesar audio), lectura TTS de respuestas, copiar y exportar texto. No hay transcripción de audio grabado, visión ni vídeo. No hay búsqueda en red ni ejecución de herramientas o código: no se simula conexión a estas capacidades.
- Si un proveedor no responde, se conserva la consulta para reintento explícito y se muestra el error. No se registra una respuesta inventada.

Pruebas offline: `npm run test:public` (8 casos: límites UTF-8, adjuntos e historial, consentimiento/contrato exacto, error sin reintento, PDF generado real, ZIP DOCX/XML seguro, adaptador DOM y búsqueda documental). La edición pública no realiza inferencias durante el build.

Despliegue de lector PDF: publicar también `pdf.worker.min.mjs` y `pdfjs-LICENSE.txt` bajo `/app/jartosdto/`; mantener el Worker de PDF en mismo origen (`worker-src 'self'`) y no permitir red adicional. El script de build copia el Worker y licencia de PDF.js desde la versión fijada, no añade recursos remotos.

Tavily de LogiSearch no es un servicio genérico: origen, verificación y sesión dedicados y cuota propia. No se comparten claves ni se abre ese backend desde JartosDTo.
