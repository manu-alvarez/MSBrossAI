# JartosDTo: aplicación única (staging de unificación)

Frontend estático único de Next.js que conserva el sistema visual oscuro/violeta y componentes compartidos del cliente original. Acceso normal sin cuenta: biblioteca/historial local y Worker gratuito; dispositivo propietario asociado por link de un solo uso en la misma URL: modelos Ollama locales, agentes y RAG semántico propietario con permisos de sesión. No hay otra interfaz, ni PIN, OTP o Tailscale como requisito del futuro acceso. El RAG histórico, otros proveedores y sandbox no se exponen. El adaptador central está en `deploy/owner-session` y requiere despliegue autorizado; este commit no cambia producción.

## Construcción

Desde `apps/jartosdto/client`: `npm ci`; `npm run test:public`; `npm run build:public`. Artefacto `public-edition/out/` con `basePath: /app/jartosdto`. Publicar sólo el export, no el código original ni `node_modules/.next`.

## Capacidades

- Conversaciones reales de texto con el Worker público `msb-public-ai`, scope `jartosdto`, task `assist`; estado comprobado antes de consulta, Turnstile y consentimiento por envío, modelo realmente devuelto. Presupuesto Free, sin fallback a pago/clave privada.
- Conversaciones locales (navegador/origen, no sincronizadas), nueva sesión, selección, eliminación explícita y export Markdown.
- Contexto reciente opcional, adjuntos UTF-8 (TXT, MD, CSV, JSON, LOG, XML, YAML y código textual) de hasta 6000 bytes, revisión editable del texto exacto enviado. Los archivos PDF/DOCX se extraen localmente con PDF.js/fflate (hasta 20 MB, 120 páginas PDF, 512 KB texto por documento; memoria de hasta 8 documentos y 2 MB de texto). Una búsqueda léxica local ofrece fragmentos exactos con página/párrafo; sólo se incorporan al borrador si se eligen. No se suben archivos binarios ni la biblioteca local, no se cargan imágenes o enlaces de respuestas automáticamente. PDF escaneado sin texto requiere OCR externo al proyecto. No enviar información privada. No se conserva ningún token/clave de sesión en JavaScript; cookie HttpOnly host-only. Historial propietario cifrado localmente con AES-GCM y clave no extractable en memoria, sólo tras autorización. Los visitantes mantienen historial separado.
- Dictado Web Speech API previa interacción (si el navegador lo soporta; el servicio de voz del navegador podría procesar audio), lectura TTS de respuestas, copiar y exportar texto. No hay transcripción de audio grabado, visión ni vídeo. No hay búsqueda en red ni ejecución de herramientas o código: no se simula conexión a estas capacidades.
- Si un proveedor no responde, se conserva la consulta para reintento explícito y se muestra el error. No se registra una respuesta inventada.

Pruebas offline: `npm run test:public` (8 casos: límites UTF-8, adjuntos e historial, consentimiento/contrato exacto, error sin reintento, PDF generado real, ZIP DOCX/XML seguro, adaptador DOM y búsqueda documental). La edición pública no realiza inferencias durante el build.

Despliegue de lector PDF: publicar también `pdf.worker.min.js` y `pdfjs-LICENSE.txt` bajo `/app/jartosdto/`; mantener el Worker de PDF en mismo origen (`worker-src 'self'`) y no permitir red adicional. El script de build copia el Worker ESM original byte idéntico bajo alias `.js` para compatibilidad MIME Nominalia y licencia de PDF.js desde la versión fijada, no añade recursos remotos.

Tavily de LogiSearch no es un servicio genérico: origen, verificación y sesión dedicados y cuota propia. No se comparten claves ni se abre ese backend desde JartosDTo.

## Fuente única (actualización)

La variante pública es sólo el punto de entrada estático y sus ajustes de despliegue. Ahora importa el componente de conversación de `src/components/chat/PublicConversation.tsx` y reutiliza la misma estructura, panel, mensajes, compositor, sidebar y sistema de diseño del cliente original (`src/components/chat/shared`, `src/components/sidebar/shared`, `src/app/design-system.css`). El lector de documentos, búsqueda y contrato IA viven en `src/lib/public-chat/`; `DocumentLibrary` se utiliza tanto en el compositor original como en el público. En el cliente autenticado, los archivos PDF/DOCX se leen localmente y el usuario elige fragmentos que inserta en el mensaje editable para su modelo original. No se suben archivos ni se cambia el backend.

`npm run build` mantiene todas las rutas originales autenticadas, administración y ajustes y prepara el mismo lector PDF local. `npm run build:public` exporta únicamente la conversación pública, **sin login, administración ni el API privado**. Ambos compilan desde componentes originales editables. Las credenciales, sesiones privadas y RAG se mantienen sólo en su flujo original; no publicar el build privado. La búsqueda web y OCR escaneado no se han añadido al runtime público.

Staging verificado: 8 pruebas sintéticas sesión central, 16 lector/cliente, TypeScript, Next export 4/4 y Chrome aislado con fixtures. No datos, sesión real, modelos reales o inferencias durante esta unificación.
