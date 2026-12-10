# Historias de usuario — Districarnes IMO

**Proyecto:** Districarnes IMO | **Versión del documento:** 1.1.0 | **Sistema de referencia:** 1.0.0 | **Fecha:** 9 de diciembre de 2026

---

## Historias de usuario

## E1. Directorio público

### HU-001 — Ver la información de inicio

**Como** visitante **quiero** comprender para qué sirve la plataforma **para** encontrar rápidamente carnicerías y catálogos.

- **Prioridad:** Must.
- **RF:** RF-001.
- **RNF:** RNF-001.
- **Criterios de aceptación:**
  - Se muestra el título principal y la descripción del servicio.
  - Existe un acceso visible a buscar carnicerías.
  - Existe un acceso para propietarios.
  - El contenido es legible en celular y escritorio.

### HU-002 — Buscar carnicerías

**Como** visitante **quiero** buscar por nombre, barrio, producto o corte **para** encontrar una tienda relevante.

- **Prioridad:** Must.
- **RF:** RF-002, RF-003.
- **RNF:** RNF-001, RNF-002.
- **Criterios de aceptación:**
  - El campo acepta texto libre.
  - Los resultados se actualizan según la búsqueda.
  - Se informa si no existen coincidencias.
  - Se conservan filtros compatibles durante la navegación temporal.

### HU-003 — Cambiar el orden de resultados

**Como** visitante **quiero** ordenar carnicerías **para** consultar primero las opciones que me convengan.

- **Prioridad:** Should.
- **RNF:** RNF-002.
- **RF:** RF-004.
- **Criterios de aceptación:**
  - Se puede ordenar por nombre, recientes y cercanas.
  - “Más cercanas” requiere una ubicación válida.
  - Si no se puede calcular distancia, la tienda se mantiene sin distancia.

### HU-004 — Filtrar carnicerías abiertas

**Como** visitante **quiero** ver únicamente las carnicerías abiertas **para** evitar tiendas cerradas en ese momento.

- **Prioridad:** Should.
- **RNF:** RNF-001.
- **RF:** RF-005.
- **Criterios de aceptación:**
  - Existe el filtro “Abiertas ahora”.
  - Se usa el día y hora configurados por la tienda.
  - Las tiendas sin horario no aparecen como abiertas.
  - Es posible quitar el filtro.

### HU-005 — Consultar el directorio en mapa o lista

**Como** visitante **quiero** alternar entre mapa y lista **para** explorar tiendas según mi preferencia.

- **Prioridad:** Should.
- **RF:** RF-006.
- **RNF:** RNF-001.
- **Criterios de aceptación:**
  - Ambos modos usan el mismo conjunto de resultados filtrados.
  - El mapa muestra únicamente tiendas con coordenadas válidas.
  - El listado sigue mostrando tiendas sin coordenadas.

### HU-006 — Compartir ubicación

**Como** visitante **quiero** elegir o compartir mi ubicación **para** calcular cercanía.

- **Prioridad:** Should.
- **RF:** RF-007.
- **RNF:** RNF-007.
- **Criterios de aceptación:**
  - El navegador solicita permiso antes de acceder a ubicación.
  - Se valida latitud y longitud.
  - La ubicación puede elegirse manualmente en el mapa.
  - El usuario puede quitar la ubicación elegida.

### HU-007 — Revisar horarios

**Como** visitante **quiero** consultar los horarios de una tienda **para** saber cuándo puedo comprar.

- **Prioridad:** Must.
- **RNF:** RNF-001.
- **RF:** RF-008.
- **Criterios de aceptación:**
  - Se muestra una fila por día.
  - Los días cerrados indican “Cerrado”.
  - Si los horarios son aproximados, se muestra una advertencia.

## E2. Catálogo público

### HU-008 — Abrir el catálogo

**Como** visitante **quiero** abrir una carnicería **para** consultar su información y menú.

