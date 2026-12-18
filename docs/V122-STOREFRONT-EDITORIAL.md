# V12.2 — Editorial retail, 17-12-2026 (Chile)

## Alcance y dirección
- Retail de radiocontrol, fotos reales y precios de catálogo. Acción principal: agregar y solicitar por WhatsApp; no pago web, ni stock inventado.
- Preservar logo, base cromática carbón/marfil/naranja #F79817, portada y navegación de V12.1. Archivo local (Google Fonts upstream Archivo v25, OFL incluida, WOFF2 Latin variable 400–800, 22.400 bytes (subconjunto Latin para castellano; sin hinting)). V11 había impuesto Arial y Vercel quitaba las hojas externas, por eso producción no estaba usando Archivo.
- Tipografía legible y jerarquía editorial, nombre/precio primero; contraste de categorías (blanco/carbono), imagen completa, menos badges/paneles redondeados, menos espacio muerto. Filtros pertinentes y selección de categoría sin etiqueta duplicada. CTA naranja, verde solo para WhatsApp, stock desconocido neutral.
- Ficha: galería de navegación superpuesta, miniaturas compactas, botón/selector juntos, especificaciones en línea, barra de compra móvil sin duplicación cuando el botón principal completo está a la vista (fallback sin IntersectionObserver). Se mantienen zoom, swipe, comparador, disponibilidad y relacionados.
- Checkout: resumen compacto con total encima y detalle desplegable (cerrado inicialmente en móvil, abierto escritorio y estado preservado en recotizaciones); textos de despacho y privacidad más concisos; sin cambios a payload, quote, descuento ni envío.
- Corregida extracción técnica por campo: se confundían escala 1:24 y canales 11 en 9008D. Funciones y canales no son equivalentes; ante valores contradictorios no se destaca el número.
- Marcado HTML-first y cliente comparten plantillas. Cache bust del CSS/JS en Vercel. Guías usan la misma fuente local. Sin dependencias nuevas de JavaScript, sin migraciones, ni cambios de precios/inventario, tracking o credenciales.
- No se adopta el layout de landing a una pantalla por sección de Taste Skill (excepción retail de AGENTS.md); se conserva la capa de motion existente, el contacto real y las fotos de catálogo. No se añadieron efectos/dependencias de demo.

## Baseline y validación
Antes de editar: HEAD/producción `c721d66257122b2815983e6d66c3047474286ae7` Vercel READY `dpl_BFrLeUEqH5R22tHhm6xKQpKAkW33`, storefront y backoffice CI green. Historial Supabase inspeccionado read-only, 19 migraciones hasta `20261208005336`. Sin cambios de base.
- Pruebas previstas: sync, SEO y analytics, smoke, motion, shared cart, video, discovery, B2B, publicación de fixture, live storefront, prerender, matriz editorial y performance.
- El checkout y las pruebas de galería usan fixtures; no realizan pedidos reales ni abren WhatsApp real. El escenario de foto del 9008D se compara con baseline en Chromium móvil 390 y escritorio 1440.
- La política de merge es validar CI y preview antes de promover; revertir commit/volver a deployment anterior si hubiera regresión. Safari físico no disponible en este entorno.
