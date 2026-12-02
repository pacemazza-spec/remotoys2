# Auditoría V4.2
Base c6cc9b7e345fcb8b2e445012c7c9e49a8b180d5d: 231 archivos, 10.511.320 bytes, 34 SKU, 160 imágenes activas. V4.1 pruebas y Pages exitosos. No se localizó un checklist nuevo adjunto; se usa el anterior del chat. No se audita historial completo ni dispositivos físicos.

P0: retirar restore histórico (reintroducía 36 SKU); stock centralizado ausente. P1: 15 SKU BM-only requieren confirmar precios/stock; generador único, SEO de categorías, CSP, validación, pruebas comparativas. P2: deuda CSS, imágenes responsivas, hosting. Datos originales intactos.

| Punto | Base | Candidato | Evidencia/límite |
|---|---|---|---|
| Identidad, tipografía, foto, color, espaciado | Implementado | Implementado | V4.1 intacta; foco/controles |
| Skeleton, SWR | No aplicable | No aplicable | Sin API; evitar datos obsoletos |
| Optimistic updates | Implementado | Implementado | Carrito local, no servidor |
| Command menu, shortcuts, undo | Implementado | Implementado | Smoke y código |
| Pre-render | Parcial | Implementado en código | Hero, productos y categorías estáticos |
| BlurHash, view transitions | No implementado | No implementado | No se justifica sin evidencia |
| Swipe dismiss | Implementado en código | Implementado en código | Dispositivo físico pendiente |
| Animaciones interruptibles, hit slop | Parcial | Parcial | Movimiento reducido y objetivos táctiles |
| Predictive back | No aplicable | No aplicable | Navegador |
| Safe areas | Implementado | Implementado | CSS |
| OTP, idempotency keys, safe triangle | No aplicable | No aplicable | Sin auth, API de pedido, hover megamenu |
| Tabular numbers, balanced headlines | Implementado | Implementado | CSS |
| Continuous corners | Parcial | Parcial | Radios estándar, no algoritmo especial |
| Persistent cart/drawer/sticky CTA | Implementado | Implementado | Smoke; claves inválidas rechazadas |
| Quick view, instant/fuzzy search | Implementado | Implementado | Búsqueda limitada 120 caracteres |
| Faceted filters | Parcial | Parcial | Combinables; sin recuento dinámico por faceta |
| Zoom, comparación | Implementado | Implementado | Smoke y código |
| Progressive disclosure, recommendations | Implementado | Implementado | Código |
| Empty states | Implementado | Implementado | Catálogo/carrito/404 |
| Inline validation | Implementado | Implementado | Fallback WhatsApp |
| Scroll restoration | Parcial | Parcial | Nativa |
| Touch feedback | Implementado | Implementado | CSS |
| Responsive | Parcial | Parcial | Pruebas viewport, no equipo físico |
| WebP/AVIF/srcset | Parcial | Parcial | WebP, sin variantes |
| Lazy loading/hero priority | Implementado | Implementado | HTML |
| CLS | Parcial | Parcial | Hero prerender; métricas pendientes |
| Teclado / accesibilidad | Parcial | Parcial | ARIA, foco, axe pendiente |
| Reduced motion | Implementado | Implementado | CSS |
| SEO/OG | Parcial | Parcial | 7 categorías, breadcrumbs, sitemap, no rich-results validados |
| Semántica HTML | Parcial | Parcial | Auditoría axe pendiente |
| Dependencias runtime | Implementado | Implementado | Vanilla |
| GitHub Pages | Implementado | Implementado | Entorno de pruebas; despliegue candidato pendiente |
| Integridad de datos | Implementado | Implementado | JSON e imágenes intactos; generator check |
| WhatsApp | Implementado | Implementado | No se simula pedido ni pago |
| Seguridad | Parcial | Parcial | CSP meta, sin headers servidor ni rate limiting |
| Privacidad | Parcial | Parcial | Sin persistencia PII ni analytics externo; aviso legal pendiente |
| Backoffice, stock, pagos, gestión pedidos | No implementado | No implementado | Backend, servicios, credenciales |
| Analytics/Search Console | No implementado | No implementado | Dominio, acceso, consentimiento |
| Información comercial/legal | Parcial | Parcial | Identidad legal, garantía, despacho y stock deben validarse |

## Cambios
JS/CSS, páginas principales y fichas, 7 páginas de categoría, 404, sitemap, data JS/CSV, script generador y wrapper Python, smoke, README y documentación. Se elimina restore workflow. Se conservan JSON, imágenes, precios y exclusiones. No se añade Offer/availability ni reseñas sin validar comercio. No se introducen dependencias runtime. Resultados de pruebas separados de la inspección de código; no afirmar mejora cuantitativa hasta disponer de medición.