- **Prioridad:** Must.
- **RNF:** RNF-009.
- **RF:** RF-009.
- **Criterios de aceptación:**
  - Se cargan nombre, eslogan, descripción e imágenes públicas.
  - Los productos ocultos no aparecen.
  - La tienda inexistente o inactiva muestra un resultado apropiado.

### HU-009 — Buscar productos

**Como** visitante **quiero** filtrar los productos por texto y categoría **para** encontrar un corte rápido.

- **Prioridad:** Must.
- **RNF:** RNF-002.
- **RF:** RF-010.
- **Criterios de aceptación:**
  - La búsqueda considera nombre, corte y categoría.
  - Las categorías permiten filtrar el catálogo.
  - Se puede volver a “Todas”.

### HU-010 — Revisar el detalle del producto

**Como** cliente **quiero** ver nombre, corte, unidad, precio y stock **para** decidir qué agregar.

- **Prioridad:** Must.
- **RNF:** RNF-001.
- **RF:** RF-011.
- **Criterios de aceptación:**
  - Se muestra el precio por unidad definida.
  - El stock no disponible impide iniciar una selección inválida.
  - La unidad puede ser kg, lb o unidad.

## E3. Pedidos del cliente

### HU-011 — Construir mi pedido

**Como** cliente **quiero** agregar, modificar y quitar productos **para** preparar mi compra.

- **Prioridad:** Must.
- **RNF:** RNF-001, RNF-002.
- **RF:** RF-012.
- **Criterios de aceptación:**
  - Puede aumentar o disminuir cantidades.
  - Puede retirar un producto completo.
  - La cantidad debe ser positiva.
  - La cantidad no puede superar el stock disponible.

### HU-012 — Consultar el total estimado

**Como** cliente **quiero** ver el total estimado **para** revisar mi pedido antes de enviarlo.

- **Prioridad:** Must.
- **RNF:** RNF-003.
- **RF:** RF-013.
- **Criterios de aceptación:**
  - Los subtotales y el total se calculan por producto.
  - Se utiliza dos decimales monetarios.
  - Se informa que el peso final puede variar.

### HU-013 — Crear un pedido

**Como** cliente **quiero** enviar mis datos y productos **para** recibir un turno.

- **Prioridad:** Must.
- **RF:** RF-014, RF-015, RF-016.
- **RNF:** RNF-003, RNF-004.
- **Criterios de aceptación:**
  - Nombre y correo son obligatorios.
  - La nota es opcional y tiene máximo 500 caracteres.
  - No puede haber productos duplicados.
  - El pedido recibe turno, fecha y código UUID.
  - El pedido comienza como recibido y pago pendiente.

### HU-014 — Seguir mi pedido

**Como** cliente **quiero** abrir el seguimiento **para** conocer el estado actual.

- **Prioridad:** Must.
- **RNF:** RNF-002, RNF-003.
- **RF:** RF-017, RF-019.
- **Criterios de aceptación:**
  - El código válido permite consultar la compra.
  - El detalle muestra turno, estado, productos y pago.
  - Los pedidos terminados dejan de actualizarse automáticamente.

### HU-015 — Recibir actualizaciones

**Como** cliente **quiero** recibir cambios de estado por correo **para** saber cómo avanza mi pedido.

- **Prioridad:** Should.
- **RF:** RF-016, RF-032.
- **RNF:** RNF-003.
- **Criterios de aceptación:**
  - Se puede notificar confirmación, preparación, entrega y cancelación.
  - El fallo de correo no deshace el cambio del pedido.
  - La respuesta informa advertencias de envío cuando existan.

### HU-016 — Cancelar un pedido elegible

**Como** cliente **quiero** cancelar un pedido recibido o confirmado **para** detener una compra que ya no necesito.

- **Prioridad:** Must.
- **RF:** RF-018, RF-036.
- **RNF:** RNF-003, RNF-004.
- **Criterios de aceptación:**
  - Solo puede cancelarse con pago pendiente.
  - El estado debe ser recibido o confirmado.
  - El motivo debe tener entre 5 y 300 caracteres.
  - Un pedido confirmado devuelve inventario.
  - Se registra el motivo y el cambio en historial.

