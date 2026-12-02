# Remotoys V4 | Auditoría integral
Fecha: 2026-12-02. Base: V3.4, commit 4d14895a6f8ff7980309707936f277be6f7c8312.

## Diagnóstico y prioridades
| Prioridad | Hallazgo | Acción |
|---|---|---|
| P0 | Restauración V1 podía sobrescribir main y reponer 36 SKU | Workflow neutralizado y guardas de SKU retirados en runtime y build |
| P1 | Búsqueda literal, filtros aislados | Ranking local, tolerancia acotada a errores de escritura, SKU exacto/prefijo, facetas AND con recuentos y URL |
| P1 | Fricción entre catálogo, ficha y carrito | Vista rápida, galería y acceso inmediato a carrito, selección persistente para comparar |
| P1 | Estética acumulada y exceso de radios/sombras | Tipografía Archivo 400–600, superficies planas, foto real, titulares más informativos, bordes discretos |
| P1 | HTML inicial distinto del contenido renderizado | Generador estático compartido con runtime; pre-render completo de home, catálogo y fichas, hidratación del contenido principal de home/fichas |
| P1 | Validación insuficiente y cambios de carrito | Errores junto al campo, teléfono plausible, bloqueo temporal de doble envío, deshacer eliminación |
| P2 | Contexto al volver y navegar | URL de filtros, restauración de scroll, estado de carrito/compartición entre pestañas, barra de comparación |

## Implementado
- **Diseño:** Archivo, carbón, blanco, naranjo de marca, retícula asimétrica y foto del Buggy NO.16106. Sin ilustraciones generadas o especificaciones nuevas. Se eliminaron gradientes decorativos visibles en las superficies principales y se moderaron radios y sombras. Logo original intacto.
- **Búsqueda:** catálogo instantáneo y menú rápido Ctrl/Command+K. Coincidencias ponderadas por nombre, texto y SKU; errores de edición limitados a palabras. SKU no se aproxima a otro SKU. Navegación con teclado; resultados enlazan a fichas reales.
- **Facetas:** categoría, precio máximo, escala informada, característica y combinación de atributos extraídos del catálogo; recuentos contextuales, chips para retirar filtros y URL compartible. No se inventan atributos ausentes.
- **Compra:** carrito local persistente y drawer existente, vista rápida con galería, barra de comparación (hasta 3), CTA móvil, deshacer retiro en 10 segundos, sincronización de carrito entre pestañas, validación contextual y resumen WhatsApp intacto. Datos de formulario solo en memoria de la página, no persistidos; el cliente confirma el mensaje.
- **Accesibilidad:** diálogos nativos con cierre Escape y foco, controles etiquetados, navegación teclado en búsqueda, foco visible, objetivos táctiles ampliados, aria-pressed en miniaturas/selección, errores inline, prefers-reduced-motion, safe areas y gesto horizontal en cabecera del drawer. El gesto no sustituye al botón cerrar. Tabla de comparación conserva desplazamiento horizontal.
- **Rendimiento y SEO:** HTML generado a partir del mismo render que usa la tienda; imágenes WebP originales, lazy loading secundario, prioridad y preload de imagen principal, dimensiones reservadas por contenedores, scripts defer, huella de contenido en recursos, números tabulares en precios, sitemap/canonical/OG, JSON-LD Product y BreadcrumbList. No se incluye Offer ni disponibilidad sin datos verificados. No se promete rich results ni puntuación Lighthouse.
- **Mantenimiento:** compilador Node sin dependencias de producción; verifica archivos generados, exclusión de retirados y recursos. Se neutralizó restauración antigua; histórico conservado en git.

## Patrones descartados o limitados
| Patrón | Decisión |
|---|---|
| Skeleton/BlurHash | No añadir a contenido estático ya disponible; evitar trabajo y flashes adicionales |
| Optimistic updates | Estado local inmediato; no simular confirmación remota |
| Stale-while-revalidate/service worker | No añadir cache de catálogo persistente que pueda vender un SKU retirado |
| View transitions | No forzar transiciones globales; CSS moderado y reduced motion |
| Swipe / predictive back | Swipe de cierre en cabecera del drawer; back nativo del navegador, sin interceptar navegación del sistema |
| One-time code autofill | No existe autenticación OTP |
| Idempotency keys | No existe API de creación de pedido; protección local contra clic repetido, no garantía de idempotencia |
| Amazon safe triangle | No existe mega-menú en cascada; no implementar |
| Continuous corners | Bordes rectos consistentes con dirección editorial |
| AVIF/srcset | WebP ya existe; no duplicar variantes sin mediciones. Evaluar responsive widths y font self-hosting en siguiente fase |
| Font / backend | Google Fonts externo; fallback. Sin stock en tiempo real, pagos, cuentas ni backend |
| Analítica | DataLayer local sin integración externa; no medir clic WhatsApp como venta |

## Archivos
`js/site.js`, `css/site.css`, `scripts/build.cjs`, `sincronizar.py`, `tests/smoke.cjs`, ambos workflows, `README.md`, este documento, HTML generados (8 rutas base, 34 fichas activas, 2 fichas retiradas, redirect demo), `sitemap.xml`, `data/productos.js`, `data/productos.csv`. El JSON activo/retirado, Excel histórico y las imágenes se mantienen.

## Límites y verificación
Pruebas de escritorio y móvil emulado en Chromium por CI: catálogo, búsqueda exacta/fuzzy, facetas, quick view, comparar, recuperación del carrito, validación checkout, WhatsApp interceptado, fichas activas/retiradas, no-JS. La ejecución debe verificarse en Actions. No es certificación WCAG ni prueba en hardware iOS/Android; faltan mediciones reales de CWV, auditoría manual de lectores de pantalla, validación de precios/stock, garantías, despacho, privacidad, dominio y hosting comercial definitivo.
