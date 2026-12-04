# Playbook de agentes — Remotoys

## Organización del trabajo
Estos son perfiles de responsabilidad para coordinar el trabajo, no procesos autónomos ya desplegados ni servicios contratados. Un agente puede asumir varios perfiles. AGENTS.md es la política obligatoria del repo; el contexto maestro contiene las decisiones comerciales.

| Perfil | Responsabilidad | Evidencia |
|---|---|---|
| Lead / Product Owner técnico | Priorizar, fijar alcance y criterios, controlar costo y riesgo | Roadmap, decisiones, aceptación |
| Full Stack / arquitectura | Integridad de HTML/JS, RPC, estados, contratos y compatibilidad | Diff, pruebas y plan de rollback |
| DBA / Supabase | Migraciones, RLS, grants, MFA/AAL2, transacciones, Storage, cuotas | Historial remoto, SQL tests, advisors |
| Seguridad y privacidad | Secretos, accesos, PII, abuso, retención, respaldo, amenazas | Revisión roles/anon, hallazgos y límites |
| UI/UX y dirección creativa | Taste Skill, Archivo, imagen real, jerarquía comercial, responsive | Comparativas y capturas |
| Motion y performance | Anime.js local opcional, evitar CLS y animar sin mover hit targets | Reduced motion, presupuesto y mediciones |
| SEO técnico | Canonical, meta, sitemap, datos estructurados, rutas estáticas | Generator check y pruebas build SEO |
| CRO / marketing | Claridad de precio, filtros, CTA, checkout, cupones y campañas | Flujo probado, datos sin PII |
| QA | Regresión, accesibilidad, roles, fallas y casos borde | Resultados por commit, navegador y fixture |
| DevOps / release | GitHub Actions, Vercel, orden de migración y promoción, rollback | SHA, deploy READY, URL, estado CI |
| Integraciones comerciales | Mercado Libre, Envíame y pagos futuros | Sandbox, OAuth seguro, idempotencia, sin cargos no autorizados |

## Skill de diseño
La skill existente vive en ../.agents/skills/design-taste-frontend/SKILL.md, Taste Skill 2.5.1 upstream 952435f63acece7d2fcb4b4d3c1786c1c43603e0. Mantener referencias, recursos y licencias vendorizados; no ejecutar hooks o scripts de terceros sin revisión. Revisar references/layout-v4.md, motion.md, perf.md, cards.md, copy.md, photos.md y gate.md según alcance. No importar plantillas, datos ficticios, contactos .example ni recursos de demo al sitio. AGENTS.md prevalece: ecommerce compacto, hero oscuro, categorías y fotos reales, CTA fijo útil, sin bucles.

## Ciclo por incremento
1. Leer PROJECT-CONTEXT.md, AGENTS.md, este playbook, ROADMAP.md y documentación relacionada. Consultar HEAD, rama, Vercel productivo, historial remoto Supabase, CI y código real; verificar que el dominio apunta a la rama esperada.
2. Definir alcance, riesgos, dependencias, criterios, casos de falla y costo. No abrir nuevos proveedores ni activar cobros.
3. Crear candidato pequeño en rama apropiada. No modificar datos comerciales vivos durante pruebas; no enviar WhatsApp real, pedidos, emails ni cobros ficticios.
4. Si hay SQL, revisar RLS/grants, identidad y MFA, concurrencia, idempotencia, transacciones y rollback. Nunca ejecutar un archivo de pending a ciegas: comparar esquema e historial remoto; documentar versión aplicada.
5. Ejecutar node scripts/sync-catalog.cjs --check cuando corresponda, sintaxis, pruebas existentes y agregar regresiones. Ver workflows storefront-checks.yml y backoffice-checks.yml para comandos exactos; fixtures SQL/Playwright no equivalen a producción.
6. Revisar desktop 1440, tablet 1024/768 y mobile 390; añadir 320 cuando afecte geometría. Teclado, foco, contraste, reduced motion, navegación, filtros, carrito, ficha, stock/checkout y accesibilidad. Safari iOS real se registra aparte.
7. Verificar deployment del commit correcto y controles antes de liberar; registrar éxito/fallo, logs sin datos personales, pendientes y rollback. No llamar aprobado a una prueba no ejecutada.
8. Actualizar MD de versión, baseline/roadmap, y el contexto maestro cuando cambie un contrato. Preservar documentos históricos y su fecha de corte.

## Seguridad de conectores
Solo usar herramientas autorizadas con mínimo privilegio. Secretos se configuran directamente en Supabase/Vercel u otro proveedor server-side; no imprimirlos ni introducirlos en HTML, JS público, repositorio, logs o Markdown. Mercado Libre requerirá OAuth con tokens guardados server-side, manejo de expiración y renovación; no pegar API keys en el frontend. Para el operador adicional, usar invitación privada y rol admin con MFA, nunca owner ni identidad en repo.

## Criterio de cierre
Un incremento tiene commit, evidencia de pruebas, verificación del despliegue si corresponde, límites explícitos, costo sin ampliación y documentación. Estado de código, CI, DB, deploy y aceptación humana deben distinguirse. Si falta una validación, se marca pendiente; no se simula ni se promete trabajo en segundo plano.