### HU-017 — Consultar soporte de pago

**Como** cliente **quiero** abrir la imagen de soporte **para** verificar el pago registrado.

- **Prioridad:** Should.
- **RF:** RF-031, RF-042.
- **RNF:** RNF-008.
- **Criterios de aceptación:**
  - Solo se sirve si existe el archivo asociado al pedido.
  - El nombre persistido debe coincidir con el formato permitido.
  - Si no existe soporte, se muestra un error claro.

## E4. Historial del cliente

### HU-018 — Conservar pedidos en el navegador

**Como** cliente **quiero** que los pedidos recientes aparezcan en el navegador **para** revisarlos sin volver a escribir el código.

- **Prioridad:** Must.
- **RF:** RF-020.
- **RNF:** RNF-007.
- **Criterios de aceptación:**
  - Los códigos UUID válidos se conservan por tienda.
  - Los códigos inválidos no se guardan.
  - Los pedidos antiguos que dejan de existir se eliminan del almacenamiento local.

### HU-019 — Solicitar acceso al historial por correo

**Como** cliente **quiero** solicitar un código a mi correo **para** recuperar mis pedidos.

- **Prioridad:** Must.
- **RNF:** RNF-005, RNF-007.
- **RF:** RF-021, RF-022.
- **Criterios de aceptación:**
  - Se valida el correo.
  - Si existen pedidos asociados, se envía un código.
  - La respuesta puede ser genérica para evitar revelar la existencia de pedidos.
  - Se puede vincular hasta 50 códigos antiguos.

### HU-020 — Verificar el código de historial

**Como** cliente **quiero** verificar el código recibido **para** consultar mis pedidos.

- **Prioridad:** Must.
- **RF:** RF-022.
- **RNF:** RNF-005, RNF-007.
- **Criterios de aceptación:**
  - El código debe tener exactamente seis dígitos.
  - El código vence después de diez minutos.
  - Después de cinco intentos fallidos deja de ser válido.
  - Solo se puede usar una vez.

### HU-021 — Vincular pedidos antiguos

**Como** cliente **quiero** ingresar códigos antiguos **para** asociar pedidos realizados antes de usar el correo.

- **Prioridad:** Should.
- **RNF:** RNF-007.
- **RF:** RF-021, RF-022.
- **Criterios de aceptación:**
  - Se aceptan UUID separados por coma, punto y coma o espacios.
  - Los códigos duplicados se eliminan.
  - Solo se vinculan pedidos sin correo o con el mismo correo.

### HU-022 — Separar pedidos en curso e historial

**Como** cliente **quiero** clasificar pedidos pendientes y finalizados **para** encontrar la información necesaria.

- **Prioridad:** Should.
- **RNF:** RNF-001.
- **RF:** RF-022.
- **Criterios de aceptación:**
  - Los pagados y cancelados aparecen en historial final.
  - Los pendientes aparecen como pedidos en curso.
  - Cada pedido puede mostrar su tienda, turno, estado y total.

## E5. Acceso de propietarios

### HU-023 — Crear la cuenta de una carnicería

**Como** propietario **quiero** registrar mi tienda **para** administrarla desde el panel.

- **Prioridad:** Must.
- **RNF:** RNF-005, RNF-007.
- **RF:** RF-023.
- **Criterios de aceptación:**
  - Se solicitan datos del propietario y la tienda.
  - Se requieren coordenadas válidas.
  - Se acepta nombre comercial, dirección, localidad, ciudad y departamento.
  - Se deben aceptar términos y privacidad.
  - La contraseña tiene mínimo doce caracteres.

### HU-024 — Verificar el correo del propietario

**Como** propietario **quiero** confirmar mi correo mediante código **para** activar la cuenta.

- **Prioridad:** Must.
- **RNF:** RNF-005.
- **RF:** RF-024.
- **Criterios de aceptación:**
  - El código tiene seis dígitos.
  - El código vence a los diez minutos.
  - Se puede reenviar después de un minuto.
  - Máximo cinco intentos fallidos.

### HU-025 — Iniciar sesión

