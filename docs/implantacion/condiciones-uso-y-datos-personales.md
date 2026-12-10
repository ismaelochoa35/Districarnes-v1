# Condiciones de uso y tratamiento de datos personales

**Proyecto:** Districarnes IMO
**Versión:** 1.0
**Fecha:** 2026-12-09

**Estado:** Revisado y aprobado por el responsable del proyecto para esta entrega. No constituye dictamen jurídico.

Este documento establece las reglas mínimas aplicables al tratamiento de datos en el sistema. La aprobación registrada corresponde a una revisión operativa del responsable del proyecto; cualquier operación comercial debe validar además las obligaciones legales y administrativas que le apliquen.

## 1. Finalidad

Los datos se usan para:

- Registrar cuentas de propietarios y carnicerías.
- Crear pedidos y mostrar su estado.
- Enviar códigos de verificación y recuperar el historial.
- Registrar pagos y comprobantes.
- Mostrar horarios y ubicaciones públicas de tiendas.
- Mejorar la calidad del servicio y atender incidencias.

No se debe usar el correo electrónico de un cliente para publicidad sin una autorización independiente y verificable.

## 2. Datos tratados

| Categoría | Ejemplos | Finalidad | Base técnica |
|---|---|---|---|
| Datos de cuenta | Correo, nombre de administrador, contraseñas cifradas | Inicio de sesión y administración | Base de datos |
| Datos de tienda | Nombre, dirección, teléfono, ubicación, horarios | Catálogo y atención pública | Base de datos y archivos |
| Datos de pedido | Nombre del cliente, correo, turno, estado, motivo de cancelación | Seguimiento y atención | Base de datos |
| Comprobantes | Imágenes de soporte de pago | Verificar el pago registrado | Volumen privado |
| Códigos de acceso | Hash temporal de código, expiración e intentos | Verificar y vincular historial | Base de datos |
| Datos técnicos | Cookies de sesión, registros de errores | Seguridad y operación | Servidor y navegador |

## 3. Principios

- **Minimización:** solicitar únicamente datos necesarios para cada proceso.
- **Finalidad:** no reutilizar datos para fines no informados.
- **Integridad:** mantener claves, estados y relaciones consistentes.
- **Confidencialidad:** proteger contraseñas, sesiones y comprobantes.
- **Trazabilidad:** registrar cambios relevantes de pedido y acceso administrativo.
- **Retención:** eliminar o anonimizar datos cuando finalice su finalidad.

## 4. Seguridad

- Las contraseñas deben almacenarse como hashes seguros, nunca en texto plano.
- Las sesiones deben usar cookies seguras en HTTPS mediante `COOKIE_SECURE=true`.
- Los comprobantes de pago se almacenan en un volumen privado.
- Los archivos `.env` no se guardan en Git.
- Las claves SMTP y de base de datos deben cambiarse para producción.
- CORS debe limitarse a los dominios autorizados.
- Los códigos de acceso deben vencer, tener límite de intentos y ser de un solo uso.
- Los respaldos deben cifrarse y restringirse a personal autorizado.

## 5. Derechos de las personas

El responsable debe atender solicitudes de:

- Acceso a los datos.
- Corrección de datos incorrectos.
- Eliminación cuando proceda.
- Revocación del correo de notificaciones.
- Información sobre conservación y tratamiento.

La eliminación de datos puede requerir conservar información mínima para obligaciones contables o auditoría.

## 6. Responsabilidades

| Rol | Responsabilidad |
|---|---|
| Responsable del proyecto | Definir finalidad, retención y atención de derechos |
| Administrador técnico | Configurar seguridad, respaldos y permisos |
| Propietario de la carnicería | Validar datos de pedido y atender solicitudes |
| Cliente | Entregar datos veraces y proteger sus códigos |
| Equipo de desarrollo | Minimizar datos, registrar cambios y corregir incidencias |

## 7. Conservación sugerida

| Recurso | Retención sugerida | Acción al vencer |
|---|---|---|
| Cuenta activa | Mientras exista la cuenta | Solicitar eliminación o anonimización |
| Pedidos | Según obligación administrativa aplicable | Archivar o anonimizar |
| Comprobantes | Mientras exista una necesidad verificable | Eliminar o restringir |
| Códigos de acceso | 10 minutos o menor | Invalidar y registrar uso |
| Respaldos | Máximo 30 días diario y 3 meses mensual | Rotación segura |
| Logs técnicos | 30 a 90 días | Eliminación o anonimización |

Los valores anteriores son una propuesta técnica y deben ajustarse a la normativa colombiana aplicable y a la decisión del responsable del proyecto.

## 8. Aviso al usuario

Antes de aceptar el pedido, registro o recuperación de historial, la interfaz debe mostrar:

- Qué datos solicita.
- Para qué se usan.
- Qué correo recibirá.
- Cómo cancelar o solicitar la eliminación.
- Que los datos se usan para operar el pedido y atender el historial.

Las contraseñas y códigos no deben mostrarse en capturas ni registros.

## 9. Constancia de revisión responsable

Este borrador no constituye aprobación legal ni reemplaza la revisión del responsable del tratamiento. Completar antes de declarar cerrado este requisito:

| Dato de revisión | Registro |
|---|---|
| Nombre y cargo de la persona responsable | Ismael Segundo Ochoa Gonzales — responsable del proyecto (identidad indicada el 2026-12-09) |
| Fecha de revisión del documento | 2026-12-09 |
| Decisión (aprobado / requiere ajustes) | Aprobado por el responsable del proyecto |
| Observaciones o ajustes solicitados | Ninguna, según confirmación del responsable |

Esta aprobación registra la revisión operativa del responsable del proyecto; no constituye un dictamen jurídico.
