# Remotoys — contexto maestro y punto de continuidad

**Corte: 7 de diciembre de 2026, Chile. Baseline: V8.5 + portal B2B V1 + rentabilidad V8.0.**
Este documento es la entrada para cualquier desarrollador o agente que retome el proyecto. Complementa, no reemplaza, los MD históricos. Es una reconstrucción operativa del repositorio, decisiones recuperadas de conversaciones y evidencia de proveedores, no una transcripción literal del chat.

## Objetivo y alcance
Tienda profesional de vehículos y juguetes RC, con catálogo público y backoffice real para administrar productos, categorías, imágenes, CMS, precios, inventario, logística, descuentos, pedidos y reporting. El proyecto es un entorno de desarrollo/validación; dominio productivo no significa ventas reales habilitadas. No afirmar cobros, disponibilidad o ventas no comprobadas. Mantener WhatsApp como canal de solicitud, sin cargo automático. Mercado Libre y Envíame son integraciones futuras; Mercado Pago no se activa sin autorización y validación comercial.

## Restricciones no negociables
- Cero costo incremental: no contratar ni ampliar planes, ni habilitar consumo facturable sin aprobación. Preservar Vercel Hobby y Supabase Free en el entorno de desarrollo; verificar condiciones comerciales y cuotas antes de operar ventas reales.
- Iterar de forma autónoma: inspeccionar, diseñar, implementar, probar, corregir y documentar. Cambios pequeños, reversibles; no reconstruir indiscriminadamente.
- Repositorio público: jamás secretos, tokens, llaves privadas, TOTP, contraseñas, correos privados de colaboradores, datos de clientes, copias de BD o credenciales de proveedores. Las variables de servidor se gestionan en el proveedor correspondiente.
- Conservar diseño aprobado: Archivo, naranja #F79817, carbón, marfil, logo original, fotos reales del catálogo, estética motorsport editorial. Taste Skill obligatoria para revisión visual, con excepciones de AGENTS.md. Anime.js local; no otra librería de animaciones, bucles decorativos ni efectos pesados.
- No reintroducir SCY-16303 ni NO.628E sin confirmación de stock y autorización. Catálogo estático base: 34 SKU activos, siete categorías, 160 imágenes asociadas; los datos vivos pueden evolucionar. Costos privados, stock desconocido no equivale a disponible. No inventar tarifas, reseñas, fotos, ventas ni condiciones.
- El owner mantiene control exclusivo de membresías, auditoría global y publicación SEO; administrador operativo importante, pero no owner, con MFA y permisos limitados. La activación real del segundo administrador es pendiente de comprobación; no incluir su identidad en Git.

## Arquitectura
- GitHub: https://github.com/pacemazza-spec/remotoys2, rama main.
- Dominio: https://remotoys.cl/index.html; admin: https://remotoys.cl/admin/; Vercel proyecto remotoys. Pages de GitHub es legado/staging, no fuente productiva canónica.
- HTML multipágina, CSS y JavaScript vanilla; no replatforming. css/site.css, js/site.js, js/live-catalog.js; fichas p-SKU.html y páginas de categorías estáticas; data/productos.json como base de publicación. Datos derivados JS/CSV, sitemap y SEO generados por scripts/sync-catalog.cjs. Datos históricos XLSX/fuentes no son stock vivo.
- Vercel build: scripts/build-vercel.cjs, vercel.json. Supabase: PostgreSQL, Auth/MFA, RLS, RPC transaccionales, Storage privado, lectura pública allowlist. El admin usa URL y publishable key públicas, nunca service-role. Sesión de admin en memoria según diseño previo; verificar contra código vigente antes de modificar Auth.
- admin/admin.js, admin/index.html, admin/admin.css, admin/catalog-review.js, admin/sku-import.js, admin/backup.js. SQL en supabase/migrations y supabase/pending; directorio pending histórico NO equivale a estado remoto.
- Pruebas en tests/ y .github/workflows; política de entrega en AGENTS.md y docs/AGENT-PLAYBOOK.md.

## Estado funcional por versión
V1–V4: catálogo inicial, navegación, búsqueda, carrito, comparador, checkout WhatsApp, SEO estático; retirada de dos SKU; Archivo; auditorías, dirección de arte, movimiento y performance.
V5.0–5.1: Supabase, MFA, RLS, auditoría, catálogo, inventario; hotfix de ruta admin y QR.
V5.2: borradores, categorías, galerías privadas, paquete de publicación SEO revisable.
V5.3: clientes/pedidos manuales, reserva/liberación/descuento de stock mediante estados transaccionales.
V5.4: snapshot público vivo, disponibilidad por estado sin cantidades privadas, bloqueo de checkout ante catálogo obsoleto.
V6–6.1: mejora retail, filtros acumulables, móvil, checkout y privacidad.
V7.0: roles owner/admin, MFA, autorización según membresía viva.
V7.1–7.2.1: CMS categorías y home con borrador/publicación, banners, directorio fotográfico, navegación móvil.
V7.3: descuentos fijo/% y reglas de despacho; no límites de uso hasta implementar ledger atómico.
V7.4: peso real/volumétrico, tarifas por comuna/tramo, carga masiva CSV de datos por SKU, preview y concurrencia.
V7.5: campañas, reporting sobre pedidos, privacidad, SEO groundwork.
V7.6: biblioteca de banners y recuperación de versión previa de home como borrador.
V7.7: fichas de producto, jerarquía de compra, galería móvil.
V7.8: solicitudes web opcionales con referencias, idempotencia, conversión manual a pedido; captura desactivada por defecto, abuso y retención pendientes.
V7.9: indexación condicionada a dominio, exclusión de dato histórico de precio BM del catálogo público actual, exportación operativa cifrada, limpieza de solicitudes.

## Evidencia y navegación
- [Baseline y verificaciones V7.9](docs/RELEASE-BASELINE-V79.md)
- [Índice de toda la documentación](docs/README.md)
- [Instrucciones de agentes](AGENTS.md) y [playbook](docs/AGENT-PLAYBOOK.md)
- [Aprendizajes y decisiones](docs/LESSONS-LEARNED.md)
- [Roadmap y bloqueos](docs/ROADMAP.md)

La V7.9 está registrada en GitHub, Vercel y el historial de migraciones de Supabase; no equivale a aceptación comercial, auditoría de seguridad integral ni prueba E2E en dispositivos físicos. Antes de cualquier cambio nuevo, volver a verificar HEAD, deployment y migraciones. No usar esta fecha de corte como estado vivo indefinidamente.

## Actualización 2026-12-07
PR #32 y #33 fusionados, Vercel producción confirmado en e70e8ffe. Portal mayorista privado, lista inicial completa de 34 SKU con IVA incluido y mínimo 10 unidades combinables; acceso por membresía aprobada. Rentabilidad: costo económico unitario, cuatro canales, reglas y gastos operativos, simulación servidor con precios web/B2B vinculados, auditoría privada. Ver [cierre y reconciliación](docs/2026-12-07-B2B-FINANCE-RELEASE.md). La numeración comercial y la del módulo financiero son líneas independientes. Ninguna cuenta B2B autorizada ni costos reales cargados al corte. No confundir simulación con utilidad histórica.
