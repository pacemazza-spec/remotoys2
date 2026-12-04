# V8 — Ayuda contextual y diccionario económico

Estado: candidato de interfaz; los campos nuevos de V8 todavía no están operativos. Fuentes históricas consultadas: pricing_marketplaces_importacion_juguetes_2026.xlsx (Pricing, Summary, Inputs, Logistics) y 13_MASTER_CONTEXT_REMOTOYS.md, más la lógica de margen mayorista de las conversaciones previas. No se copian precios por SKU, condiciones negociadas ni documentos privados al repositorio público. Los supuestos antiguos EXW × FX × 1,7, FX 900 CLP/USD y comisión 20% eran escenarios editables; no se precargan como costos/tasas reales. La planilla anterior no incluía todos los costos de despacho final, marketing, devoluciones, pasarela ni garantía, ni separaba sistemáticamente IVA recuperable.

## UX obligatoria

Cada campo económico editable y KPI calculado debe tener un signo ? discreto con descripción, unidad/base, fuente y regla de cero/vacío cuando corresponda. Hover en escritorio, foco teclado, clic/tap en móvil, Escape cierra sin cerrar el diálogo. Mantener etiqueta e input legibles; no ocupar una columna adicional de la tabla ni mostrar párrafos permanentes. Usar un componente central, texto seguro y sin librerías. Campos calculados no editables. Costos y ayudas privadas del admin, sin PII ni secretos. Modo simple: costo documentado puesto Chile o compra local; modo detallado: lote importación y prorrateo. No sumar el costo total y sus componentes a la vez. La distinción IVA/tributos se valida con contador; no asumir tasas aduaneras.

## Diccionario (texto de ayuda)