**Como** propietario **quiero** ingresar con correo y contraseña **para** abrir mi panel.

- **Prioridad:** Must.
- **RF:** RF-025.
- **RNF:** RNF-005, RNF-006.
- **Criterios de aceptación:**
  - Las credenciales incorrectas muestran un error.
  - El acceso crea una sesión con cookie HttpOnly.
  - La sesión corresponde únicamente a la tienda del propietario.

### HU-026 — Recuperar una contraseña

**Como** propietario **quiero** restablecer mi contraseña **para** recuperar el acceso.

- **Prioridad:** Must.
- **RNF:** RNF-005, RNF-007.
- **RF:** RF-026.
- **Criterios de aceptación:**
  - Se valida el correo.
  - Si existe una cuenta, se envía código temporal.
  - La nueva contraseña tiene mínimo doce caracteres.
  - La contraseña nueva debe ser diferente de la actual en cambios obligatorios.

### HU-027 — Cambiar mi contraseña

**Como** propietario **quiero** cambiar una contraseña temporal o insegura **para** proteger la cuenta.

- **Prioridad:** Must.
- **RNF:** RNF-005, RNF-006.
- **RF:** RF-026.
- **Criterios de aceptación:**
  - Se valida la contraseña actual.
  - Se exige una nueva contraseña válida.
  - La cuenta no puede administrar el panel hasta completar el cambio.

### HU-028 — Cerrar sesión

**Como** propietario **quiero** cerrar mi sesión **para** impedir el acceso posterior desde ese navegador.

- **Prioridad:** Must.
- **RNF:** RNF-006, RNF-007.
- **RF:** RF-027.
- **Criterios de aceptación:**
  - Se elimina la cookie de sesión.
  - Se invalidan las rutas protegidas posteriores.
  - Se elimina el borrador temporal del panel.

## E6. Gestión de pedidos

### HU-029 — Ver pedidos por fecha y estado

**Como** propietario **quiero** consultar los pedidos del día **para** organizar el trabajo.

- **Prioridad:** Must.
- **RNF:** RNF-001, RNF-002.
- **RF:** RF-028.
- **Criterios de aceptación:**
  - Se selecciona una fecha.
  - Se puede buscar por turno, cliente o producto.
  - Se puede filtrar por estado.
  - Los resultados se muestran paginados.

### HU-030 — Gestionar el estado de pedidos

**Como** propietario **quiero** avanzar o cancelar pedidos **para** reflejar el proceso real.

- **Prioridad:** Must.
- **RNF:** RNF-003, RNF-004.
- **RF:** RF-029, RF-035, RF-036.
- **Criterios de aceptación:**
  - Se permiten transiciones válidas.
  - No se permite entregar sin pago registrado.
  - No se permite cancelar un pedido pagado sin una gestión de reembolso.
  - Todo cambio queda registrado en historial.

### HU-031 — Registrar pagos

**Como** propietario **quiero** marcar un pedido como pagado **para** completar su tratamiento comercial.

- **Prioridad:** Must.
- **RNF:** RNF-003.
- **RF:** RF-030, RF-032.
- **Criterios de aceptación:**
  - Los métodos permitidos son efectivo, tarjeta y transferencia.
  - El soporte de pago es opcional al registrar.
  - Un pedido cancelado no puede recibir pago.

### HU-032 — Adjuntar o reemplazar soporte de pago

**Como** propietario **quiero** guardar una imagen de comprobante **para** respaldar el pago.

- **Prioridad:** Should.
- **RF:** RF-031, RF-042.
- **RNF:** RNF-008.
- **Criterios de aceptación:**
  - Solo se acepta JPG, PNG o WebP.
  - El tamaño máximo es 5 MB.
  - Solo pedidos pagados permiten adjuntar soporte posterior.
  - Al reemplazar, el archivo anterior se elimina si era válido.

### HU-033 — Notificar cambios del pedido

**Como** propietario o cliente **quiero** enviar avisos por correo **para** conocer nuevos pedidos y cambios.

