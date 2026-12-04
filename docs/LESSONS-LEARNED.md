# Aprendizajes, decisiones y regresiones — hasta V7.9

## Diseño y producto
- La apariencia genérica tipo plantilla IA provocó rechazo; se eligió dirección motorsport/editorial, Archivo, naranja/carbón/marfil, fotografías reales y jerarquía limpia. Categorías compactas y navegación clara, no tarjetas decorativas repetitivas. No rediseñar lo ya aprobado sin evidencia.
- Un vehículo generado se veía artificial: reemplazar con fotografía real NO.16106; segunda sección usa producto Premium RC 9502E. No confundir una foto ilustrativa con SKU real ni inventar stock.
- Hero fijo y max-height heredado cortaban texto e imagen. V4.4.3: flujo natural, imagen completa, pruebas de geometría y breakpoints 320–1440.
- El logo rectangular como favicon resultaba extraño; usar recorte cuadrado de marca original sin cambiar el logo. Icono WhatsApp SVG correcto, no emojis en controles comerciales.
- Priorizar precio, disponibilidad, galería y CTA en ficha; texto largo más abajo, mantener funciones de comparación y compra.
- Taste Skill es guía, no sustituto de requisitos retail: no imponer una pantalla por sección, contactos ficticios o animación permanente.

## Rendimiento y QA
- Animación de drawer desplazaba el objetivo y alteraba cantidad de carrito; V4.4.1 fijó hit targets y fortaleció tests de cantidad, subtotal y persistencia. Evitar animar posiciones en controles interactivos.
- No cargar Anime.js al iniciar todas las rutas; módulo local diferido, sin hero duplicado, movimiento reducido y fallback. No inferir métricas Lighthouse/Core Web Vitals sin medir.
- Escape del input search interceptaba cierre del diálogo; gestionar explícitamente foco y cierre. Probar interacciones reales y estados, no solo existencia de nodos.
- /admin sin slash rompía rutas relativas: anclar recursos al build Vercel, mantener portabilidad Pages. QR MFA con declaración XML no renderizaba: parsear SVG y ofrecer opción manual sin servicio externo.
- El usuario reportó lentitud; conservar prioridad de imagen real, carga diferida y evitar dependencias gratuitas que introduzcan peso o cuotas ocultas.
- Un test exitoso de PostgreSQL desechable/Storage simulado no demuestra Auth/MFA real, upload, Safari físico ni operación comercial. No eliminar pruebas que fallen para simular éxito.

## Datos y operación
- Fuente histórica no debe sobrescribir catálogo activo. SCY-16303 y NO.628E retirados; preservar tombstones y excluir sitemap. Cualquier modificación de catálogo requiere sincronizar derivados y verificar paridad SEO.
- Stock desconocido no es stock disponible; reserva solo al confirmar pedido manual, cancelación libera, fulfillment decrementa. Pedido pendiente no es pago ni ingreso reconocido.
- Lectura pública es allowlist; costos, cantidades privadas, PII y fuente histórica fuera. Catálogo viejo se marca obsoleto y checkout bloquea; no fallback silencioso a precio/stock no confirmados.
- Tarifas no inventadas: kg real y volumen H×W×L/4000 en cm, cobrar el mayor por unidad. En la primera versión se suman pesos cobrables de paquetes individuales, no se optimiza embalaje consolidado. Comuna exacta y tramo configurado; si falta dato, sin cotización, no envío gratis. CSV únicamente por SKU, campos vacíos no modifican, validar los cuatro atributos físicos juntos y concurrencia.
- Descuentos de servidor, no confiar en total del navegador. Límites y códigos de uso único requieren ledger atómico; no activar antes.
- CMS estructurado, no HTML/JS arbitrario; borrador y publicación explícitos, recuperación como borrador, validar referencias activas. Desvincular imagen no elimina archivo; limpieza requiere política.
- Solicitud web no es orden, no cobra ni reserva stock. Captura opt-in, idempotencia, cuota y retención; sin protección antiabuso fuerte, dejar apagada para tráfico real.
- Backup AES-256-GCM verificado localmente es exportación lógica parcial, no recuperación total. Nunca guardar respaldos en GitHub. Requiere dump administrativo, binarios Storage y restauración aislada.
- SEO dinámico no reemplaza HTML estático; regeneración necesaria para nuevas categorías/SKU. Indexación depende de canonical, build y Search Console.
- Los planes de infraestructura deben mantenerse sin costo adicional para desarrollo. Antes de venta real, revisar términos/planes y comisiones; no asumir gratis ni disponibilidad comercial.
- Mercado Libre/Envíame/pagos no implementados: preparar credenciales seguras, sandbox, OAuth/webhooks, idempotencia, reconciliación y pruebas antes de conectar.

## Trazabilidad
Detalle técnico y regresiones originales: [índice](README.md). Las lecciones consolidan documentos y conversaciones; no sustituyen el historial Git ni certifican que toda limitación esté resuelta.
