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
