# Roadmap — después de V7.9

Orden propuesto para continuar; no implica que los hitos estén implementados ni autoriza cargos. Antes de desarrollar nuevas integraciones, cerrar P0.

| Prioridad | Pendiente | Criterio verificable |
|---|---|---|
| P0 | Reconciliar migraciones remotas vs archivos pending/local | Inventario exacto por versión, script reproducible, no duplicar ni resetear datos |
| P0 | Aceptación Auth/MFA y roles; segundo operador | Owner único; admin AAL2 opera; AAL1/anon/viewer no acceden; revocación efectiva; invitación privada |
| P0 | Stock, costos, precios y logística | Completar datos reales SKU activos, pesos/dimensiones, origen y tarifas por comuna/tramo; CSV preview/validación; no inventar |
| P0 | Solicitudes web y antiabuso | Verificar estado real de toggle; no activar para tráfico hasta validar cuota, idempotencia, abuso y limpieza |
| P0 | Seguridad, backup y privacidad | Advisors, signup/leaked-password protection, restauración aislada con Storage, RPO/RTO y retención; responsable legal y proceso derechos |
| P1 | QA de producción | Desktop, Android, Safari iOS; roles, banners/galerías reales, checkout, pedidos manuales, SEO; sin pedidos reales |
| P1 | SEO / publicación | Reconciliar snapshot vivo con HTML estático; canonical Pages duplicado; Search Console, indexación real y nuevas fichas |
| P1 | Gestión multimedia | Política de objetos huérfanos, cuotas, historia de categorías/productos, crop móvil y preview |
| P1 | Operación y reporting | Métricas pedido/estado vs recaudación, campañas; códigos con uso limitado solo con ledger atómico |
| P2 | Mercado Libre V8.x | OAuth server-side, sandbox, mapeo SKU/variantes, webhook inbox, idempotencia, reconciliación inventario/precios, alertas, rollback |
| P2 | Envíame V8.x | Validar credenciales/contrato/costos, cobertura por comuna, peso volumétrico divisor acordado y tarifas reales; cotización/guía/tracking solo con pruebas |
| P2 | Mercado Pago futuro | No activar ahora. Evaluar sandbox, firma/webhooks, idempotencia, conciliación, reembolsos y comisión antes de operación real |
| P2 | Marketing externo | GA4/Meta u otros solo con autorización, consentimiento y análisis costo/privacidad; no PII en eventos |

## Siguiente incremento sugerido
V7.9.1: documentación y reconciliación de release, auditoría read-only del esquema y autorizaciones, verificación de producción. V7.9.2: hardening según hallazgos y QA. Numeración posterior propuesta, no release creado aún. No asumir que todas las tareas se pueden cerrar sin datos del negocio o aceptación real del owner.
