# Baseline verificable V7.9 — 2026-12-03 Chile

## Git / CI / Vercel
- Baseline funcional: [87856a1ab2cd92f82ceec4e0e7ed202c54e48e38](https://github.com/pacemazza-spec/remotoys2/commit/87856a1ab2cd92f82ceec4e0e7ed202c54e48e38), main, Release V7.9.
- GitHub Actions del mismo commit, completed/success: [Pages](https://github.com/pacemazza-spec/remotoys2/actions/runs/47249720734), [Backoffice](https://github.com/pacemazza-spec/remotoys2/actions/runs/47249721694), [Storefront](https://github.com/pacemazza-spec/remotoys2/actions/runs/47249721653).
- Vercel: consulta autenticada por remotoys.cl reportó proyecto remotoys, deployment dpl_ANpVdnmhe3UNifjKC3zYafbhtpwb, target production, READY, alias remotoys.cl, mismo SHA. [Deployment](https://remotoys-a3a1rkwwb-proyectarteproducciones.vercel.app). No se promovió otro deploy durante la inspección.
- No se reejecutaron las pruebas ni se verificó visualmente el dominio en navegador físico durante este corte; las ejecuciones anteriores son evidencia histórica vinculada al SHA.

## Supabase remoto
Consulta de historial de migraciones: proyecto activo y saludable reportado por proveedor. Registros observados (timestamps UTC, algunos 4 de diciembre UTC corresponden al 3 en Chile):
| Versión | Nombre |
|---|---|
| 20261203201141 | remotoys_backoffice_foundation |
| 20261203202555 | remotoys_owner_mfa_catalog_inventory |
| 20261203213140 | remotoys_catalog_drafts_images_releases |
| 20261203213216 | remotoys_catalog_snapshot_mvcc |
| 20261203213246 | remotoys_catalog_quota_policy_fix |
| 20261203233157 | remotoys_v53_hosted_reconciliation |
| 20261203233932 | remotoys_v54_live_storefront |
| 20261204004520 | remotoys_v70_team |
| 20261204010238 | remotoys_v71_category_content |
| 20261204010704 | remotoys_v72_home_content |
| 20261204012222 | remotoys_v73_commercial_rules |
| 20261204013043 | remotoys_v74_logistics |
| 20261204013315 | remotoys_v75_marketing_reporting |
| 20261204021127 | remotoys_v76_media_history |
| 20261204021130 | remotoys_v78_web_requests |
| 20261204021132 | remotoys_v79_operational_backup |

Algunos MD históricos dicen candidate/not applied; son correctos para su fecha de escritura, pero no representan el estado remoto actual. Existen archivos SQL en supabase/pending cuyas migraciones relacionadas ya aparecen en el historial remoto. No volver a aplicarlos sin comparar el SQL exacto y esquema. Historial no prueba equivalencia byte a byte ni todos los permisos y datos. Reconciliación reproducible del historial local/remoto pendiente.

## Lo que no se certifica
No se hizo lectura de clientes ni credenciales, no se exportó respaldo real, no se probó compra real, no se cambió la base ni se verificó la cuenta del segundo administrador, configuración de captura o tarifas. Tampoco se hizo auditoría de advisors nueva. Estado de stock, costos y contenido activo se consultará solo cuando sea necesario y con mínimo acceso. La evidencia anterior confirma release y migraciones registradas, no readiness comercial.
