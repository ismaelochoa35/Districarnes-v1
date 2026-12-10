# Requisitos funcionales — Districarnes IMO

**Proyecto:** Districarnes IMO | **Versión del documento:** 1.1.0 | **Sistema de referencia:** 1.0.0 | **Fecha:** 9 de diciembre de 2026

Los requisitos funcionales describen los servicios y comportamientos que ofrece el sistema. Las restricciones de seguridad, calidad y operación se especifican en el documento de RNF.

## RF-001–RF-008. Inicio y directorio público

| ID | Requisito funcional |
|---|---|
| RF-001 | El sistema debe mostrar la página de inicio y permitir navegar al directorio público y al acceso para propietarios. |
| RF-002 | El directorio debe buscar carnicerías mediante texto relacionado con nombre, barrio, producto o corte. |
| RF-003 | El sistema debe informar estados de carga, ausencia de tiendas y ausencia de resultados. |
| RF-004 | El usuario debe poder ordenar carnicerías por nombre, fecha de incorporación o cercanía cuando haya ubicación disponible. |
| RF-005 | El usuario debe poder filtrar tiendas abiertas con base en los horarios registrados; si no hay horario suficiente, el sistema no debe inventar el estado. |
| RF-006 | El usuario debe alternar entre mapa y lista, conservando el conjunto de filtros aplicados. |
| RF-007 | El usuario debe poder elegir una ubicación en el mapa o compartir la ubicación del dispositivo, con coordenadas dentro de latitud ±90 y longitud ±180. |
| RF-008 | El directorio debe mostrar horarios por día, días cerrados y si los horarios publicados son aproximados. |

## RF-009–RF-013. Catálogo público y carrito

| ID | Requisito funcional |
|---|---|
| RF-009 | El sistema debe abrir el catálogo de una tienda activa mediante su identificador público y mostrar nombre, eslogan, descripción e imágenes disponibles. |
| RF-010 | El catálogo debe permitir buscar productos por nombre, corte o categoría y filtrar por categoría. |
| RF-011 | Cada producto visible debe mostrar nombre, corte cuando exista, categoría, unidad, precio, stock e imagen disponible; no deben publicarse productos ocultos o sin stock. |
| RF-012 | El cliente debe poder agregar productos, ajustar sus cantidades y quitar productos del carrito; las cantidades deben ser positivas y respetar las unidades disponibles. |
| RF-013 | El sistema debe calcular subtotales y total estimado con precisión monetaria de dos decimales e informar que el peso final puede variar. |

## RF-014–RF-019. Pedidos, seguimiento y cancelación

| ID | Requisito funcional |
|---|---|
| RF-014 | El checkout debe solicitar nombre y correo, permitir una nota opcional de hasta 500 caracteres y validar que haya entre 1 y 50 productos distintos con cantidades válidas. |
| RF-015 | Al crear un pedido, el sistema debe verificar disponibilidad, guardar una copia de los datos de los productos, asignar un turno único por tienda y fecha, generar un código UUID e iniciar el pedido como recibido con pago pendiente. |
| RF-016 | El sistema debe notificar a los propietarios activos cuando llegue un pedido nuevo y al cliente cuando haya actualizaciones de estado o pago; los avisos fallidos no deben deshacer el pedido. |
| RF-017 | El cliente debe consultar un pedido mediante el slug de la tienda y su código de seguimiento; la vista debe mostrar turno, fecha, estado, pago, productos, total, motivo de cancelación y soporte disponible. |
| RF-018 | El cliente debe poder cancelar un pedido recibido o confirmado y no pagado, indicando un motivo de 5 a 300 caracteres; el cambio debe registrarse en el historial. |
| RF-019 | El seguimiento debe actualizar automáticamente los pedidos activos y permitir una actualización manual. |

## RF-020–RF-022. Historial del cliente

| ID | Requisito funcional |
|---|---|
| RF-020 | El navegador debe conservar códigos UUID válidos por tienda para facilitar el seguimiento, descartar códigos inválidos o pedidos inexistentes y no guardar contraseñas ni códigos temporales en los borradores. |
| RF-021 | El cliente debe solicitar la recuperación del historial con correo electrónico y, opcionalmente, hasta 50 códigos antiguos; el sistema debe responder de forma genérica para no revelar si hay pedidos asociados. |
| RF-022 | El sistema debe enviar y verificar un código de seis dígitos, vigente 10 minutos, de un solo uso, con máximo cinco intentos y reenvío tras 60 segundos; al validarlo debe vincular los códigos elegibles al correo y devolver los pedidos asociados. |