| Campo | Instrucción |
|---|---|
| Costo adquisición actual | Campo histórico en CLP por unidad. Ingresa solo el costo respaldado; confirma si incluye flete, arancel e IVA antes de migrarlo a V8. No uses precio de catálogo ni el factor histórico como costo real. Vacío = sin informar; cero = confirmado. |
| Precio venta CLP | Precio final de venta al cliente, en pesos chilenos. No es el costo de adquisición. En V8 se distinguirán neto, IVA y precio por canal. |
| Despacho cobrado al cliente | Monto CLP que paga el cliente por despacho. No es lo que cobra el transportista a Remotoys. Ingresa 0 solo cuando sea gratuito o retiro; vacío si aún está por coordinar. |
| Tarifa de despacho | Monto CLP que se cobrará al cliente para esta comuna y tramo de peso. Usa una tarifa aprobada; no confundir con el costo real del courier. |
| Envío gratis desde | Subtotal de productos después de descuento desde el cual el cliente no paga despacho. El costo del courier sigue existiendo. Vacío si no hay umbral. |
| Valor descuento | Si el tipo es porcentaje, ingresa puntos porcentuales: 10 = 10%. Si es monto fijo, ingresa CLP. Se descuenta de la venta, no del costo de adquisición. |
| Compra mínima | Subtotal mínimo de productos requerido para aplicar el código. Ingresa CLP; cero si no existe mínimo. |
| Peso máximo del tramo | Límite superior en kg facturables del tramo. Se usa el mayor entre peso real y volumétrico según regla vigente; no inventes cobertura. |
| Mercadería EXW USD | Precio unitario en dólares en fábrica, según Commercial Invoice/cotización. No incluye traslado de origen ni flete internacional; evita volver a sumarlos si ya están incluidos en FOB. |
| Mercadería FOB USD | Precio unitario hasta el punto FOB pactado. Consulta factura e Incoterm; no dupliques gastos de origen ya incluidos. |
| Tipo de cambio CLP/USD | Pesos por dólar aplicados a esta compra o cálculo. Usa tipo efectivo documentado para costo real; en simulación, indica fecha y supuesto. |
| Factor puesto Chile (estimado) | Multiplicador de simulación sobre EXW × tipo de cambio. La plantilla anterior usaba 1,7 como supuesto editable, no como dato real. No sumes nuevamente los gastos incluidos en el factor. |
| Gastos de origen | Retiro, transporte y manejo en origen no incluidos en Incoterm. Registra importe documentado y prorratea entre SKU según criterio elegido. |
| Flete internacional | Costo de transporte internacional del lote. Distribuye por peso, volumen, valor u otro criterio documentado; no confundas con entrega al cliente. |
| Seguro internacional | Prima de seguro de la carga según póliza/factura. No ingreses el valor asegurado de la mercadería. |
| Valor CIF | Base de mercadería, flete y seguro para el cálculo aduanero según documentación. Es una base calculada; no se suma como un costo adicional. |
| Arancel / Ad Valorem | Derecho aduanero efectivamente pagado según DIN, clasificación y origen. Usa el monto documentado; no asumas una tasa fija ni preferencia. |
| IVA de importación | IVA pagado en la importación según DIN. Regístralo separado; solo la parte no recuperable integra el costo económico. |
| Agente de aduana | Honorarios y servicios del agente según factura. Separa neto e IVA y evita duplicar gastos de terceros incluidos. |
| Manipuleo | Cargos por manejo de carga según liquidación. Ingresa solo lo no incluido en otros servicios. |
| Gastos portuarios | Servicios y cargos de puerto o terminal documentados, separados de flete y manipuleo si corresponden. |
| Desconsolidación | Costo de separar la carga de un contenedor consolidado. Registra el cargo real si aplica. |
| BL fee | Cargo documental del Bill of Lading o conocimiento de embarque. No es el valor del flete. |
| Apertura | Cargo específico por apertura de carga o contenedor, si fue facturado. |
| Transporte local de ingreso | Transporte desde puerto/bodega a recepción Remotoys. No es el despacho de venta al cliente. |
| Aforo, bodegaje y sobreestadía | Gastos excepcionales de importación, cuando estén documentados. No duplicar bodegaje ni registrar un gasto inexistente. |
| Prorrateo del lote | Distribuye gastos compartidos por unidades, valor, peso o volumen según naturaleza. La suma asignada debe coincidir con el gasto del lote. |
| Costo unitario puesto Chile | Costo de adquisición más gastos de importación y transporte asignados, incluyendo impuestos no recuperables. Calculado por SKU; no volver a sumar los componentes en rentabilidad. |
| IVA recuperable | Parte del IVA soportado que corresponde a crédito fiscal según documentación y régimen. Valida con contador; no asumas automáticamente que todo IVA se recupera. |
| Venta neta | Precio de venta sin IVA, después de descuentos. No es efectivo recibido ni utilidad. |
| Venta bruta | Precio final con impuestos aplicables. Si ingresas precio neto B2B, el sistema calcula el bruto con la tasa configurada. |
| Precio por canal | Precio de venta para Mercado Libre, B2B, B2C directo o web. Usa lista específica; no confundas con costo ni supongas igualdad de canales. |
| Precio negociado B2B | Precio pactado con ese cliente/SKU y tramo de cantidad. Indica si es neto o bruto, vigencia y condiciones. No afecta otras cuentas. |
| Comisión variable | Porcentaje vigente según contrato, categoría y modalidad de venta. Define base neta/bruta, con/sin envío e IVA del cargo. El 20% de la plantilla antigua era simulación. |
| Cargo fijo | Cargo de plataforma por unidad u orden, según liquidación o regla vigente. Indica base y evita duplicar cargos incluidos en comisión. |
| Comisión de pago | Cargo por procesar el pago. Solo registra el cargo adicional real o estimado; si ya está incluido en comisión marketplace, no lo sumes dos veces. |
| Costo real de despacho | Monto que cobra el courier o marketplace por entregar el pedido, separado de lo cobrado al comprador. Usa factura/liquidación; distingue IVA recuperable. |
| Embalaje de venta | Caja, bolsa, protección y etiqueta utilizadas para preparar la venta. Registra costo por unidad u orden; no dupliques empaque original incluido en adquisición. |
| Publicidad atribuible | Gasto publicitario asignado a una venta o campaña con criterio documentado. Publicidad general sin atribución va a gastos del período. |
| Devoluciones y ajustes | Reembolso, costo de devolución, comisión no recuperada u otro ajuste documentado. Vincula al pedido y evita descontar dos veces la nota de crédito. |
| Garantía / postventa | Costo real de garantía o provisión estimada identificada como tal. No convertir una estimación en gasto conciliado. |
| Otros costos variables | Gasto directamente asociado a la operación, respaldado y no incluido en otra categoría. Detalla concepto y si es por unidad o pedido. |
| Liquidación recibida | Monto efectivamente abonado por el canal según liquidación. Puede diferir de venta y margen por retenciones, plazos o ajustes. |
| Margen bruto | (Venta neta − costo de mercadería) / venta neta. No descuenta comisiones, embalaje ni despacho. |
| Margen de contribución | (Ingreso neto − costos variables económicos) / ingreso neto. No equivale a utilidad neta ni al dinero liquidado. |
| Markup sobre costo | (Venta neta − costo) / costo. No es margen sobre venta. La fórmula de la antigua planilla mayorista usaba este denominador. |
| Margen objetivo | Porcentaje deseado sobre ingreso neto para este canal. No es una tasa garantizada. Usa para simular precio mínimo. |
| Precio mínimo rentable | Precio calculado para alcanzar el margen objetivo con los costos y reglas confirmados. Si faltan datos o no existe solución, mostrar pendiente. |
| Gastos fijos del período | Bodega, software, contabilidad y otros gastos generales. Registra por período; no descontar arbitrariamente de cada SKU. |
| Fuente y estado | Indica factura, DIN, contrato, liquidación o supuesto. Distingue pendiente, estimado y real; no reemplaces datos desconocidos por cero. |

## QA

El candidato incorpora ayuda a costo de adquisición, precio, despacho cobrado, tarifa, umbral envío gratis, tramo de peso y descuento en formularios existentes; catálogo de ayudas para los futuros campos V8, sin alterar cálculo, schema ni datos. Validar hover/focus/tap/Escape, inputs y submit, scroll del diálogo, 390/320, y regresión de pedidos/productos. El cambio no implica que V8 financiero ya esté implementado.

## Decisión de alcance

Costeo simple únicamente para V8 inicial: costo unitario puesto Chile, tratamiento de IVA, fuente/estado. Las definiciones de importación detallada quedan como referencia para una fase posterior; no mostrar estos campos ni modo avanzado ahora. No introducir supuestos históricos como valores reales.
