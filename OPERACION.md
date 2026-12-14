# Operación del catálogo — Los Buñuelos Los Originales

Guía para el día a día. Casi todo se cambia desde la web, sin tocar código ni publicar.

## Quién usa qué

| Página | Quién | Para qué |
|---|---|---|
| `/` | Clientes | Ver el menú y pedir por WhatsApp |
| `/links` | Clientes (bio de Instagram, QR) | Botones de WhatsApp y acceso al menú |
| `/sede` | Encargado de cada ciudad | Interruptor **Hay / No hay** y **confirmar pedidos** de su ciudad |
| `/admin` | Dueño | Productos, precios, categorías, WhatsApp, horarios, claves |

## Qué se cambia desde `/admin` (sin pedir cambios de código)

- **Resumen:** ventas confirmadas, pedidos, ticket promedio, tasa de confirmación, clientes que vuelven y ventas de la IA, siempre comparados con el periodo anterior. Gráficas de ventas (por día, semana o mes según el periodo), días y horas con más pedidos, más y menos vendidos, barrios y ventas por sede. Periodos: hoy, 7 y 30 días, este mes, mes pasado, años y fechas propias; por sede.
- **Clientes:** un cliente = un teléfono. Buscador y fichas (Dormidos, Frecuentes, Nuevos, Top, solo los que aceptaron promociones). Ficha con historial, favorito, cada cuánto pide y botón de WhatsApp con mensaje listo (gratis, sin APIs). **Borrar datos del cliente** cuando lo pida (Ley 1581): se borran sus datos y las ventas quedan sin ellos.
- **Autorización de promociones:** casilla opcional en el formulario del pedido (sin marcar por defecto). Solo a quienes la marcan se les debe escribir con promociones.
- **Ventas de la IA:** en Pedidos (admin y sedes) llevan el distintivo azul **🤖 IA**; las pendientes piden revisar que llegó el pago.

- **Pedidos:** cada pedido enviado desde el catálogo queda registrado con su código (ej. `CAR-04821`, también va en el mensaje de WhatsApp), todos los datos del formulario, barrio y domicilio. Se confirman o cancelan a mano aquí o en `/sede`. Resumen de ventas confirmadas de hoy, 7 y 30 días, o **Fechas** (este mes, mes pasado, este año, año pasado o un rango propio). El dueño puede **borrar** un pedido para siempre (pide confirmación). Los pedidos que siguen **pendientes después de 30 días se borran solos**.
- **Promos:** ventanas emergentes verticales 3:4 (ideal 1080 × 1440) al abrir el menú. Imagen, producto que lleva (el botón lo agrega al pedido), días de la semana y fechas desde/hasta. Se elige **con qué frecuencia** sale (cada vez que entran, una vez al día o una sola vez por cliente) y **en qué momento** (todo el día, mañana, tarde, noche o un horario propio). Desde la lista se **pausa/activa** o se **borra** sin abrirla.
- **Domicilios:** precio del domicilio por barrio en Cartagena y Barranquilla. Lista inicial de barrios cargada; "Precio rápido" llena todos los que no tienen precio y luego se ajustan los distintos. También se puede pegar una lista ("Manga, 5000"). Barrio sin precio = "por confirmar". **El cliente nunca ve el precio del domicilio** (para que no elija el barrio más barato): elige su barrio, el mensaje dice "Domicilio: por confirmar" y la sede ve el valor real y el total en Pedidos para responderle.

