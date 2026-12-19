# V13.2.1 — Fragmentos de producto (Google Search Console)

## Motivo y alcance

Search Console notificó que faltaba `offers`, `review` o `aggregateRating`. La política anterior de V13.2 omitía `offers` en HTML inicial y también después de cargar el catálogo si el stock era desconocido. Google requiere una de esas tres propiedades para un fragmento de producto; `Offer.price` es obligatorio, `priceCurrency` y disponibilidad son recomendados. Referencia oficial: https://developers.google.com/search/docs/appearance/structured-data/product-snippet

- Comprobación read-only de `rt_storefront_catalog`: 34 SKU publicados, paridad completa de precio CLP con `data/productos.json` antes del cambio, 34 con disponibilidad `unknown`. No se alteran precios, inventario, base de datos o flujos de compra.
- Cada ficha canónica entrega un `Product.offers` con `Offer`, precio público de catálogo, CLP y URL canónica. Coincide con el precio visible inicial; no indica disponibilidad, reseñas, descuentos, stock ni condiciones que no estén verificados. No se declara Offer en portadas, guías o categorías.
- Después de la respuesta válida del RPC, el precio se reemplaza por el vigente (también con stock desconocido). `InStock`/`OutOfStock` únicamente si el RPC confirma `available`/`sold_out`. Si falta el SKU, la respuesta falla o el precio no es válido, se retira el nodo Product y su enlace en WebPage, conservando el resto del grafo y la seguridad existente de checkout.
- HTML inicial sigue siendo una fotografía de publicación, no stock vivo. Cambios comerciales requieren publicación de snapshot para mantener frescos los precios estáticos; el JS refleja el precio vivo sin ampliar las llamadas. Si un crawler lee solo HTML entre publicaciones puede ver el precio de catálogo anterior. Google controla cuándo vuelve a rastrear y si muestra un fragmento. Disponibilidad sin confirmar y reseñas inexistentes pueden generar advertencias no críticas; nunca se rellenan con información falsa. No implica elegibilidad para fichas de comerciantes / Shopping con compra directa.

## Validaciones

`tests/seo-build.cjs`: precio/moneda/URL exactos y visibles en las 34 fichas, ausencia de disponibilidad estática, no inventar reviews y no marcar colecciones como productos. `tests/live-storefront.cjs`: precio vivo modificado con los tres estados de disponibilidad; ausencia de Product incompleto en caída o retiro; no alteración de checkout. CI ejecuta regresiones existentes de tienda, navegador y rendimiento. Después del deploy, verificar el HTML público de cada SKU y solicitar validación del problema en Search Console.
