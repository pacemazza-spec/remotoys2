# V8 — Rentabilidad comercial multicanal (diseño, no implementado)

Fecha de definición: 2026-12-03 Chile. Baseline funcional V7.9; handoff b2c09ec. Prioridad nueva solicitada: costos, comisiones, canales y márgenes antes de automatizar integraciones. Este documento no activa pagos, integra marketplaces ni altera datos reales. Nombres de clientes y condiciones negociadas permanecen privados en el backoffice, no en este repositorio público.

## Objetivo
Una sola operación de catálogo, stock y pedidos, con rentabilidad por SKU, canal, cliente y período; precio y costo históricos inmutables en cada operación. Interfaz compacta, editable en el admin existente, sin duplicar módulos ni introducir dependencias pagadas.

## Base comprobada y brechas
Consulta read-only al esquema public: rt_products ya tiene cost_clp y price_clp; rt_orders tiene customer_id, channel, shipping_clp, discount_clp y status; rt_order_items tiene unit_price_clp, quantity, sku y name_snapshot; rt_customers ya existe. SQL histórico v53_hosted_reconciliation restringe canal operativo a manual/whatsapp y toma precio catálogo; v73 añade descuentos y v74 logística y CSV. No se debe reinterpretar cost_clp como neto o bruto sin reconciliar los datos; shipping_clp es importe de despacho cobrado, no costo del transportista. Inspeccionar constraints y definiciones efectivas antes de migrar. En la consulta de columnas no aparecieron esquemas privados; no se afirma que falten allí. No se consultaron registros de clientes ni pedidos.

## Modelo lógico propuesto
- Canal comercial: marketplace (Mercado Libre), b2b directo, b2c directo, web. Separar del origen técnico manual/whatsapp/webhook y del segmento cliente mayorista/consumidor. Una orden tiene un canal comercial único; una cuenta B2B es una entidad cliente, no un canal nuevo.
- Costo SKU: adquisición, IVA soportado, crédito recuperable, flete de entrada prorrateado, importación/aranceles si aplica, otros costos directos unitarios. Base y vigencia; preservar cost_clp legado hasta clasificarlo. Null significa desconocido; cero solo si confirmado. No inventar datos.
- Lista de precios: base por canal y SKU; override por cuenta B2B y tramo de cantidad. Prioridad explícita: precio acordado cliente/SKU > regla lista/tramo > lista canal/SKU > precio base aprobado, si corresponde. B2B puede ingresar neto y ver bruto; B2C muestra final. Precio de venta real queda en item y descuentos se asignan sin duplicar.
- Reglas comisión por canal y cuando corresponda categoría/SKU/modalidad: porcentaje, base de cálculo (mercadería neta/bruta, con/sin despacho), cargo fijo por unidad/pedido, moneda, tratamiento IVA, vigencia, fuente y prioridad. No sembrar porcentajes Mercado Libre. Comisión y procesamiento separados solo cuando no sean el mismo cargo.
- Costos pedido: comisión, pago, transportista, embalaje, publicidad atribuible, costo variable adicional, reembolsos/ajustes; importe, moneda CLP, neto/IVA/bruto, fracción recuperable, fuente y estado estimado/real. Despacho cobrado, costo real y subsidio/descuento logístico separados. Gastos fijos generales en un período aparte; no repartirlos arbitrariamente por orden.
- Snapshot económico: por línea costo unitario reconocido, cantidad, precio bruto/neto, IVA, descuento asignado; por pedido envío cobrado, costos variables y reglas aplicadas con versión/fecha. Congelar valores conocidos al confirmar, permitir conciliación real posterior con cambios auditados, no recalcular históricos por modificación de precios o reglas. Pedidos previos sin datos son incompletos; no atribuir márgenes falsos. Devoluciones/NC y reembolso vinculados; conservar historial.
- Estados de rentabilidad: incompleta, estimada, conciliada. Mostrar margen nulo/incompleto si falta un costo obligatorio; permitir cálculo parcial claramente rotulado. Separar estado del pedido, estado financiero y efectivo liquidado. Ventas pendientes/canceladas no son ingreso realizado.

