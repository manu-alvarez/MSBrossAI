# MSBross · restauración de originales, 2026.12.29.16

## Estado de entrega

- Catálogo en GitHub: **56 fichas únicas**, versión `2026.12.29.16` (`ccb2e2d`). La sincronización de Nominalia aún está pendiente: su catálogo público conserva v14. No confundir código publicado con hosting actualizado.
- GitHub Pages: 30 rutas limpias verificadas en `manuelalvarez.dev/route-manifest.json`; origen `manu-alvarez.github.io` `3b924a3`, fuente MSB `ed6a9c1`. Cada ruta se construye de la fuente original o enlaza al runtime original si necesita servidor dinámico; las rutas históricas se conservan para compatibilidad/rollback.
- No se ha eliminado ningún repositorio, cambiado su visibilidad ni migrado datos de usuarios. Las versiones anteriores se conservan en Git. No se han contratado servicios ni consumido inferencias para pruebas.

## Matriz de entregas

| Proyecto | Fuente/commit de referencia | Acceso actual | Mejora aceptada y verificación |
|---|---|---|---|
| Edelweiss | MSBrossAI original React; MSB `4f466d8`; portfolio `4290d4b` | [Edelweiss](https://manuelalvarez.dev/edelweiss/) | Enlace a la aplicación original, sin Vision Play ni cambios en datos/acceso. |
| Nikolina | LIVEKIT original; MSB `6538c52` | [Nikolina](https://manuelalvarez.dev/nikolina/) | Interfaz integrada original, enlaces a Administración y Desarrollo existentes; archivo y bundle coinciden por SHA con el original. No se prueba una llamada de voz. |
| Tu Energía Maya | TuEnergiaMaya `7a703f6` | [Tu Energía Maya](https://manuelalvarez.dev/TuEnergiaMaya/) | Oráculo, Observatorio, Astrología y Arquetipos con ampliación IA opcional. 7 pruebas verificadas y build; calendario original sin cambios. Android/Google Play fuera del alcance. |
| IAProd OS | IAPutaOS `46b2bd5`, MSB `a2d0616` | [IAProd OS](https://manuelalvarez.dev/iaprod-os/) | Orbe y UI originales con IA Free, visión, voz local y repositorios. 8/8 tests, build y smoke navegador 0 errores. Backend de herramientas personales preservado, enlace autenticado aún pendiente. |
| App Generator | MSB `38d53d7` | [App Generator](https://manuelalvarez.dev/app-generator/) | Editor/preview/export originales; Ollama opcional, IA pública y OpenRouter Free conservados. Build original correcto. |
| Multi-Agent Orchestrator | MSB `38d53d7` | [Multi-Agent](https://manuelalvarez.dev/multi-agent-orchestrator/) | Research y Drafting con Ollama optativo; plan y revisión humana; no impulsa acciones externas ni afirma fuentes simuladas. Mocks y sintaxis comprobados. |
| Omnidev OS | MSB `38d53d7` | [Omnidev](https://manuelalvarez.dev/omnidev-os/) | Diagramas Mermaid, export MMD y plan local JSON/MD, preservando IA opcional; sin ejecutar servicios externos. |
| JartosDTo | MSBrossAI `dc1a2bf` | [JartosDTo](https://api.msbross.me/app/jartosdto/) | Componentes originales compartidos; lectura local PDF/DOCX/TXT, conversación y exportación. Builds público/propietario, 8/8 pruebas, 19 recursos públicos exactos. |
| Gas Station | MSBrossAI `63e47aa` | [Gas Station](https://api.msbross.me/app/gas-station/) | Seis vistas originales; práctica CRUD y D1 optativos, IA; backend real y datos no expuestos ni cambiados. Dos builds, 3/3 tests y 3 recursos publicados exactos. |
| L’Essence | [L-Essence](https://github.com/manu-alvarez/L-Essence) `0db56d5` | [L’Essence](https://manuelalvarez.dev/perfume-ean/) | Fuente original Next.js recuperada, Three.js y mejoras catálogo/EAN, escáner, favoritos e IA opcional. Runtime propio persistente, 3/3 tests, smoke en móvil y escritorio con fixture; Pages enlaza a Next. Worker permite exclusivamente el ámbito adicional `lessence` en API origin (`c242fad`). No se han recuperado todos los binarios históricos ni certificado una consulta externa real. |
| PromptForge Studio | MSB `9cc245e`, `d808704` | [PromptForge](https://manuelalvarez.dev/promptforge-studio/) | Compilador y biblioteca originales, IA pública, Ollama, OpenRouter Free y sesión personal vinculada; Maestro vuelve a guardar. Build y pruebas simuladas correctos. |
| Traductor PRO | MSBrossAI `7ddfb65`; MSB `d808704` | [Traductor](https://manuelalvarez.dev/traductor-pro/) | UI y módulos originales, OCR, documentos, voz, traducción/resumen/extras, elección IA y proveedor real en historial. Builds y smoke local completados. |
| MOKO-TOOLS | MOKO-TOOLS `93652a3`; MSB `fa4c4b9` | [MOKO](https://manuelalvarez.dev/moko-tools/) | Next Liquid Glass original, 189 accesos originales y 31 nuevos, 220 verificados por hash; import aditivo de favoritos y copias JSON. Segunda copia preparada sin sustituir el almacenamiento de otro origen. |
| TaskFlowPro | TaskFlowPro `9a74f65`; MSB `fa4c4b9` | [TaskFlow](https://manuelalvarez.dev/taskflow/) | Original React/Vite, búsqueda y edición, migración v0→v2 probada con fixtures conservando tareas/categorías/ajustes. La copia de su origen histórico está preparada para sincronización Nominalia. |
| Cuentos Mágicos | MSBrossAI `8b14fdc`; MSB `ed6a9c1` | [Cuentos Mágicos](https://manuelalvarez.dev/cuentos-magicos/) | Fuente original con creador BYOK y biblioteca local explícita, lista/detalle/imprimir; dos builds de una fuente y 5 rutas live verificadas. Recurso musical preexistente intacto, no copiado en la nueva publicación. No se promete vídeo ni inferencia certificada. |

## Arquitectura recomendada · siguiente fase (no migrada todavía)

| Capa | Destino | Criterio |
|---|---|---|
| Código | GitHub, repositorios originales existentes | Una fuente editable por proyecto; historial y builds identificables. Repositorio nuevo sólo cuando no existe uno original y tras aprobación expresa. |
| Frontend estático | GitHub Pages, catálogo/segunda copia en Nominalia | Generar los dos artefactos desde la misma revisión. Rutas limpias, recursos relativos, preservar compatibilidad. Datos browser no se transfieren automáticamente entre orígenes, mantenerlos y ofrecer migración explícita. |
| Runtime dinámico público | VPS existente, progresivamente | Node/Next.js, Python/FastAPI y servicios persistentes donde realmente los requiera la app. Sin nuevas suscripciones; reversión verificada antes de cambiar tráfico. L’Essence funciona actualmente en el Mac, no se mueve hasta validar la alternativa. |
| Motor IA público | Worker Free y gateway por aplicación | Usar los ámbitos existentes, cuotas reales sin fallback de pago; no exponer credenciales ni datos de usuarios. Separar peticiones públicas de las herramientas personales. |
| IA local, agentes y herramientas del propietario | Mac y entorno del usuario | Mantener modelos locales, conectores, cuentas y datos en su almacenamiento y contexto originales. Las herramientas de administración no se ofrecen a visitantes anónimos. |
| Sites originales | Mantener exactamente sus versiones | Dos snapshots de fuente original recuperados, Oráculo Sensorial (runtime Worker/D1/R2) y ProbabiliX (estático). Los originales se conservan, migrar sólo después de validar paridad y datos. |

## Siguiente bloque y motivos de validación

- **IndustrialPro**: fuente original compilada, backend en funcionamiento, interfaz y endpoints reales necesitan conexión preservando permisos y datos de inventario. No presentar su práctica como aplicación original completa.
- **Atenea**: interfaz y backend originales de voz/reserva localizados; verificar el servicio y permisos de las operaciones reales sin realizar reservas de prueba ni permitir acceso a registros.
- **IAProd herramientas personales**: backend original localizado; mantener acceso autenticado y no exponer correo, agenda o terminal a visitantes.
- **EliteScout**: fuente original conservada, búsqueda/precios automáticos no acreditados; no introducir datos de sustitución ni depender de proveedores cerrados o cuotas no verificadas.
- **Perfume Trading**: Next original activo; no reemplazar por la alternativa local.
- **MAPFRE/InfoCol**: original conserva su acceso existente; no sustituir por ejemplo ficticio ni abrir expedientes en una auditoría de catálogo.
- **Nominalia**: sincronización de catálogo y builds alternativos pendientes de sesión autenticada. No sobrescribir assets personales existentes; mantener el mismo origen, backups exactos y verificación por hash.

## Contrato de aceptación por proyecto

1. Confirmar fuente original (repo, commit, versión Site si procede). No confundir el último artefacto con la fuente editable auténtica.
2. Incorporar sólo mejoras comprobables: conservar finalidad, diseño, funciones y datos; documentar cambios, dependencias, límites y rollback.
3. Verificar build y mínimo smoke en la entrada real; distinguir público, owner y servicio externo sin exponer claves. Evitar inferencias innecesarias.
4. Publicar una revisión identificable, comprobar URL canónica e integridad de recursos, sincronizar el catálogo y copias. Preservar datos de navegador y no cambiar orígenes sin migración explícita.
5. Retirar duplicados/repos sólo después de verificar dependencias y contar con aprobación de Manu. No eliminar historial, assets ni datos.
