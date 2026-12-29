# MSBross catálogo 2026.12.29.19 · seis originales IA

Estado al 29/12, 21:11 CET: v19 publicada en Nominalia, 56 fichas. Seis copias originales del árbol MSB `ed6a9c1e1f02d703cbde84d9d4f13a11b6539c41`, 183 blobs idénticos y 191/191 archivos HTTP 200 y SHA-256 exactos en el lote. Pages originales conservadas; cada ficha mantiene acceso directo a ellas. Los datos locales siguen aislados por dominio y no se sincronizan automáticamente.

| Original | Copia Nominalia | Pages original |
|---|---|---|
| Agent Forge | /app/agent-forge/ | https://manuelalvarez.dev/agent-forge/ |
| AI Agent Builder PRO | /app/ai-agent-builder-pro/ | https://manuelalvarez.dev/ai-agent-builder-pro/ |
| Multi-Agent Orchestrator | /app/multi-agent-orchestrator/ | https://manuelalvarez.dev/multi-agent-orchestrator/ |
| Omnidev OS / MPO | /app/omnidev-os/ | https://manuelalvarez.dev/omnidev-os/ |
| PromptForge Studio | /app/promptforge-studio/ | https://manuelalvarez.dev/promptforge-studio/ |
| UIEP | /app/uiep/ | https://manuelalvarez.dev/uiep/ |

Pruebas previas: 16/16 pruebas de contratos/motores y mocks; CORS del gateway gratuito con origen msbross.me GET status 200 y preflight POST 204. No se ejecutó inferencia, no se consumió cuota. El alias local `/app/personal-ai/` solo deriva al acceso existente del propietario; no amplía autenticación. No se migran datos personales ni sesiones.

## Incidencia y corrección de compatibilidad MIME

Nominalia Microhosting utiliza Nginx y no interpreta .htaccess ([FAQ oficial](https://www.nominalia.com/help/faqs-microhosting-gratuito-de-nominalia/)). Los módulos .mjs copiados devuelven `application/octet-stream`, de modo que no se certifica el arranque en navegador de Agent Forge, AI Agent Builder, Multi-Agent, Omnidev y UIEP. Las Pages originales siguen siendo el acceso funcional y conservan sus datos. PromptForge usa el build Vite .js original; comprobar su interfaz por separado.

El archivo de configuración estático `/app/.htaccess` se creó durante el diagnóstico; se confirmó inoperante e inofensivo en este hosting. Retirarlo en el siguiente mantenimiento autorizado.

Se ha preparado una actualización de build 19.1, sin tocar el repositorio original ni sus Pages: módulos .mjs se copian como .module.js y se actualizan únicamente referencias locales existentes; importaciones externas y los artefactos generados por UIEP se preservan. Incluye client.module.js de IA personal (solo código público sin tokens) y ajuste del nombre de caché del SW del orquestador. 48 archivos; todos los JS generados superan comprobación sintáctica Node. Manifest y lista de transformaciones adjuntos. El segundo intento de carga dejó un 404 del gestor después de caducar la sesión mientras esperaba autorización; el catálogo público sigue v19. No se declara 19.1 publicada ni operativa. Tras reautenticar, cargar ZIP, comprobar 48/48 SHA, MIME application/javascript/text/javascript y realizar prueba de interfaz sin inferencias; si se bloquea, restaurar la ficha v18 de los proyectos afectados, nunca retirar Pages.

SHA-256 entrega v19: `947c40963ee23a8be130a4addf3036ae85b38ec7f30f7e5d808e177bc1f36947`. SHA-256 overlay preparado v19.1: `ca2cd5fd1bca852b20cf384ba79aedd2dd946601038a86a3e0d6362e10201958`. Respaldo v18: 7 archivos existentes; 183 artefactos nuevos y alias. No se publican copias de seguridad en hosting.

## Publicación v19.1 · cierre de compatibilidad

29/12/2026, 21:46 CET: se renovó la sesión y se cargó el overlay preparado. El catálogo responde `2026.12.29.19.1` y los 48/48 archivos del ajuste devuelven HTTP 200 y SHA-256 exacto; todos los `.js` del overlay sirven `application/javascript`. La clonación de las seis apps preserva Pages. Los datos locales siguen aislados por origen. Las pruebas de interfaz en navegador se documentan aparte; no se ha ejecutado inferencia, no se consumió cuota.

Manifiesto de la corrección: `deploy/nominalia/v19.1-release-manifest.json`; transformación: `deploy/nominalia/build-nominalia-module-overlay.py`.
