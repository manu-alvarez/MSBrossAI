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

Verificación final 29/12: los tres frontends de Nominalia coinciden exactamente con los puntos de entrada publicados. El catálogo v17 está listo y versionado; su carga en el gestor de Nominalia devolvió HTTP 404 dos veces, por lo que el catálogo público sigue en v14. No se ha dejado el ZIP parcialmente accesible (HTTP 404). Mantener v14 hasta que el gestor acepte la carga; no afirmar que v17 esté desplegado hasta verificarlo.
