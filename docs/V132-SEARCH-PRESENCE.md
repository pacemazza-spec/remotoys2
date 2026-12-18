# V13.2.0 — Presencia de Remotoys en buscadores

## Objetivo

La marca ya aparece en Google para la búsqueda de su propio nombre. La captura mostraba un icono genérico, el dominio como nombre visible, una miniatura oscura y un resultado de catálogo poco definido. Esto no constituye una garantía de que Google reproduzca exactamente nuestros textos, favicon ni imágenes.

## Cambios

- Icono cuadrado de 192 × 192 y Apple Touch de 180 × 180, derivados del isotipo original. URL estable, sin parámetro de versión. `/favicon.ico` (16/32/48/64) disponible en raíz. Script reproducible `scripts/brand-icons.py` (Pillow, solo para regenerar activos).
- Título de portada `Remotoys Chile | Autos y maquinaria a control remoto`, descripción comercial natural y subtítulo coherente con el contenido. Catálogo con palabras comerciales claras; las categorías y fichas conservan su nomenclatura real.
- Marca `Remotoys` en Open Graph y un único WebSite/Organization en la portada; identificadores canónicos, nombre alternativo y logo cuadrado. Sin asociaciones de terceros no verificadas.
- Imágenes preferidas reales del catálogo: buggy de portada en fondo blanco y grúa horquilla para catálogo; selección curada de categorías cuando el SKU sigue publicado. En fichas se mantiene el primer original revisado. `primaryImageOfPage`, Open Graph y Twitter coherentes. `max-image-preview:large` en páginas indexables.
- Sitemap de imágenes integrado con fotos originales revisadas de los productos activos. No se publican candidatos sin revisar, miniaturas ni archivos privados. Catálogo con `CollectionPage`, `ItemList` y breadcrumbs; `WebPage` enlaza las entidades Product existentes. Sin ofertas, valoraciones ni existencias ficticias.
- Se preserva la barrera noindex para previews, administración, transacciones y otros destinos privados. No cambia la URL canónica ni el catálogo/precios/stock, pagos o Supabase. Los activos no modifican el hero ni las galerías visibles.

## Verificación

`node tests/seo-build.cjs`: dimensiones y formato de iconos, una identidad principal, URL y página canónica, referencias a imágenes reales, coherencia OG/Schema.org, inventario de fichas, aislamiento de preview y datos originales. Las pruebas de tienda/checkout se ejecutan también en CI.

## Después del despliegue

Inspeccionar la portada y el catálogo en Google Search Console y solicitar indexación; comprobar estado del sitemap existente. Google decide el aspecto final y puede tardar días o semanas en recrawlear. Los enlaces de sitio, las miniaturas y la visión general de IA no son elementos que el sitio pueda garantizar. No se debe afirmar una relación con un perfil de Mercado Libre sin verificar su identidad y URL. Los resultados enriquecidos de precios/stock quedan condicionados a información comercial verificable y elegibilidad; nunca se simulan valoraciones ni disponibilidad.