- **Productos:** crear, editar precio, nombre y descripción, ocultar o borrar.
- **Fotos:** en cada producto, "Subir foto" desde el celular (cámara o galería) o el computador. Se comprime sola (~100-200 KB).
- **Promos por día:** en un producto, activa "Solo ciertos días" (por ejemplo, el Martes 2x1). Aparece solo esos días.
- **Categorías:** nombre, orden (arrastrando desde los 6 puntos o con las flechas) y color. Botón **Productos** para pasar varios productos a la categoría de una vez (buscador y filtro). El texto encima del color se ajusta solo para que se lea.
- **Links:** editor con **vista previa en vivo** (al lado en PC; pestaña "Vista previa" en el celular; tocar un botón de la vista previa abre su editor). La página `/links` completa: texto bajo el logo, botón dorado del menú (texto y mostrar/ocultar), botones extra (Maps, TikTok, apps de domicilio…) y los puntos de WhatsApp (número, mensaje inicial, texto del botón).
- **Ajustes:** título y subtítulo de la portada e Instagram.
- **Ajustes** (con vista previa en vivo de la portada, el formulario y el mensaje que llega por WhatsApp): portada, **formulario del pedido** (qué datos llena el cliente, en qué orden, obligatorios, tipo de respuesta y opciones como fichas: tocar una la deja marcada por defecto, con sugerencias de medios de pago), saludo del mensaje, horario y hora de reinicio.
- **Horario de domicilios:** días y franjas. Fuera de horario, el catálogo avisa solo cuándo abren. Los **festivos de Colombia se calculan automáticamente** (usan el horario del domingo).
- **Reinicio diario:** por defecto **automático, 1 hora antes de la primera apertura del horario** (si cambias el horario, se ajusta solo); o una hora fija. Se ve cuántos productos están agotados en cada sede y cada una tiene su botón **Reiniciar** (solo esa sede).
- **Mensaje de WhatsApp:** saludo, línea de cierre, etiquetas en negrita y formato compacto (con vista previa del chat).
- **Clave de la IA** (en Claves): se genera una vez y se pega en APEX. Ver `APEX.md`.
- **Claves:** restablecer la clave de una ciudad (cuando cambia el personal) y cambiar la tuya.

## Automatizaciones que ya funcionan solas

- Los agotados vuelven a disponibles cada día a la hora de reinicio.
- Los productos con días asignados aparecen y desaparecen solos.
- El aviso de "domicilios cerrados" se muestra según el horario y los festivos.
- Si Supabase falla, el catálogo muestra el último menú que cargó bien (con aviso) en vez de quedarse en blanco.

## Qué sí requiere un cambio de código

- Diseño, colores de marca, logo.
- Campos nuevos (por ejemplo, tamaños o adiciones por producto).
- Imagen de vista previa al compartir el enlace, favicon e íconos de la app (archivos en `public/`: `og-image.png`, `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`). WhatsApp e Instagram leen solo el `index.html`, por eso no salen de la base de datos.
- Los logos (`public/logo-claro.png`, `public/logo-oscuro.png`).

## Base de datos (Supabase): orden de los scripts

Ejecutar en **SQL Editor → Run**, en este orden, una sola vez cada uno:

