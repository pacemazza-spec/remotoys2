# Auditoría Remotoys V4
Base: 4d14895a6f8ff7980309707936f277be6f7c8312. HTML multipágina, JS vanilla, catálogo local 34 SKU y 160 WebP. No hay backend.

## Prioridades
P0: preservar catálogo, exclusiones y checkout WhatsApp. P1: simplificar estilo, búsqueda tolerante a errores, facetas acumulables, vista rápida, undo, validación contextual. P2: preload, accesibilidad, safe areas, feedback táctil, sincronización entre pestañas y disclosure. Se conserva Archivo y la fotografía original.

## Decisiones
No se implementan OTP, idempotencia de servidor, SWR ni service worker porque no existe API o autenticación y pueden introducir datos obsoletos. Skeleton y BlurHash no aportan al catálogo local prerenderizado. Safe triangle no aplica a menús sin hover. Predictive back, scroll restoration y transiciones se dejan al navegador. Se conservan WebP originales; no se generan variantes AVIF sin evaluación visual. No se inventa disponibilidad ni ventas confirmadas. Sin dependencias nuevas de runtime.

## Archivos
js/site.js, css/site.css, ocho páginas principales, tests/smoke.cjs y este documento. Catálogo, precios, imágenes y sitemap intactos. Las fichas individuales usan los mismos recursos compartidos; sus URLs de caché anteriores podrán requerir recarga.

## Validación y límites
Sintaxis JS comprobada; pruebas Playwright ampliadas y pendientes de ejecución en Actions al momento del commit. No se envían pedidos reales. No hay medición Lighthouse ni verificación física Safari/Android. GitHub Pages es entorno de prueba, no hosting comercial definitivo.

## V4.0.1 — Corrección de regresión
Run 46978141026: el campo de tipo search consumía Escape y el command dialog permanecía abierto, interceptando el clic de vista rápida. Se gestiona Escape explícitamente en fase de captura, sin interferir cuando no hay diálogo abierto, y se conserva el bloqueo de scroll si otro diálogo está abierto. La prueba exige cierre real antes de seguir, usa el botón submit inequívoco (existe ahora un botón de shortcut) y prueba restauración del carrito. Se mantiene el catálogo intacto. Nueva ejecución pendiente de confirmación.

## V4.1 — Dirección de arte y auditoría visual de componentes
La portada V3.3/V4.0 usaba una foto de catálogo y no la gráfica aprobada. V4.1 incorpora la parte visual de la gráfica de campaña original, recortada para no duplicar titulares ni botones, en assets/campana/hero-remotoys.webp (1056×821, 88.024 bytes; SHA-256 918768e0cb216db50f725c59f358a08d455de4dc32dfa4f5f2360f28ca4a9e8a). El texto y CTA son HTML, no áreas clicables de una imagen. El vehículo es una ilustración conceptual, no un SKU ni una promesa de disponibilidad: se etiqueta como imagen de campaña y no se enlaza a una ficha. Las fotos reales de los productos se mantienen.

- Portada asimétrica oscura, titular Archivo 700 italic de campaña; UI Archivo 400/500/600, pesos moderados.
- Radios: controles 8 px, tarjetas 12 px, hero 14 px; sombras mínimas, contraste, etiquetas y textos comerciales más directos.
- Microinteracciones CSS breves en CTA, tarjetas, galería, carrito y diálogos; reduced motion, sin animación de carga bloqueante ni dependencias de runtime nuevas.
- Mobile: imagen arriba y CTA debajo, objetivos táctiles de 44 px, sin carruseles automáticos.
- Recursos versionados 4.1 en páginas principales y fichas, prioridad/preload del WebP nuevo. Las fichas estáticas se regeneran desde el mismo catálogo, con sus metadatos y datos estructurados.
- No se alteran SKU, stock, precios, características ni checkout; 34 productos activos y 160 fotos de producto. Un recurso adicional de campaña.
- Validación: digest del recurso verificado al crear blob, sintaxis JS y pruebas ampliadas (imagen de campaña, enlaces CTA, estilo del titular, ancho móvil, flujo Premium RC). Pendiente confirmar ejecución Actions y revisión visual física.
