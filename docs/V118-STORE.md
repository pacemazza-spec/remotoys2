# Remotoys 11.8 · Portada y catálogo

Base de producción 9dbbaf4. El historial de este archivo identifica el commit de entrega.

La portada gris, las miniaturas rectangulares y la última categoría aislada en móvil se reemplazaron por una portada carbón con corte naranja, categorías circulares y filas centradas. Se conserva la foto NO.16106 y el encuadre especial se aplica solo a esa escena. El catálogo comparte acciones y tarjetas. Se respetan las opciones de campaña del administrador. Sin cambios de datos, pagos, API ni dependencias.

## Verificación local

- Catálogo sincronizado, 34 productos. Smoke y motion-interaction en Chromium. WhatsApp interceptado.
- Navegación por categoría y filtro hasta $20.000 en 320, 390, 768, 1024 y 1440 px. Dos resultados en la muestra local. Revisión de foco y ancho.
- Prerender con API simulada y demorada, 132 cargas y 94 comprobaciones de estabilidad. El pie del checkout se desplazaba al resolver la carga (CLS 0,20). Se reserva la altura del viewport durante la espera. Máximo de la serie final 0,046.
- La prueba de contraste ahora calcula luminancia en lugar de exigir un color de texto sobre cualquier fondo. Para comparar versiones con estado de carga, ambas esperan el catálogo listo. El primer ensayo solo esperaba en la nueva y no era comparable.
- Dos muestras por variante en servidor local. LCP de portada móvil de 1036 a 1048 ms y escritorio de 72 a 80 ms. CLS de portada 0 en ambas. La portada transfirió 984 bytes adicionales. No son métricas de usuarios reales.

Pendiente verificar Safari físico y datos reales en producción. Reversión mediante revert del commit de entrega.
