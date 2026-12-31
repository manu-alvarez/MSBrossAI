# Mantenimiento de catálogo: entrada única

Cada tarjeta de portada conduce a su ficha y cada ficha ofrece una única apertura principal, salvo LiteLLM, servicio local sin URL pública. Los enlaces alternativos siguen en `catalogo.json` y se preservan las fuentes/Pages; no se usan como segundas entradas en el cuerpo de la ficha. Las referencias documentales, avisos y protecciones de acceso se mantienen. En Nikolina la interfaz de voz original enlaza Admin y Dev; en Perfume Trading el cotizador pertenece al proyecto original.

La portada contiene un snapshot inline de `card`: al actualizar `catalogo.json`, sincronizar `const APPS` sin cambiar el orden, las rutas, el almacenamiento de favoritos ni las funciones de filtro. Comprobación reproducible para CI (no modifica archivos):

```python
import json, pathlib, re, html
root = pathlib.Path('www')
catalogue = json.loads((root / 'catalogo.json').read_text())
items = catalogue['items']
assert len(items) == 55
home = (root / 'index.html').read_text()
ap = re.search(r'const APPS=(\[.*?\]);', home, re.S)
assert ap and json.loads(ap.group(1)) == [x['card'] for x in items]
assert len({x['card']['href'] for x in items}) == len(items)
for x in items:
    page = root / x['card']['href'].strip('/') / 'index.html'
    data = page.read_text()
    count = len(re.findall(r'<a\b[^>]*class="[^"]*\b(?:run-btn|action-btn-primary)\b[^"]*"', data, re.I))
    assert count == (1 if x['target'] else 0), x['id']
    if x['target']:
        assert x['target'] in data, x['id']
    footer = re.search(r'<footer\b.*?</footer>', data, re.S | re.I)
    assert footer and html.unescape(footer.group()).count(x['name'] + ' · MSBrossAI 2027') == 1, x['id']
```

Publicación incremental: validar manifiesto de precondiciones y hashes; fichas y JSON primero, `index.html` al final. No desplegar ni sustituir originales o datos. Prueba de escritorio/móvil: 55 tarjetas, búsqueda, filtro y persistencia de favoritos, una CTA por ficha, sin ejecutar aplicaciones ni acceder a datos reales.

Edelweiss: copia fiel del bundle compilado histórico recuperado, seis modos locales; no se atribuye al commit antiguo de Git. Se conserva el acceso anterior como respaldo en metadata, no como segundo lanzamiento. La copia no incluye identidad, registros, captura ni redes; se retiró registro de service worker y se neutralizó texto médico del temporizador. El paquete de cuatro recursos está separado del repositorio de catálogo. MAPFRE conserva su acceso original protegido mientras no se disponga de fuente funcional adecuada.
