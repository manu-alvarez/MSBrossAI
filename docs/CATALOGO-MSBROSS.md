# Catálogo MSBross: publicación y estados

`www/catalogo.json` registra las fichas, estado de verificación, ruta canónica y alternativas técnicas. La portada contiene el mismo conjunto de tarjetas; mantener ambos sincronizados al editar. Las dos rutas antiguas de Beca Laud permanecen como accesos integrados, no tarjetas independientes.

Ejecutar `node scripts/deploy-pages.mjs` desde un checkout; el ZIP incluye fichas, aliases y controlador PHP, nunca la configuración privada. En Nominalia utilizar gestor HTTPS en /www-msbross; verificar fichas y reemplazar index.html al final.

El controlador de acceso privado exige el fichero PHP `msb-access-config.php` fuera de la raíz web (permisos 0600) con salt/hash PBKDF2, rate_salt y mapa de destinos establecido por administrador. No guardar claves ni hashes en este repositorio. La clave protege la entrada desde MSBross, no sustituye la autenticación del servicio original o Tailscale. No poner enlaces a datos privados sin protección de origen.

Los estados diferencian servicios verificados, herramientas locales, demostraciones, servicios parcialmente conectados y pendientes. No declarar producción basándose solo en HTTP 200.
