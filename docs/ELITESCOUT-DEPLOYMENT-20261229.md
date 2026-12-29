# EliteScout · runtime público VPS

Publicado y verificado el 29/12/2026 en [la misma URL pública](https://api.msbross.me/app/elitescout/). Se conserva la portada original, el comparador y los estados de disponibilidad honestos. El servicio Next.js es persistente, sin privilegios, comparte el runtime Node 22.23.5 existente y no añade coste. El origen macOS anterior permanece como respaldo; el ingreso todavía pasa por macOS, por lo que no se declara independencia de ese equipo.

## Verificación

- Portada y service worker HTTP 200, coincidencia exacta con el runtime VPS.
- Comparación con datos ficticios 200 y resultado esperado; pruebas unitarias 5/5.
- Módulos sin proveedor mantienen indisponibilidad, sin inventar precios.
- La ruta familiar ya no estaba disponible públicamente y conserva ese estado (404); sus fuentes y datos originales quedan en su entorno existente, no se copiaron al staging VPS.
- Service worker aislado al ámbito de EliteScout, sin caché de APIs ni borrado de otras aplicaciones.
- Reversión de origen preparada; solo se modificaron las rutas del servicio EliteScout. No se alteró DNS ni se consumieron inferencias.

## Reproducción del release

Fuente original: `apps/elitescout/` a partir de `ea4fc40ba58bb02b6c5aca287af27f4aa0378291`; 56 archivos versionados del perfil publicado coinciden con la revisión. El archivo generado por Next no se incorpora al repositorio original. El [parche público](../deploy/elitescout-public/elitescout-public-runtime.patch) se aplica únicamente en una copia de release aislada, seleccionando los archivos según el [manifiesto](../deploy/elitescout-public/public-source-manifest.sha256). Excluye módulos no publicados y todos los datos, variables de entorno y credenciales; no elimina ni modifica las fuentes originales. [Hashes de los cinco cambios](../deploy/elitescout-public/changed-source-sha256.json). El parche se comprobó con `git apply --check` y los cinco archivos resultantes coinciden byte a byte con el despliegue. SHA-256 del parche: `ab29810f205ec9d3a0c529fafa54188e6ce159d74a5c5e59fdeac09be7bd5aee`.
