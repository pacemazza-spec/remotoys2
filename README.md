# REMOTOYS — Ecommerce

> **Entrada vigente (V7.9):** [PROJECT-CONTEXT.md](PROJECT-CONTEXT.md) · [Índice de documentación](docs/README.md) · [Agentes](AGENTS.md) · [Roadmap](docs/ROADMAP.md). La información que sigue es histórica (V1–V4.4); no usarla como descripción del backend/despliegue vigente.

## Probar
1. Descomprime el ZIP completo.
2. Abre `Remotoys_Demo.html` en Chrome, Firefox, Safari o Edge. Esta versión contiene todas las imágenes, los datos y los estilos en un solo archivo. Permite probar las ocho vistas sin servidor.
3. Para probar la versión multipágina (la destinada a hosting), abre una terminal en la carpeta del proyecto y ejecuta `python3 -m http.server 8000`; visita `http://localhost:8000/`. También puedes abrir index.html directamente, pero la persistencia de localStorage bajo file:// depende del navegador.
4. Agrega productos, modifica cantidades, revisa el checkout y pulsa Enviar pedido por WhatsApp. WhatsApp abrirá un mensaje preparado; el cliente debe confirmar el envío. No se efectúa un cobro ni se registra una orden en el servidor.

## Publicar
Sube `index.html`, los otros siete HTML, `assets/`, `css/`, `js/` y `data/productos.js` al directorio público de un hosting estático HTTPS. No es necesario subir el Excel, CSV, JSON, demo ni los documentos de control interno. Usa el `index.html` como entrada. Se recomienda validar previamente precios, disponibilidad, derechos de uso de las fotografías, despacho, garantías, políticas de compra, privacidad y la información legal de la empresa. No se incluye dominio, hosting, analítica, pasarela de pago, inventario ni backend. El SEO es básico: títulos, descripción, navegación; para indexación avanzada conviene generar páginas estáticas por SKU y sitemap con el dominio definitivo.

## Estructura
- `index.html`: inicio, banners compuestos con fotografías reales, categorías y selección de productos.
- `catalogo.html`: filtros por categoría/precio, buscador, orden.
- `producto.html?sku=...`: ficha por SKU con galería, características y contenido de caja.
- `comparador.html`: compara hasta tres modelos.
- `carrito.html`: productos y cantidades.
- `checkout.html`: formulario, resumen, mensaje al +56 9 6657 3795.
- `nosotros.html`, `contacto.html`: marca y atención al cliente.
- `assets/productos/`: imágenes WebP extraídas de los PDF, nombradas por SKU.
- `assets/logo.png`, `assets/logo-dark.png`: versiones extraídas del manual gráfico oficial.
- `css/site.css`: variables de color y componentes responsive. Helvetica/Arial como tipografía web de sistema; no se redistribuyen fuentes.
- `js/site.js`: lógica de tienda, sin dependencias externas.
- `data/productos.json`, `data/productos.js`, `data/productos.csv`, `data/productos.xlsx`: inventario de catálogo. El JSON es la fuente editable de la web; productos.js es la copia que consume el navegador. Los otros formatos son exportaciones y no actualizan la web automáticamente.
- `data/fuentes.json`: 37 registros originales y páginas.

## Actualización de catálogo
Edita `data/productos.json` (precios CLP enteros, rutas relativas de imágenes, SKU únicos). Ejecuta `python3 sincronizar.py` para regenerar productos.js y el CSV. El Excel es una exportación editable independiente; debe mantenerse alineado si modificas precios. La demo autocontenida es una instantánea, se regenera con el mismo script. Si cambias el WhatsApp, modifica la constante WA y los textos de contacto en js/site.js, y vuelve a generar la demo.

## Criterios
36 SKU únicos / 37 registros fuente / 166 imágenes asociadas / 7 categorías. Se priorizó Remotoys 2026 por SKU exacto: BC1043 $32.990 frente a BM 2025 $34.990. Los 16 SKU exclusivos de BM conservan su precio de 2025, pendiente de validación. NO.2093 y NO.2093E se mantienen separados por sus diferentes SKU. Las especificaciones se basan en lo informado por cada catálogo, no en pruebas físicas. No se afirma stock. Las fotografías incluyen algunas composiciones técnicas y distintas variantes de color, no representan necesariamente inventario disponible. Las categorías complementarias fueron definidas para la navegación. El diseño web deriva del manual y del catálogo; los textos comerciales son nuevos.

