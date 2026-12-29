# MSBross · Nominalia como origen principal (2026.12.29.17)

## Decisión de alojamiento

- Nominalia es el destino principal de `msbross.me`: catálogo, fichas intermedias y frontends compatibles. Se mantiene la estructura original. Microhosting PHP 8.4, 1 GB de espacio, raíz web existente; no se añade coste.
- GitHub conserva el código, historial de commits y las copias Pages que sean adecuadas. Se conserva `manuelalvarez.dev` como portfolio selectivo.
- VPS para procesos dinámicos que Nominalia no pueda ejecutar; macOS para uso personal y desarrollo. Los despliegues existentes se trasladan individualmente, con verificación y reversión. No se modifican accesos, datos privados ni repositorios originales.
- LiveKit Nikolina (restaurante) e IT English Coach son aplicaciones independientes: no se fusionan ni se cambian sus agentes por compartir infraestructura.

## Lote de sincronización

| Aplicación | Fuente | Principal | Respaldo |
|---|---|---|---|
| MOKO-TOOLS | `MOKO-TOOLS@93652a3` | https://msbross.me/app/moko-tools/ | https://manuelalvarez.dev/moko-tools/ |
| TaskFlow Pro | `TaskFlowPro@9a74f65` | https://msbross.me/app/taskflow/ | https://manuelalvarez.dev/taskflow/ |
| Tu Energía Maya | `TuEnergiaMaya@7a703f6` | https://msbross.me/app/tu-energia-maya/ | https://manuelalvarez.dev/TuEnergiaMaya/ |

Se han servido primero los recursos y después las páginas de entrada. Las tres páginas y un recurso JavaScript representativo por app devolvieron HTTP 200 y coinciden exactamente con los artefactos preparados. Se preservan los archivos existentes no incluidos en el lote y no se consumen modelos de IA. La app Android no se toca. Las rutas alternativas de Pages no comparten automáticamente el almacenamiento de navegador; usar el origen habitual para datos persistentes.

El catálogo conserva las 56 fichas de v16 y actualiza las tres rutas principales y la información de verificación. El archivo de despliegue v17 contiene 19 archivos; su publicación se comprueba por versión y contenido desde la URL pública. Existe respaldo local de los archivos públicos reemplazables v14, sin modificaciones de datos privados.

## Estado de publicación

**Publicado y verificado el 29/12/2026 a las 18:19 CET** en [msbross.me](https://msbross.me/?v=20261229.17). Los 19 archivos del catálogo coinciden byte a byte con el artefacto de GitHub, incluyendo `catalogo.json` (versión `2026.12.29.17`, 56 fichas únicas). Los tres frontends de Nominalia coinciden exactamente con los puntos de entrada publicados. La incidencia anterior de sesión caducada durante la carga quedó resuelta al renovar el gestor de archivos. No hubo cambios de datos ni de permisos, ni gasto de cuotas de IA.