1. Tablas base (`config`, `categorias`, `productos`) — ver historial del proyecto
2. `sql/001_sedes.sql` — sedes, contraseñas por sede, funciones de disponibilidad
3. Carga inicial de sedes (no versionada: contiene contraseñas)
4. `sql/003_menu.sql` — menú real
5. `sql/004_reinicio_diario.sql` — "Se acabó por hoy"
6. `sql/005_por_ciudad.sql` — operación por ciudad
7. `sql/006_puntos_pedido.sql` — puntos de pedido con su WhatsApp
8. `sql/007_panel_negocio.sql` — panel del dueño y ajustes editables
9. `sql/008_fotos.sql` — subir fotos de productos desde el panel
10. `sql/009_pedidos_promos_domicilios.sql` — pedidos, promos y domicilio por barrio
11. `sql/010_ocultar_precio_domicilio.sql` — el público ya no puede leer el precio del domicilio
12. `sql/011_pedidos_borrar_y_fechas.sql` — borrar pedidos, limpieza de pendientes de más de 30 días y filtro por fechas
13. `sql/012_promos_frecuencia.sql` — promos: frecuencia (cada visita / una vez al día / una sola vez) y franja de horas
14. `sql/013_reiniciar_agotados.sql` — botón "Reiniciar" de agotados por sede en Ajustes
15. `sql/014_pedidos_fechas_sede.sql` — los encargados ven sus pedidos por fechas en `/sede` (solo lectura)
16. `sql/015_clientes_metricas.sql` — Clientes, Resumen (métricas), autorización de promociones y base para ventas de la IA
17. `sql/016_api_ia.sql` — API para la IA de WhatsApp (menú por punto, domicilio, registrar pedidos) y su clave en /admin → Claves
18. `sql/017_cartagena_dos_sedes.sql` — Cartagena en dos sedes (Terminal y Castellana · Bocagrande), cada una con su contraseña, agotados, pedidos y barrios; las sedes cambian el precio del domicilio en /sede → Domicilios. Después: poner la contraseña de Bocagrande en /admin → Claves → Restablecer la clave de una sede
19. `sql/018_aviso_apex.sql` — cuando la sede confirma o cancela un pedido en la web, APEX mueve el chat (🛵 o 🙋) y al confirmar le escribe al cliente. Después: pegar el fragmento con las URLs de webhook de APEX (son secretas, no van en el repositorio) que pone `sedes.apex_webhook`

Después del paso 8, define la contraseña del dueño (una sola vez; luego se cambia desde `/admin`):

```sql
update config set clave_admin_hash = crypt('TU_CLAVE_AQUI', gen_salt('bf')) where id = 1;
```

Reglas de contraseñas: mínimo 8 caracteres, solo letras y números, al menos una mayúscula y un número.

## Pagos en línea (Bold u otro) — preparado, pendiente de conectar

La tabla `pedidos` ya tiene `pago_proveedor` y `pago_referencia`. Para que un pago confirme el pedido solo:
1. Crear cuenta y llaves en Bold.
2. Crear una función (Supabase Edge Function o Netlify Function) que reciba el *webhook* de Bold, verifique su firma y marque el pedido como `confirmado` con `confirmado_por = 'bold'`.
3. Agregar el botón "Pagar con Bold" en el formulario del pedido usando el código del pedido como referencia.

## Pendientes

- [ ] **Una sola vez: guardar el secreto `SUPABASE_DB_URL` en GitHub** (ver "Cómo se publica"). Con eso, `sql/011`, `012` y `013` se aplican solos al fusionar a `main`. Mientras no esté, hay que pegarlos a mano en Supabase → SQL Editor, en orden.
- [ ] **Correo de la política de datos:** definir el correo de atención al cliente (quejas y solicitudes de datos personales) y reemplazar `[CORREO DE ATENCIÓN AL CLIENTE]` en `src/routes/politica-de-privacidad-y-uso-de-datos.tsx` (aparece 3 veces).

## Cómo se publica (automático)

1. Cada cambio se propone en un **pull request** en GitHub. Ahí, solo, aparece un comentario con
   **capturas** del catálogo, /links y el panel en celular (360 y 390) y PC, y la lista de scripts
   de base de datos que se aplicarán. Los scripts de `sql/` también se prueban en una base desechable.
   Nada de esto gasta créditos de Netlify (Netlify solo compila `main`).
2. Al **fusionar a `main`**: Netlify publica la web y GitHub aplica en Supabase los scripts nuevos de
   `sql/` (una sola vez cada uno; queda registro en la tabla `migraciones_aplicadas`). Si uno falla,
   no se aplica a medias y el error queda en GitHub → Actions → "Base de datos".

**Configuración, una sola vez:** en Supabase → Project Settings → Database → *Connection string*
(URI, "Session pooler") copia la dirección con tu contraseña de la base de datos. En GitHub →
Settings → Secrets and variables → Actions → *New repository secret*: nombre `SUPABASE_DB_URL`,
valor esa dirección. Nunca la pegues en un chat ni en el código.