## RF-023–RF-027. Cuenta y sesión del propietario

| ID | Requisito funcional |
|---|---|
| RF-023 | El registro de propietario debe solicitar los datos requeridos de la persona y la tienda, ubicación válida, contraseña de al menos 12 caracteres y aceptación de términos y privacidad en la interfaz. |
| RF-024 | El sistema debe verificar el correo del propietario mediante código de seis dígitos, con expiración de 10 minutos, máximo cinco intentos y reenvío tras 60 segundos. |
| RF-025 | El propietario verificado debe iniciar sesión con correo y contraseña; el panel debe limitar los datos y acciones a su tienda. |
| RF-026 | El propietario debe poder solicitar recuperación y cambiar la contraseña; el flujo debe validar el código y exigir una contraseña nueva de al menos 12 caracteres. |
| RF-027 | El propietario debe poder cerrar sesión; el sistema debe invalidar la sesión y borrar el borrador local asociado al panel. |

## RF-028–RF-032. Pedidos y pagos en el panel

| ID | Requisito funcional |
|---|---|
| RF-028 | El panel debe listar los pedidos por fecha, mostrar resumen, buscar por turno, cliente, nota o producto, filtrar por estado, agruparlos por etapa y paginar los resultados. |
| RF-029 | El propietario debe poder avanzar o cancelar pedidos únicamente mediante transiciones válidas; debe registrarse cada cambio y no se debe entregar un pedido sin pago. |
| RF-030 | El propietario debe registrar pagos pendientes con método efectivo, tarjeta o transferencia; no debe poder registrar el pago de un pedido cancelado. |
| RF-031 | El propietario debe adjuntar o reemplazar el soporte de pago de un pedido pagado; el cliente debe poder consultarlo con un código de seguimiento válido. |
| RF-032 | El sistema debe notificar al cliente los cambios de estado y la confirmación de pago, sin revertir la operación si falla el correo. |

## RF-033–RF-040. Catálogo, inventario y tienda

| ID | Requisito funcional |
|---|---|
| RF-033 | El propietario debe crear y editar productos con nombre (máximo 100 caracteres), categoría, unidad kg/lb/unidad, precio y stock válidos; corte (máximo 100 caracteres) e imagen URL (máximo 255 caracteres) son opcionales. |
| RF-034 | El propietario debe publicar u ocultar productos, buscarlos por nombre/corte/categoría, filtrarlos por categoría o visibilidad y recorrerlos por páginas. |
| RF-035 | Al confirmar un pedido, el sistema debe validar y descontar el inventario reservado; si no hay existencias suficientes, debe impedir la confirmación. |
| RF-036 | Al cancelar un pedido confirmado o en preparación que no esté pagado, el sistema debe liberar las existencias reservadas una sola vez. |
| RF-037 | El propietario debe actualizar el nombre comercial (máximo 120 caracteres), eslogan (160), descripción (500), dirección (200), localidad (100), ciudad (100) y departamento (100) de su tienda. |
| RF-038 | El propietario debe consultar y actualizar la ubicación de su tienda con coordenadas válidas. |
| RF-039 | El propietario debe cargar y reemplazar logo y banner; se admiten JPG, PNG y WebP, hasta 5 MB y 20 millones de píxeles por imagen, y el sistema debe normalizarlos antes de guardarlos. |
| RF-040 | El propietario debe configurar los siete días de horario, indicando cierre o apertura/cierre válidos, y si los horarios son aproximados. |

## RF-041–RF-042. Validación y archivos

| ID | Requisito funcional |
|---|---|
| RF-041 | El sistema debe validar entradas en frontend y backend y mostrar errores comprensibles cuando una solicitud no cumpla las reglas del formulario o del negocio. |
| RF-042 | Los comprobantes de pago deben admitir JPG, PNG o WebP, tener un máximo de 5 MB y 20 millones de píxeles, normalizarse y almacenarse en ubicación privada. |
