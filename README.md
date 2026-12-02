# Remotoys — V4 editorial storefront

Tienda estática multipágina, JavaScript nativo, CSS, GitHub Pages. 34 SKU activos, 160 imágenes WebP asociadas; dos SKU retirados permanecen archivados y no se venden. No se afirma disponibilidad en tiempo real.

## Uso y mantenimiento
- Entrada: `index.html`. Para pruebas locales: `python3 -m http.server 8000`, abrir http://localhost:8000.
- Fuente editable: `data/productos.json`. Los retirados se registran en `data/productos-retirados.json`. SCY-16303 y NO.628E están bloqueados también en la aplicación y el compilador.
- Ejecutar `node scripts/build.cjs` (Node.js 20+) después de cambios en catálogo, JS o CSS. Regenera HTML, sitemap, JS de datos y CSV. `python3 sincronizar.py` es un alias. `node scripts/build.cjs --check` verifica archivos generados. No editar HTML generado a mano.
- `data/productos.xlsx` y `data/fuentes.json` son registros históricos, no inventario actualizado. Los precios se conservan tal como estaban en la versión V3.4. Confirmar vigencia de precios BM 2025.
- Publicación: main / GitHub Pages. El workflow de restauración V1 quedó inhabilitado para no reponer productos sin stock. Historial disponible en Git.
- Checkout: prepara el mensaje completo para +56 9 6657 3795. El cliente debe confirmar el envío. No hay cobro, registro de pedidos ni confirmación de stock en servidor.

## Control de calidad
`npm install --no-save --no-package-lock playwright`, `npx playwright install chromium`, `node tests/smoke.cjs`. CI verifica sincronización, sintaxis y flujos en Chromium desktop y emulación móvil. Capturas de prueba en artefacto del workflow. Los mensajes WhatsApp de prueba se interceptan, no se envían.

## Auditoría y decisiones
Ver [docs/AUDITORIA-V4.md](docs/AUDITORIA-V4.md). La familia Archivo se sirve desde Google Fonts con fallback Arial. No se instala SDK de tracking. Los eventos preparados no envían datos personales. GitHub Pages se conserva para demostración; validar condiciones del hosting y migrar a hosting comercial antes de usarlo como tienda comercial definitiva.