## Verificación
Se verificó la versión autocontenida en Chromium: inicio, 36 productos, búsqueda por SKU, comparación, galería, carrito, modificación de cantidades, subtotal, formulario, URL de WhatsApp y ancho móvil. El pedido de prueba no fue enviado. El entorno bloqueó la navegación HTTP/file directa durante la prueba, por lo que la versión multipágina se revisó mediante los mismos recursos y validación de rutas, pero no se completó una prueba end-to-end alojada. Verifica en tu hosting antes de publicar.


## Actualización V3 — experiencia de compra

- El sitio publicado conserva 36 SKU, precios, fotografías y los datos originales. Las fichas SEO se generan en `p-SKU.html` con contenido estático, metadatos únicos y datos estructurados Product. `producto.html?sku=...` sigue funcionando.
- Buscador global, filtros persistentes por URL, accesos por presupuesto e intención, galería ampliable, carrito lateral, CTA móvil y compra asistida por WhatsApp.
- El `sitemap.xml` y canonical usan la dirección de GitHub Pages de pruebas. Cambiar ambas referencias al migrar al dominio comercial. No se publica disponibilidad ni garantías no confirmadas.
- Se emiten eventos `add_to_cart`, `view_item`, `begin_checkout` y `whatsapp_order_request` a `window.dataLayer` y `remotoys:event`. No se conecta ningún servicio de medición ni se incluyen datos personales. Activar GA4/Meta solo con identificadores reales y consentimiento adecuado.
- `Remotoys_Demo.html` sigue siendo la demo V1 de respaldo; la versión actual es la multipágina.
- Si se cambian los precios o productos, regenerar las páginas estáticas de SKU y sitemap, además de sincronizar productos.js. No editar el catálogo sin revisar la fuente.

## V3.2 — Catálogo activo

34 SKU activos / 160 imágenes asociadas al catálogo activo. `SCY-16303` y `NO.628E` fueron retirados por falta de stock el 2026-12-02. Sus datos originales se conservan en `data/productos-retirados.json` y sus fotografías en `assets/productos/`; las fichas públicas antiguas muestran un aviso sin compra, y no forman parte del sitemap. `data/productos.xlsx` y `data/fuentes.json` se conservan como registros históricos originales; para el catálogo activo usar `data/productos.json`, `data/productos.js` y `data/productos.csv`. La demo anterior redirige a la tienda vigente para evitar compras con datos obsoletos. Restaurar un SKU exige regenerar los datos, fichas, sitemap y referencias de portada.

## V3.4 — Tipografía Archivo

Archivo es la familia principal de toda la tienda: pesos 400 para texto, 500 para navegación y producto, 600 para titulares y precios. Se carga desde Google Fonts con Arial/Helvetica como respaldo; el logo oficial se mantiene sin cambios. Las páginas activas y retiradas usan la versión 3.4 de los recursos para evitar caché anterior. La comparativa `tipografias.html` permanece independiente.

## V4.2 — Integridad y SEO

Ejecutar `node scripts/sync-catalog.cjs` tras cambios aprobados a `data/productos.json`; `--check` comprueba los derivados. Las fichas y las siete categorías se generan desde el catálogo activo. Eliminar la restauración histórica evita sobrescribir el catálogo vigente. Las fuentes y XLSX originales son históricos. CSP meta limitada; sin backend, stock vivo ni pagos. Ver `docs/AUDITORIA-V4.2.md`.

## V4.2.1 — WhatsApp

Shared filled Bootstrap Icons WhatsApp SVG (v1.13.1, https://github.com/twbs/icons/blob/v1.13.1/icons/whatsapp.svg; MIT license in docs/licenses/bootstrap-icons-MIT.txt). No runtime dependency. Original phone and order payload unchanged. Storefront assets versioned 4.2.1.

## V4.3 — Motion

See docs/MOTION-V4.3.md. Local pinned Anime.js v4.2.2, MIT; js/motion.js is an optional dynamic module. Site behavior remains independent of animation. Normal, reduced-motion and unavailable-vendor regression cases included. No changes to catalog or checkout payload.

## V4.4 — Taste Edition

See docs/TASTE-AUDIT-V4.4.md: editorial photo-led feature, clear retail copy, simpler category directory and product cards, narrower motion system. Existing product data, prices, photographs, checkout, WhatsApp and SEO preserved. Comparative QA at four breakpoints.
