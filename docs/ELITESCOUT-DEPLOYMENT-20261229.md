# EliteScout · runtime público VPS

Publicado y verificado el 29/12/2026 en [la misma URL pública](https://api.msbross.me/app/elitescout/). Se conserva la portada original, el comparador y los estados de disponibilidad honestos. El servicio Next.js es persistente, sin privilegios, comparte el runtime Node 22.23.5 existente y no añade coste. El origen macOS anterior permanece como respaldo; el ingreso todavía pasa por macOS, por lo que no se declara independencia de ese equipo.

## Verificación

- Portada y service worker HTTP 200, coincidencia exacta con el runtime VPS.
- Comparación con datos ficticios 200 y resultado esperado; pruebas unitarias 5/5.
- Módulos sin proveedor mantienen indisponibilidad, sin inventar precios.
- La ruta familiar ya no estaba disponible públicamente y conserva ese estado (404); sus fuentes y datos originales quedan en su entorno existente, no se copiaron al staging VPS.
- Service worker aislado al ámbito de EliteScout, sin caché de APIs ni borrado de otras aplicaciones.
- Reversión de origen preparada; solo se modificaron las rutas del servicio EliteScout. No se alteró DNS ni se consumieron inferencias.

La integración de los ajustes de fuente se documentará contra la revisión original; no se sustituye el repositorio ni se eliminan fuentes originales.
