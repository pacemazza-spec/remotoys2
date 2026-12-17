# Remotoys V12.1

El sitio conserva las rutas, las fotos, el sitemap y el archivo de verificación de Google. El build actualiza títulos y descripciones de portada, catálogo, categorías y fichas. El precio y la disponibilidad de la oferta se incorporan al JSON-LD al recibir datos públicos confirmados. Con inventario desconocido no se emite una oferta.

## Medición

Los eventos locales view_item, add_to_cart, view_cart, begin_checkout y whatsapp_order_request incluyen los artículos y valores en CLP. El último mide un intento de abrir WhatsApp. No confirma envío, pago ni venta. La etiqueta GA4 se incluye solo en el build de producción para remotoys.cl y carga tras aceptar la medición. La preferencia se cambia desde Privacidad. Se usa una cola separada y se excluyen parámetros de la URL, el destino y el texto del pedido de los eventos propios. Antes de publicar, desactivar en el flujo web la medición automática de clics salientes y formularios para evitar que Google capture enlaces de WhatsApp o eventos adicionales. Después del despliegue, validar en Tiempo real.

Sobre e3ecf74, ejecutar node tests/analytics.cjs en serie con los otros builds. Se probaron 390, 768, 1024 y 1440 px, consentimiento, revocación y los cinco eventos con catálogo de prueba, etiqueta interceptada y WhatsApp bloqueado. La prueba valida comandos locales, no recepción por Google.

## Antes de publicar en Shopping

Confirmar el inventario por SKU, permitir cerrar el pedido en el sitio, comprobar las condiciones de pago, envío y devolución y validar la coincidencia de datos entre ficha y catálogo. Mantener desactivada la publicación mientras falten estos requisitos.

## Pruebas

Ejecutar en serie los scripts de tests que regeneran dist. Usar seo-build.cjs para las reglas de indexación, live-storefront.cjs para stock simulado y pedidos, y prerender-load.cjs para la transición al catálogo en vivo.
