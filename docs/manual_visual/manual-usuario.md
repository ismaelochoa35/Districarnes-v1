# Manual de usuario — Districarnes IMO

**Versión del sistema documentado:** 1.0.0 | **Versión documental:** 1.1.0 | **Proyecto:** Plataforma web para consultar carnicerías, catálogos y pedidos | **Fecha de preparación:** 9 de diciembre de 2026

---

## Contenido

1. [Propósito y alcance](#1-proposito-y-alcance)
2. [Cómo acceder al sistema](#2-como-acceder-al-sistema)
3. [Pantalla de inicio](#3-pantalla-de-inicio)
4. [Buscar y explorar carnicerías](#4-buscar-y-explorar-carnicerias)
5. [Consultar horarios de una tienda](#5-consultar-horarios-de-una-tienda)
6. [Abrir el catálogo de una carnicería](#6-abrir-el-catalogo-de-una-carniceria)
7. [Agregar productos al pedido](#7-agregar-productos-al-pedido)
8. [Revisar y confirmar un pedido](#8-revisar-y-confirmar-un-pedido)
9. [Entender el turno y los estados](#9-entender-el-turno-y-los-estados)
10. [Seguir el estado de un pedido](#10-seguir-el-estado-de-un-pedido)
11. [Cancelar un pedido](#11-cancelar-un-pedido)
12. [Historial de compras](#12-historial-de-compras)
13. [Recuperar pedidos desde otro dispositivo](#13-recuperar-pedidos-desde-otro-dispositivo)
14. [Registrar o ingresar como propietario](#14-registrar-o-ingresar-como-propietario)
15. [Panel de pedidos y turnos](#15-panel-de-pedidos-y-turnos)
16. [Administrar el catálogo](#16-administrar-el-catalogo)
17. [Gestionar ubicación, perfil e imágenes](#17-gestionar-ubicacion-perfil-e-imagenes)
18. [Configurar horarios](#18-configurar-horarios)
19. [Cambiar o recuperar la contraseña](#19-cambiar-o-recuperar-la-contrasena)
20. [Privacidad y datos personales](#20-privacidad-y-datos-personales)
21. [Problemas frecuentes](#21-problemas-frecuentes)
22. [Glosario](#22-glosario)

---

## 1. Propósito y alcance

Districarnes IMO es una plataforma web que reúne carnicerías, catálogos de productos, horarios, ubicación y pedidos. Permite a dos tipos de usuarios realizar tareas distintas:

- **Cliente:** busca carnicerías, revisa precios y disponibilidad, crea pedidos, consulta estados, recupera su historial y cancela pedidos cuando todavía puede hacerlo.
- **Propietario de carnicería:** inicia sesión en un panel para gestionar pedidos, inventario, pagos, catálogo, perfil público, ubicación y horarios.

No es necesario crear una cuenta para consultar carnicerías ni para realizar un pedido. La cuenta únicamente corresponde al propietario que administra una tienda.

> El pedido realizado desde el sitio es una solicitud registrada en el sistema. La carnicería debe confirmarlo y coordinar con el cliente el pago y la entrega o recogida.

Las capturas de esta guía se tomaron en la instancia local de demostración (`http://localhost:5173/`) con datos de prueba. Esta dirección solo funciona en el equipo donde se ejecuta el proyecto; no es una URL pública ni corresponde a Render.

## 2. Cómo acceder al sistema

### 2.1 Requisitos

Para usar el sistema se necesita:

- Computador, celular o tablet con conexión a internet.
- Navegador actualizado: Chrome, Edge, Firefox o Safari.
- Correo electrónico válido si se realizará un pedido o se recuperará el historial.
- Permiso opcional de ubicación si se desea ordenar los resultados por cercanía.

No se requiere instalar una aplicación móvil.

### 2.2 Ingresar a la plataforma

1. Abra `http://localhost:5173/` en el navegador. Los servicios locales del proyecto deben estar iniciados.

   ![Pantalla de inicio local de Districarnes](./imagenes-usuario/01-inicio.png)

   *Imagen 1. Inicio del sistema en localhost.*

2. La pantalla inicial muestra el acceso principal a las carnicerías. Seleccione **Buscar carnicerías** y escriba el nombre de una tienda en el campo de búsqueda.

   ![Directorio local con una carnicería encontrada](./imagenes-usuario/02-directorio-local.png)

   *Imagen 2. Resultado de búsqueda en el directorio local.*

3. Si es propietario, seleccione **Ingresar** para abrir el acceso al panel.

   ![Formulario local de acceso para propietarios](./imagenes-usuario/10-acceso-propietario.png)

   *Imagen 3. Acceso de propietario; no se muestran credenciales.*

Los datos de formularios que no son contraseñas ni códigos pueden conservarse temporalmente en la pestaña actual del navegador. Al cerrarla o limpiarla, el navegador puede eliminar esa recuperación.

## 3. Pantalla de inicio

La página principal presenta:

- El título **Carnicerías y catálogos, todo en un lugar**.
- El botón **Buscar carnicerías**.
- Una explicación breve de uso sin registro.
- Una sección de funcionamiento.
- Una sección de ventajas del directorio.
- Un bloque para carnicerías con acciones de **Ingresar** y **Crear cuenta**.

Desde el encabezado también puede cambiar entre el inicio y el directorio. En las tiendas públicas, el encabezado puede mostrar el historial de compras y el contenido actual de **Mi pedido**.

## 4. Buscar y explorar carnicerías

En el directorio, escriba en **Carnicería, barrio, producto o corte**. Los resultados se actualizan mientras escribe y pueden coincidir con el nombre de una carnicería, barrio, producto o corte. La cantidad de coincidencias aparece sobre el listado.

![Búsqueda local de Districarnes IMO en la lista de carnicerías](./imagenes-usuario/02-directorio-local.png)

*Imagen 4. La búsqueda local muestra la tienda coincidente y sus acciones.*

### 4.1 Ordenar resultados

En **Ordenar** puede seleccionar:

- **Nombre:** orden alfabético.
- **Recientes:** registra primero las carnicerías incorporadas recientemente.
- **Más cercanas:** utiliza una ubicación elegida o compartida.

### 4.2 Filtrar carnicerías abiertas

Active la casilla **Abiertas ahora** para mostrar únicamente tiendas cuyo horario registrado indica que están abiertas en ese momento.

Si una tienda no tiene horarios publicados, el sistema muestra **Horario no registrado** y no puede determinar si está abierta.

### 4.3 Cambiar entre lista y mapa

El botón **Lista** muestra las tiendas como tarjetas.

El botón **Mapa** muestra:

- Las carnicerías con ubicación registrada.
- El punto elegido por el usuario.
- Una leyenda con horas aproximadas o los estados de apertura cuando están disponibles.
- La opción de escoger una ubicación tocando el mapa.

> Los resultados con ubicación registrada se pueden ordenar por cercanía. Una carnicería sin coordenadas puede aparecer en la lista, pero no tendrá una distancia calculable.

### 4.4 Usar la ubicación actual

1. Seleccione el botón correspondiente a compartir ubicación o permita el uso de ubicación en el navegador.
2. El mapa utiliza las coordenadas elegidas.
3. El sistema ordena por distancia y puede limitar la lista a tiendas dentro de aproximadamente 2,5 km.
4. Si no existe una tienda registrada dentro de ese rango, aparecerá el mensaje **No hay carnicerías cercanas**.
5. Seleccione la ubicación activa para retirarla y volver a la búsqueda sin filtro de cercanía.

Cada filtro activo aparece como una etiqueta que puede quitar. También puede usar la paginación para recorrer diez resultados por página.

## 5. Consultar horarios de una tienda

Cada tarjeta de carnicería puede incluir dos botones:

- **Ver horarios:** abre una ventana con la atención semanal.
- **Ver catálogo:** abre el catálogo de la tienda.

1. Seleccione **Ver horarios** en la tarjeta de la carnicería.

   ![Ventana local con los horarios semanales de una tienda](./imagenes-usuario/03-horarios.png)

   *Imagen 5. Horarios publicados para la tienda de demostración.*

En la ventana de horarios se muestra cada día con:

- Hora de apertura.
- Hora de cierre.
- Indicador **Cerrado** cuando la tienda no atiende ese día.
- Una nota si el propietario indicó que los horarios son aproximados.

Para cerrar la ventana, use **Cerrar** o presione **Escape** en el teclado.

## 6. Abrir el catálogo de una carnicería

1. Seleccione **Ver catálogo** en la tarjeta deseada.

   ![Catálogo local de Districarnes IMO con sus categorías y productos](./imagenes-usuario/04-catalogo-local.png)

   *Imagen 6. Catálogo de la tienda en el entorno local.*

En el catálogo se muestra el nombre de la tienda, su descripción, las categorías y los productos publicados. También puede aparecer el horario de atención.

### 6.1 Buscar dentro del menú

Use el campo **Buscar un corte** para filtrar por nombre, corte o categoría. También puede seleccionar una categoría como:

- Todas.
- Res.
- Cerdo.
- Pollo.
- Pescado.
- Vísceras.
- Otra categoría creada por la carnicería.

Los productos ocultos no aparecen en el catálogo público.

### 6.2 Información de un producto

Cada tarjeta puede mostrar:

- Nombre del producto.
- Corte o detalle.
- Categoría.
- Precio.
- Unidad: kilogramo, libra o unidad.
- Disponibilidad o stock actual.
- Imagen de la categoría o una imagen publicada.

El precio mostrado es el precio registrado por la carnicería. El peso o la cantidad final pueden requerir ajuste en la preparación.

## 7. Agregar productos al pedido

1. Use **Buscar un corte** o seleccione una categoría para localizar el producto.

   ![Catálogo local filtrado para encontrar un producto](./imagenes-usuario/05-buscar-producto.png)

   *Imagen 7. Búsqueda de un producto dentro del catálogo.*

2. Seleccione **Agregar al pedido**. En **Mi pedido**, use **+** o **−** para ajustar la cantidad, o **Quitar** para eliminar el producto.

   ![Panel Mi pedido con un producto agregado](./imagenes-usuario/06-mi-pedido.png)

   *Imagen 8. Revisión de producto, cantidad y subtotal estimado.*

Para unidades expresadas en:

- **Kilogramo:** se permite añadir o quitar en intervalos de 0,5 kg.
- **Libra:** se permite añadir o quitar con el intervalo configurado por el sistema.
- **Unidad:** se utiliza una unidad completa.

### 7.1 Abrir Mi pedido

Abra **Mi pedido** desde el encabezado o el carrito flotante cuando esté disponible. La ventana muestra los productos seleccionados, las cantidades, los subtotales y el total estimado.

Si elimina todos los productos, el pedido queda vacío y no podrá enviarse hasta agregar al menos un producto.

## 8. Revisar y confirmar un pedido

### 8.1 Completar los datos

1. Revise el total y complete el nombre, un correo válido y, si lo necesita, una nota para la carnicería.

   ![Formulario local con datos de demostración para un pedido](./imagenes-usuario/07-datos-del-pedido.png)

   *Imagen 9. Datos de ejemplo antes de enviar el pedido; no usar información personal en capturas.*

El nombre debe tener al menos dos caracteres. La nota es opcional y admite hasta 500 caracteres.

Las notas pueden indicar preferencias prácticas, como el corte aproximado o una indicación sobre el pedido. No escriba contraseñas ni datos sensibles innecesarios.

### 8.2 Enviar el pedido

1. Seleccione **Enviar pedido y obtener turno**, espere la confirmación y guarde el turno y el enlace o código de seguimiento.

   ![Seguimiento de un pedido de demostración en localhost](./imagenes-usuario/08-seguimiento-pedido.png)

   *Imagen 10. Seguimiento de un pedido sintético creado en la base local; no es una compra de producción.*

El total final puede variar según el peso real al preparar el pedido. No hay cobro o procesamiento de pagos en línea dentro de esta plataforma.

### 8.3 Conservación temporal

Mientras permanece en la misma pestaña y el navegador no elimina datos, el sistema conserva temporalmente:

- Los productos seleccionados.
- El nombre escrito.
- La categoría y búsqueda actual.
- La nota del pedido.
- Filtros y ubicación elegida.

El sistema no guarda contraseñas, códigos de verificación ni archivos seleccionados en este borrador. Los códigos de pedidos sí pueden conservarse en el almacenamiento local del navegador para mostrar historial posterior.

## 9. Entender el turno y los estados

Cada pedido recibe un turno independiente. El turno sirve para identificarlo dentro de una fecha y una tienda.

Los estados disponibles son:

| Estado | Significado |
|---|---|
| **Recibido** | El pedido fue registrado y espera revisión. |
| **Confirmado** | La carnicería aceptó el pedido y confirmó su atención. |
| **En preparación** | El pedido se está preparando. |
| **Entregado** | El pedido fue entregado o finalizado. |
| **Cancelado** | El pedido dejó de estar activo por cancelación. |

El estado del pago puede ser:

- **Pendiente:** todavía no se registró un pago.
- **Pagado:** la carnicería registró el pago.
- **Reembolsado:** existe una marca de devolución o reembolso.

Los métodos registrados pueden ser efectivo, tarjeta o transferencia.

## 10. Seguir el estado de un pedido

1. Abra el enlace de seguimiento guardado después de realizar el pedido, o seleccione el pedido desde **Mi pedido** o **Historial**.

   ![Detalle local de pedido con turno y estado](./imagenes-usuario/08-seguimiento-pedido.png)

   *Imagen 11. El detalle muestra el turno y el estado actual del pedido.*

En el detalle puede consultar:

- Número y fecha del turno.
- Estado actual.
- Código de seguimiento.
- Productos solicitados.
- Cantidades y subtotales.
- Total estimado.
- Estado y método de pago.
- Motivo de cancelación, si aplica.
- Soporte adjunto del pago, si fue publicado.

Mientras mantiene abierta la página de seguimiento, el estado se actualiza automáticamente cada algunos segundos. También puede seleccionar **Actualizar estado y soporte** para hacerlo manualmente.

Mantenga el código de seguimiento privado. Cualquier persona que conozca el código puede utilizarlo para consultar o cancelar el pedido según las reglas aplicables.

## 11. Cancelar un pedido

El cliente puede cancelar un pedido únicamente si cumple todas estas condiciones:

- El estado es **Recibido** o **Confirmado**.
- Todavía no fue registrado como pagado.
- El pedido todavía no pasó a preparación o entrega.

### Procedimiento

1. Abra el detalle de un pedido recibido o confirmado que aún no esté pagado, seleccione **Cancelar pedido**, escriba un motivo de al menos cinco caracteres y confirme.

   ![Formulario para cancelar un pedido de demostración local](./imagenes-usuario/09-cancelar-pedido.png)

   *Imagen 12. Formulario de cancelación antes de confirmar; el motivo es de prueba.*

La cancelación no puede completarse si:

- El pedido ya está pagado.
- El pedido ya está en preparación.
- El pedido ya fue entregado.
- El pedido ya fue cancelado.
- El motivo está vacío o es demasiado corto.

Si el pedido estaba confirmado, el sistema devuelve al inventario las cantidades reservadas. El motivo queda registrado y la carnicería puede verlo en su panel.

## 12. Historial de compras

Cada tienda conserva en el navegador los códigos de seguimiento asociados a pedidos realizados desde ese equipo.

El encabezado muestra un contador de pedidos en el botón **Historial**. Dentro del historial aparecen dos grupos:

- **Pedidos en curso:** sin pago confirmado y que todavía no fueron cancelados o entregados.
- **Historial:** pedidos pagados, entregados o cancelados.

Para seleccionar un pedido:

1. Abra **Historial de compras**.
2. Elija el turno en la lista.
3. Lea el detalle desplegado.
4. Use **Actualizar estado y soporte** si requiere refrescar la información.

El historial de este navegador puede perderse si:

- Se borran los datos del navegador.
- Se usa otro equipo.
- Se utiliza un navegador privado sin almacenamiento persistente.
- Se eliminan las cookies o el almacenamiento local.

Por eso se recomienda vincular el correo y conservar los enlaces de seguimiento.

## 13. Recuperar pedidos desde otro dispositivo

La recuperación permite asociar pedidos a un correo y consultar el historial desde otro equipo.

### 13.1 Solicitar el código

1. En el catálogo o la página pública, abra **Historial**.
2. En **Correo electrónico**, escriba el correo usado al hacer los pedidos.
3. Si tiene pedidos antiguos realizados en otro navegador, complete el campo **Códigos de seguimiento antiguos**.
4. Puede separar varios códigos con coma, punto y coma o espacios.
5. Seleccione **Enviar código de acceso**.

   ![Formulario local para recuperar el historial de pedidos](./imagenes-usuario/18-recuperar-historial.png)

   *Imagen 13. Formulario de recuperación en localhost. No se envió un correo durante la captura.*

6. Revise la bandeja de entrada y también la carpeta de correo no deseado.

El código tiene seis dígitos. Vence después de diez minutos, permite hasta cinco intentos y puede solicitarse nuevamente después de un minuto.

### 13.2 Vincular pedidos antiguos

El sistema vincula automáticamente los pedidos asociados al correo. Para pedidos realizados antes de configurar el correo, puede pegar sus UUID de seguimiento.

El identificador corresponde a la parte después de `pedido=` dentro de un enlace como:

```text
https://sitio/tienda/nombre-carniceria?pedido=12345678-1234-4234-8234-123456789abc
```

Puede ingresar hasta 50 códigos. Si alguno no corresponde a un pedido válido o no tiene un formato válido, no se vinculará.

### 13.3 Verificar el código

1. Escriba el código de seis dígitos recibido.
2. Seleccione **Verificar código y recuperar**.

   ![Campo local para verificar el código del historial](./imagenes-usuario/24-verificar-historial.png)

   *Imagen 14. Vista ilustrativa del formulario de verificación; la solicitud fue interceptada localmente y no se envió ni validó un código.*

3. Si el código es correcto, el sistema vincula los pedidos disponibles al correo.
4. Los pedidos recuperados aparecerán dentro del historial.

Si el código no llegó:

- Espere al menos un minuto.
- Revise spam o correo no deseado.
- Seleccione **Reenviar código**.
- Compruebe que el correo fue escrito exactamente.

Por privacidad, el sistema puede mostrar una respuesta general aunque el correo no tenga pedidos asociados. Esto evita confirmar qué correos están registrados.

Las capturas de formularios de códigos muestran la interfaz local. No se enviaron correos externos ni se validaron códigos durante su elaboración.

## 14. Registrar o ingresar como propietario

### 14.1 Abrir el portal

Desde la página principal, baje a la sección **Tu tienda, más cerca de tus clientes**:

1. Ubique las opciones del portal de carnicería.
2. Para entrar a una cuenta existente, seleccione **Ingresar**.
3. Para crear una tienda, seleccione **Crear cuenta**.

   ![Opciones locales para ingresar o crear una cuenta de carnicería](./imagenes-usuario/11-portal-propietarios.png)

   *Imagen 15. Acciones del portal de carnicería en la página principal local.*

### 14.2 Iniciar sesión

1. Ingrese el correo y la contraseña de la cuenta autorizada de la carnicería y seleccione **Ingresar**.

   ![Inicio de sesión local del portal de carnicería](./imagenes-usuario/10-acceso-propietario.png)

   *Imagen 16. Formulario de ingreso del propietario. No comparta ni incluya contraseñas en el manual.*

Si la cuenta requiere cambio de contraseña, el sistema abrirá automáticamente la página correspondiente.

### 14.3 Crear una cuenta

1. Seleccione **Crear cuenta**.

   ![Formulario local de registro de una carnicería](./imagenes-usuario/19-crear-cuenta.png)

   *Imagen 17. Formulario de registro. La captura no incluye contraseñas ni datos reales.*

2. Lea los **Términos y condiciones** y la **Política de privacidad** si desea consultarlos.
3. Complete el nombre comercial.
4. Escriba el nombre del propietario o responsable.
5. Indique la dirección, localidad, ciudad y departamento.
6. Seleccione **Usar mi ubicación actual** y compruebe la dirección, localidad, ciudad y departamento detectados.
7. Cree una contraseña de al menos doce caracteres.
8. Repita la contraseña.
9. Active la aceptación de términos y privacidad.
10. Seleccione **Crear cuenta** para continuar.

El sistema valida que:

- Los campos obligatorios estén completos.
- Las contraseñas coincidan.
- La contraseña tenga doce caracteres o más.
- La ubicación tenga coordenadas válidas.
- Los términos hayan sido aceptados.

### 14.4 Verificar el correo

1. Escriba el correo donde quiere recibir el código.
2. Seleccione **Enviar código de verificación**.

   ![Formulario local para indicar el correo de verificación](./imagenes-usuario/20-verificar-correo.png)

   *Imagen 18. Formulario de correo con una dirección ficticia; no se solicitó el envío del código.*

3. Revise el correo recibido.
4. Escriba el código de seis dígitos.

   ![Campo local para ingresar el código de verificación de la cuenta](./imagenes-usuario/25-codigo-verificacion-cuenta.png)

   *Imagen 19. Vista ilustrativa del campo de verificación; la solicitud fue interceptada localmente y no se envió ni validó un código.*

5. Seleccione **Verificar y activar tienda**.
6. Después de la confirmación, ingrese con correo y contraseña.

Si el código no llegó, use **Reenviar código** y espere el tiempo indicado por el sistema.

## 15. Panel de pedidos y turnos

Después de iniciar sesión, el panel puede mostrar cinco pestañas:

- Pedidos y turnos.
- Catálogo.
- Ubicación.
- Perfil.
- Horarios.

La sección **Pedidos y turnos** muestra:

- Resumen de pedidos.
- Cantidad por confirmar.
- Cantidad en atención.
- Fecha seleccionada.
- Buscador.
- Filtro por estado.
- Los pedidos organizados en tarjetas.

### 15.1 Filtrar pedidos

Puede filtrar por:

- Fecha del turno.
- Turno, nombre del cliente o producto.
- Estado.

Las tarjetas se dividen en:

- **Pendientes:** recibidos y confirmados.
- **En proceso:** en preparación.
- **Finalizados:** entregados y cancelados.

Cada grupo muestra diez pedidos por página. Use los botones **Anterior** y **Siguiente** para cambiar de página.

![Panel local con el resumen, filtros y un pedido de demostración](./imagenes-usuario/11-panel-pedidos.png)

*Imagen 20. Panel de pedidos con información ficticia de una tienda local de demostración.*

### 15.2 Revisar el detalle

Seleccione **Ver detalles** dentro de una tarjeta para consultar:

- Productos y cantidades.
- Nota escrita por el cliente.
- Motivo de cancelación.
- Estado del pago.
- Método de pago.
- Soporte adjunto.
- Acciones disponibles.

Puede seleccionar **Actualizar** para cargar nuevamente los pedidos del día.

![Detalle local de un pedido de demostración](./imagenes-usuario/12-detalle-pedido.png)

*Imagen 21. Detalle del pedido con productos, nota, pago pendiente y acciones disponibles.*

### 15.3 Cambiar el estado

La secuencia disponible es:

1. **Recibido** → **Confirmar pedido**.
2. **Confirmado** → **Empezar preparación**.
3. **En preparación** → **Marcar entregado**.

Al avanzar el estado, el sistema puede enviar una notificación al correo del cliente. Si el correo falla, la operación del pedido se conserva y el panel muestra una advertencia.

El propietario puede cancelar pedidos recibidos o confirmados si todavía no están pagados. Debe seguirse el estado mostrado por el sistema.
Las acciones **Confirmar pedido** y **Cancelar** se muestran en la imagen 21.

### 15.4 Registrar un pago

1. Abra el detalle del pedido.
2. Seleccione el método de pago:
   - Efectivo.
   - Tarjeta.
   - Transferencia.
3. Opcionalmente adjunte una imagen de soporte.
4. Seleccione **Registrar pago**.

Los formatos permitidos son JPG, PNG y WebP. El tamaño máximo es 5 MB.

Si el pedido ya está pagado, puede reemplazar o adjuntar el soporte mediante **Reemplazar soporte de pago** y luego **Guardar soporte**.

El sistema no procesa pagos en línea. Registrar el pago significa que la carnicería confirma que el cobro fue recibido por el medio seleccionado.
El selector de método, el campo para adjuntar soporte y el botón de registro se muestran en la imagen 21. La captura no registra ningún pago.

### 15.5 Inventario

Al confirmar un pedido:

- El inventario reservado se vincula a la confirmación.
- Las existencias se descuentan.
- Si la operación se cancela por falta de stock, el pedido no debe quedar confirmado.

Al cancelar un pedido confirmado y no pagado:

- El inventario reservado se devuelve.
- El pedido pasa a cancelado.

Los pedidos recibidos todavía no tienen descuento definitivo hasta que la tienda los confirme.

## 16. Administrar el catálogo

### 16.1 Agregar un producto

1. Abra la pestaña **Catálogo**.
2. En **Agregar producto**, complete:
   - Nombre.
   - Categoría.
   - Corte o detalle opcional.
   - Unidad.
   - Precio.
   - Stock disponible.
   - URL de imagen opcional.
3. Active o desactive **Producto visible en el catálogo**.
4. Seleccione **Agregar al catálogo**.

![Pestaña local de catálogo con el formulario para agregar productos](./imagenes-usuario/13-catalogo-propietario.png)

*Imagen 22. Formulario de catálogo y filtros con un producto ficticio.*

Las unidades disponibles son kilogramo, libra y unidad.

### 16.2 Editar un producto

1. Busque el producto en la lista.
2. Seleccione **Editar**.
3. Modifique los datos necesarios.

   ![Formulario local de edición de un producto de demostración](./imagenes-usuario/14-editar-producto.png)

   *Imagen 23. Datos de un producto ficticio cargados para editar; no se guardaron cambios.*

4. Seleccione **Guardar cambios**.
5. Seleccione **Cancelar edición** si desea descartar los cambios.

### 16.3 Filtrar el catálogo

Puede buscar por:

- Nombre.
- Corte.
- Categoría.

También puede filtrar por tipo de carne y por visibilidad: todos, publicados o ocultos.
Los controles de búsqueda y filtro aparecen en la imagen 22.

### 16.4 Ocultar un producto

1. Seleccione **Editar**.
2. Desactive **Producto visible en el catálogo**.
3. Guarde.

El control de visibilidad se muestra en la imagen 23; durante la captura no se guardaron cambios.

El producto no aparecerá al público, pero puede volver a activarlo y editarlo desde el panel.

## 17. Gestionar ubicación, perfil e imágenes

### 17.1 Perfil público

En la pestaña **Perfil**, puede configurar:

- Nombre comercial.
- Lema del catálogo.
- Descripción.
- Dirección.
- Localidad.
- Ciudad.
- Departamento.
- Foto de perfil.
- Banner del catálogo.

La vista previa muestra cómo puede verse el encabezado del catálogo.

![Pestaña local de perfil con la vista previa y los campos públicos de la tienda](./imagenes-usuario/16-perfil-tienda.png)

*Imagen 24. Perfil ficticio de la tienda de demostración y vista previa del catálogo.*

### 17.2 Cambiar imágenes

Para la foto de perfil o el banner:

1. Seleccione **Seleccionar foto** o **Seleccionar banner**.
2. Elija un archivo JPG, PNG o WebP.
3. Compruebe que el tamaño no exceda 5 MB.
4. Seleccione **Guardar cambios**.

Los controles de carga de foto y banner, junto con sus límites, aparecen en la imagen 24.

### 17.3 Ubicación

La pestaña **Ubicación** muestra:

- Dirección y localidad.
- Latitud y longitud registradas.
- Enlace para abrir la posición en OpenStreetMap.

Para actualizarla con el teléfono o computador:

1. Permita el uso de ubicación al navegador.
2. Seleccione **Usar ubicación actual del local** o **Actualizar ubicación desde el local**.
3. Espere la confirmación.

![Pestaña local de ubicación con coordenadas ficticias de demostración](./imagenes-usuario/15-ubicacion-tienda.png)

*Imagen 25. Dirección y coordenadas aproximadas de prueba en Bogotá; no corresponden a una ubicación personal.*

La tienda puede aparecer en el mapa público cuando tenga coordenadas válidas.

## 18. Configurar horarios

En la pestaña **Horarios** puede establecer:

- Si atiende cada día.
- Hora de apertura.
- Hora de cierre.
- Horario cerrado.

La pestaña actual no incluye una opción independiente para marcar los horarios como aproximados.

Procedimiento:

1. Seleccione cada día.
2. Marque **Cerrado** si no atiende ese día.
3. Si atiende, configure apertura y cierre.
4. Seleccione **Guardar horarios**.

![Pestaña local con los horarios semanales de la tienda de demostración](./imagenes-usuario/17-horarios-atencion.png)

*Imagen 26. Horarios ficticios de la tienda local; la captura no guarda cambios.*

El sistema conserva los cambios temporales en la pestaña actual hasta que sean guardados. Al salir sin guardar, los cambios pueden perderse si se recarga o cambia la sesión.

## 19. Cambiar o recuperar la contraseña

### 19.1 Recuperar una contraseña olvidada

1. Abra el portal de propietario.
2. Seleccione **¿Olvidaste tu contraseña?**.
3. Escriba el correo asociado a la cuenta.
4. Seleccione **Enviar código de recuperación**.

   ![Formulario local para solicitar la recuperación de contraseña](./imagenes-usuario/22-recuperar-contrasena.png)

   *Imagen 27. Formulario con un correo ficticio; no se solicitó un correo de recuperación.*

5. Si el correo existe, recibirá un código de seis dígitos.
6. Escriba el código.

   ![Formulario local de recuperación con el campo para código y contraseña nueva](./imagenes-usuario/23-codigo-recuperacion.png)

   *Imagen 28. Vista ilustrativa del formulario posterior a la solicitud; no se envió ni validó un código.*

7. Cree una nueva contraseña de al menos doce caracteres.
8. Confirme la contraseña.
9. Seleccione **Restablecer contraseña**.

Por privacidad, la respuesta puede ser genérica aunque el correo no esté registrado.

### 19.2 Cambio obligatorio

Si el sistema indica que la contraseña debe cambiarse, complete la página **Cambiar contraseña** antes de regresar al panel.

![Página local de cambio obligatorio de contraseña](./imagenes-usuario/21-cambio-obligatorio-clave.png)

*Imagen 29. Formulario para sustituir una contraseña temporal; no se cambió la contraseña de demostración.*

No reutilice contraseñas conocidas ni las publique en capturas o documentos.

## 20. Privacidad y datos personales

La plataforma puede tratar:

- Nombre del propietario.
- Correo electrónico.
- Dirección y ubicación de la tienda.
- Nombre y correo del cliente.
- Productos y pedidos.
- Motivos de cancelación.
- Comprobantes de pago.
- Códigos temporales de acceso.

Recomendaciones:

- Use solo datos necesarios.
- Proteja el código de seguimiento.
- No publique comprobantes con datos innecesarios.
- Revise los términos y la política de privacidad antes de registrarse.
- Solicite acceso, corrección o eliminación de datos al responsable publicado por el proyecto.
- No comparta capturas con contraseñas, códigos o datos reales de clientes.

## 21. Problemas frecuentes

| Problema | Qué revisar |
|---|---|
| No aparece una carnicería | Comprueba que tenga datos públicos y que los filtros no estén activos. |
| No encuentra una búsqueda | Prueba un nombre, barrio, categoría o corte más corto. |
| No aparece la tienda dentro de cercanía | Comprueba que tenga coordenadas publicadas y que esté dentro de 2,5 km. |
| El mapa no obtiene ubicación | Permite ubicación al navegador y verifica que el GPS o ubicación esté activo. |
| No puedo agregar un producto | Comprueba que el producto esté visible y que haya stock disponible. |
| Mi pedido no se envía | Revisa nombre, correo válido y que exista al menos un producto. |
| No llegó el correo | Revisa spam, espera un minuto y usa reenviar. |
| El código no funciona | Verifica que tenga seis dígitos y no haya expirado. |
| No puedo cancelar | El pedido debe estar Recibido o Confirmado y sin pago registrado. |
| No aparece el pedido viejo | Agrega el código antiguo o recupera el historial con el correo. |
| No puedo iniciar sesión | Revisa correo y contraseña; usa recuperación si olvidaste la clave. |
| El sitio no carga | Revisa la conexión y abre nuevamente la dirección publicada. |
| Una imagen no se guarda | Usa JPG, PNG o WebP y verifica que pese menos de 5 MB. |
| El servicio responde lento | Comprueba que el sitio esté publicado y que la API esté disponible. |

Si el problema continúa, registre:

- Fecha y hora.
- Página o sección.
- Acción realizada.
- Mensaje mostrado.
- Captura sin contraseñas ni datos sensibles.

## 22. Glosario

| Término | Significado |
|---|---|
| **Banner** | Imagen grande que aparece en la parte visual del catálogo de una tienda. |
| **Carnicería** | Negocio registrado que publica catálogo, dirección, horarios y pedidos. |
| **Catálogo** | Productos ofrecidos por una carnicería. |
| **Cliente** | Persona que consulta una tienda o crea un pedido sin necesitar una cuenta. |
| **Código de seguimiento** | Identificador único usado para consultar o cancelar un pedido. |
| **Historial** | Lista de pedidos asociados al navegador o recuperados por correo. |
| **Inventario** | Cantidad disponible de un producto. |
| **Motivo de cancelación** | Explicación escrita obligatoria cuando un pedido elegible es cancelado. |
| **Pedido** | Solicitud creada por un cliente en una tienda específica. |
| **Pago pendiente** | Pago que todavía no fue registrado por la carnicería. |
| **Producto publicado** | Producto visible dentro del catálogo público. |
| **Propietario** | Usuario autorizado para administrar una tienda desde el panel. |
| **Stock** | Existencia disponible de un producto. |
| **Soporte de pago** | Imagen adjunta como comprobante de pago. |
| **Turno** | Número asignado a un pedido dentro de la operación de una tienda. |
| **UUID** | Identificador largo de seguimiento, similar a una clave única. |
