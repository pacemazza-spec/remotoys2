# Remotoys V12.1

El sitio conserva las rutas, las fotos, el sitemap y el archivo de verificación de Google. El build actualiza títulos y descripciones de portada, catálogo, categorías y fichas. El precio y la disponibilidad de la oferta se incorporan al JSON-LD al recibir datos públicos confirmados. Con inventario desconocido no se emite una oferta.

## Medición

Los eventos locales view_item, add_to_cart, view_cart, begin_checkout y whatsapp_order_request incluyen los artículos y valores en CLP. El último mide un intento de abrir WhatsApp. No confirma envío, pago ni venta. No se carga una etiqueta externa. Antes de activar GA4, configurar el flujo web, revisar privacidad y validar los eventos en DebugView.

## Antes de publicar en Shopping

Confirmar el inventario por SKU, permitir cerrar el pedido en el sitio, comprobar las condiciones de pago, envío y devolución y validar la coincidencia de datos entre ficha y catálogo. Mantener desactivada la publicación mientras falten estos requisitos.

## Pruebas

Ejecutar en serie los scripts de tests que regeneran dist. Usar seo-build.cjs para las reglas de indexación, live-storefront.cjs para stock simulado y pedidos, y prerender-load.cjs para la transición al catálogo en vivo.
