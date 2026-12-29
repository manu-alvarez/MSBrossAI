# Arquitectura de despliegue · MSBross

Fecha: 29/12/2026. La decisión prioriza Nominalia para el sitio `msbross.me`, manteniendo el diseño, fichas intermedias y aplicaciones originales. El catálogo v18 está publicado y verificado (56 fichas, 29/29 archivos de la última entrega exactos). Véase [registro de publicación](CATALOG-RELEASE-20261229.18.md).

## Distribución

| Destino | Responsabilidad |
|---|---|
| Nominalia | Catálogo, páginas de detalle, frontends estáticos y PHP compatibles. |
| GitHub | Fuentes originales, versiones, documentación y copias Pages cuando proceda. No es depósito de datos personales ni secretos. |
| VPS existente | Servicios dinámicos públicos que necesitan Node/Python u otro proceso persistente; gateway gratuito de IA y fallback según proyecto. |
| macOS | Desarrollo, IA local, agentes, conectores personales, datos originales y servicios que dependan de ellos. |
| manuelalvarez.dev | Portfolio de selección premium, independiente del catálogo completo. |

## Inventario operativo y criterio de ubicación

Se verificaron los 16 servicios PM2 existentes. Mantener servicios con consumidores, datos o dependencias reales; no apagar por el nombre del proceso. Nikolina e IT English Coach son aplicaciones independientes: tienen agentes de voz distintos y no se fusionan.

| Proyecto o servicio | Decisión |
|---|---|
| LiveKit Nikolina (API y agente) | Mantener el original; no mezclar con IT English Coach. |
| IT English Coach | PWA estática en Nominalia. El agente de voz original y el proxy heredado son componentes diferentes. Mantenerlos hasta verificar consumidores. |
| Gas Station, IndustrialPro, IAProd OS, Atenea, JartosDTo, TxaFitness, MAPFRE/InfoCol, Perfume Trading | Mantener gestión y datos originales en su entorno existente; frontends públicos donde corresponda sin ampliar acceso a datos o herramientas internas. |
| MSBross personal y proxy de compatibilidad | Mantener mientras haya dependencias; desacoplar por ruta y no publicar credenciales ni datos. |
| Traductor PRO | Frontend actual en Nominalia con extracción local en navegador. Mantener el parser heredado solo mientras existan otros consumidores comprobados. |
| EliteScout | Runtime principal VPS publicado y verificado; respaldo Mac e ingreso existente conservados. Véase [despliegue](ELITESCOUT-DEPLOYMENT-20261229.md). |
| L’Essence | Runtime VPS verificado; URL existente y fallback local conservados; desacoplar ingress posteriormente. |
| Gateway IA y FoZ | Servicios activos en VPS; mantener cuotas gratuitas. |

No introducir nuevos proveedores de pago, cambiar datos de usuarios, duplicar fuentes o eliminar repositorios. Migrar un servicio cada vez: fuente exacta, prueba mínima sin inferencia, rutas específicas, reversión y verificación de destino antes del corte.

## Hosting contratado

Microhosting: PHP 8.4 y contenido estático; no incluye Node.js, Python, SSH/SFTP, FTPS ni integración Git. [Documentación oficial](https://www.nominalia.com/help/faqs-microhosting-gratuito-de-nominalia/). El gestor HTTPS se usa para la publicación evitando transferencia de credenciales en claro. No se contrata ningún upgrade.

## Inventario de destinos en v18

A partir del catálogo público verificado: 30 fichas enlazan a `manuelalvarez.dev` (incluidas páginas que redirigen a runtimes y el CV), 9 a `api.msbross.me`, 8 a rutas de acceso locales, 6 a `msbross.me` directamente, una a Google Play, una a un Site y una sin destino ejecutable. La disponibilidad del catálogo en Nominalia no implica que todos sus destinos estén alojados allí. Las copias equivalentes de frontend se actualizan por lotes, sin cambiar el origen de almacenamiento que ya use cada aplicación. Traductor PRO y App Generator ya se han actualizado en Nominalia, con las copias Pages de respaldo. Las demás copias estáticas se revisarán por lote desde sus fuentes originales.