## Fórmula de contribución
Para ventas afectas generales, IVA 19% configurable (fuente SII: https://www.sii.cl/preguntas_frecuentes/impuestos_mensuales/001_130_0572.htm). IVA débito y crédito fiscal se muestran separados; el IVA de compras solo se excluye del costo económico en la proporción efectivamente recuperable conforme documentación y régimen, a validar con contador. No se pretende reemplazar contabilidad/DTE.
Ingreso neto = venta neta después de descuento + despacho neto facturado por vendedor.
Costo económico de un gasto = bruto menos IVA recuperable.
Contribución = ingreso neto - costo de mercadería - comisiones - procesamiento - costo de despacho - embalaje - otros costos variables atribuibles.
Margen contribución = contribución / ingreso neto cuando positivo. No confundir con markup sobre costo ni utilidad neta después de gastos fijos/impuesto renta. Calcular importes en CLP con aritmética decimal y regla de redondeo fiscal validada; reconciliar líneas/total de DTE. Incluir retenciones/liquidación marketplace por separado, no como gasto si son cobros/impuestos recuperables.
Ejemplo ilustrativo: venta bruta 59500, neta 50000, costo económico mercadería 25000, comisión económica 7000, despacho económico 4000, embalaje 500, despacho cobrado 0. Contribución 13500 (27%). No son precios ni tasas reales.

## UI propuesta
Un módulo Comercial con vistas Resumen, Productos y precios, Canales/reglas y Rentabilidad/pedidos. Tablas compactas, filtros por período/canal/cliente/SKU, búsqueda, edición inline y carga CSV validada, detalles en panel lateral; evitar tarjetas repetitivas. Reusar clientes, pedidos e inventario existentes. En ficha de producto, sección privada de costos y tabla de precios/márgenes por canal. Al crear pedido, elegir canal/cliente, lista de precios y preview de contribución, confirmar costos conocidos o marcar faltantes. Comparar estimado y real sin alterar cantidades ni stock. Mostrar ventas netas/brutas, IVA, costo mercadería, comisiones, logística, contribución, % margen ponderado y cobertura de datos. No sumar porcentajes ni promediar sin ponderar. Exportar CSV de finanzas solo con autorización; nunca incluir PII innecesaria.

## Fases y criterios
1. Reconciliar DB y migraciones efectivas, validar permisos owner/admin MFA y costo/IVA legado; plan SQL candidato aditivo, no reescribir datos. Crear reglas y listas privadas, pruebas de integridad y autorización.
2. Motor de contribución server-side, precios por canal, snapshot, imputación de descuentos, pruebas redondeo, faltantes, descuentos, multiunidad, envío y costos no recuperables. Mantener contrato tienda pública y órdenes existentes.
3. Admin: módulo, simulador, costos por SKU, importación/exportación y UX responsive; permisos financieros explícitos (por defecto owner y admin MFA según política aprobada; no viewers/anon). Verificar auditoría, concurrencia y pruebas browser.
4. Reportes: venta/contribución por canal, SKU, cliente, período, costo estimado vs real, conciliación, notas de crédito y gastos fijos separados.
5. Integración Mercado Libre futura: catálogo/listings, comisiones y cargos reales desde fuente autorizada, shipping/settlement, webhooks idempotentes, conciliación. No asumir acceso ni tarifas. Envíame y pagos solo según roadmap/autorización, cero costo incremental.

## Límites de esta intervención
Solo diseño y consulta read-only. No se desplegó SQL/UI nueva ni se calculó margen de pedidos reales. Próximo incremento: reconciliar schema/constraints y escribir candidato probado. Los valores de costos, tarifas, base IVA de proveedores y acuerdos comerciales los suministra/valida el negocio. Validar tratamiento fiscal, redondeos y documentos con contador antes de uso contable.

## Ayuda contextual

Requisito obligatorio: cada costo, precio, impuesto, comisión y margen debe tener un icono ? con instrucción breve contextual (hover, teclado, tap). Véase [diccionario V8](V8-FINANCIAL-FIELD-HELP.md) y candidato de componente en admin. No utilizar valores históricos como datos actuales.

## Decisión posterior: costeo simple únicamente

Usuario solicita solo costo unitario puesto en Chile, CLP, con tratamiento de IVA explícito y fuente/estado; no formularios de importación, EXW, FX, lote o prorrateo en esta versión. Diccionario avanzado conservado como referencia histórica, no funcionalidad activa. Los costos variables por canal se mantienen en el alcance. No reinterpretar automáticamente el cost_clp legado. Módulo financiero y persistencia nuevos siguen pendientes.