- **Prioridad:** Should.
- **RNF:** RNF-003.
- **RF:** RF-016, RF-032.
- **Criterios de aceptación:**
  - El pedido nuevo notifica a propietarios activos.
  - El pago y el cambio de estado notifican al cliente.
  - Los errores de SMTP no revierten operaciones exitosas.

## E7. Gestión comercial

### HU-034 — Crear y editar productos

**Como** propietario **quiero** administrar productos **para** mantener actualizado el catálogo.

- **Prioridad:** Must.
- **RNF:** RNF-004.
- **RF:** RF-033.
- **Criterios de aceptación:**
  - Se exige nombre, categoría, unidad, precio y stock.
  - El corte e imagen son opcionales.
  - Precio y stock no pueden ser negativos.
  - Se puede editar o crear con transacción controlada.

### HU-035 — Publicar u ocultar productos

**Como** propietario **quiero** decidir si un producto es visible **para** controlar el catálogo público.

- **Prioridad:** Must.
- **RNF:** RNF-001.
- **RF:** RF-034.
- **Criterios de aceptación:**
  - Los productos ocultos no aparecen en el catálogo público.
  - Los productos pueden volver a publicarse.
  - La visibilidad puede filtrarse en el panel.

### HU-036 — Buscar productos del panel

**Como** propietario **quiero** filtrar el catálogo interno **para** administrar muchos productos.

- **Prioridad:** Should.
- **RNF:** RNF-002.
- **RF:** RF-034.
- **Criterios de aceptación:**
  - Se puede buscar por nombre, corte o categoría.
  - Se puede filtrar por categoría y visibilidad.
  - Se muestra paginación.

### HU-037 — Controlar inventario

**Como** propietario **quiero** que las confirmaciones descuenten existencias **para** evitar vender más stock del disponible.

- **Prioridad:** Must.
- **RF:** RF-035, RF-036.
- **RNF:** RNF-004.
- **Criterios de aceptación:**
  - Crear pedido verifica stock sin reservarlo.
  - Confirmar reserva y descuenta existencias.
  - Cancelar una reserva confirmada devuelve el stock.
  - Las operaciones de stock son transaccionales.

## E8. Perfil de tienda

### HU-038 — Actualizar perfil público

**Como** propietario **quiero** editar nombre, eslogan, descripción y dirección **para** informar correctamente a los clientes.

- **Prioridad:** Must.
- **RNF:** RNF-001, RNF-007.
- **RF:** RF-037.
- **Criterios de aceptación:**
  - Se validan longitudes y campos requeridos.
  - Los cambios se reflejan en la vista pública.
  - Los campos opcionales se pueden dejar vacíos.

### HU-039 — Gestionar ubicación

**Como** propietario **quiero** guardar o actualizar las coordenadas **para** aparecer en el mapa.

- **Prioridad:** Must.
- **RF:** RF-038.
- **RNF:** RNF-007.
- **Criterios de aceptación:**
  - Solo se admiten coordenadas dentro de rangos válidos.
  - Se puede usar ubicación actual.
  - Se pueden corregir dirección y localidad manualmente.

### HU-040 — Gestionar imágenes públicas

**Como** propietario **quiero** subir logo y banner **para** personalizar mi tienda.

- **Prioridad:** Should.
- **RF:** RF-039.
- **RNF:** RNF-008.
- **Criterios de aceptación:**
  - Solo se aceptan JPG, PNG y WebP.
  - Cada archivo tiene máximo 5 MB y resolución limitada.
  - Se normaliza a WebP.
  - Se guarda una vista previa en el panel.

### HU-041 — Configurar horarios

**Como** propietario **quiero** actualizar el horario semanal **para** que los clientes conozcan cuándo atiendo.

- **Prioridad:** Must.
- **RNF:** RNF-001, RNF-004.
- **RF:** RF-040.
- **Criterios de aceptación:**
  - Se incluyen los siete días.
  - Un día cerrado no puede incluir horas.
  - Un día abierto requiere apertura y cierre distintas.
  - Puede marcarse el horario como aproximado.

---
