# LogiSearch Focus8 — reparación Nominalia v20r (31/12/2026)

La fuente funcional original es `manu-alvarez/manu-alvarez.github.io`, commit `5d1462ea4e147fd6fb340ed922c78d1a81f60e26`, directorio `apps/logisearch`. El original en Pages permanece intacto. Nominalia devolvía HTML 200 con raíz en blanco: dependencias .mjs con MIME application/octet-stream y cbm-planner.mjs ausente.

## Reparación publicada y verificada

13 módulos renombrados a .focus8.js y sus referencias relativas reescritas; entrada HTML actualizada, sin reconstruir la app. El resto de los JS/CSS de aplicación, las rutas de fuentes oficiales, la configuración runtime y los datos permanecen intactos. Se publicó un paquete de 14 archivos, módulos primero, HTML último. SHA256 del ZIP efectivamente publicado: `ccf19d6e788bce06c7b3e367b55ae38a9ac3a24edcd052bb176e4a1bedcd6940`. La revisión de producción verificó 14/14 hashes, MIME JavaScript externo, portada intacta e importador temporal 404; navegación Operaciones y cálculo CBM con 25 palets. No inferencias ni acceso a datos personales.

## Reproducción offline

Con checkout local del commit original exacto (no descargar otros recursos):

```sh
python3 build_compat.py /ruta/al/checkout/apps/logisearch ./logisearch-compat.zip
```

El script no usa red ni credenciales, no publica, no modifica fuente y falla si un solo hash no coincide con `manifest.json`. La reconstrucción se ha probado contra el ZIP original: 14/14 archivos byte-idénticos; la metadata de compresión ZIP puede variar. `preconditions.json` conserva la evidencia previa al corte, `verified.json` el resultado posterior. No se incluyen importadores, tokens ni claves. Cualquier futuro despliegue requerirá autorización y validación de precondiciones actualizadas.
