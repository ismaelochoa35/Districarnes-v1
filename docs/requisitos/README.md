# Requisitos del sistema — Districarnes IMO

**Proyecto:** Districarnes IMO | **Versión del documento:** 1.1.0 | **Sistema de referencia:** 1.0.0 | **Fecha:** 9 de diciembre de 2026

Esta carpeta reúne los tres artefactos de requisitos del proyecto, separados por tipo y conectados mediante identificadores estables. Las historias referencian RF y RNF; la matriz de trazabilidad relaciona cada historia con los requisitos que la soportan.

## Documentos

- [Historias de usuario (HUS)](hus/historias-usuario.md)
- [Requisitos funcionales (RF)](rf/requisitos-funcionales.md)
- [Requisitos no funcionales (RNF)](rnf/requisitos-no-funcionales.md)

---

## Contexto general

**Proyecto:** Districarnes IMO | **Versión del documento:** 1.1.0 | **Sistema de referencia:** 1.0.0 | **Fecha:** 9 de diciembre de 2026

---

## 1. Propósito

Este documento describe las necesidades funcionales y no funcionales del sistema Districarnes IMO. Las historias representan la intención del usuario, los requisitos funcionales descomponen la conducta esperada y los requisitos no funcionales establecen las cualidades y restricciones que deben cumplirse.

Los identificadores se mantienen estables para trazabilidad:

- **HU:** Historia de Usuario.
- **RF:** Requisito Funcional.
- **RNF:** Requisito No Funcional.

Cada historia incluye actores, descripción, aceptación, reglas relacionadas y prioridades. Cuando un requisito tiene varios comportamientos, se documenta en una lista granular.

## 2. Actores

| Actor | Descripción |
|---|---|
| Visitante | Persona que consulta el directorio y los catálogos sin iniciar sesión. |
| Cliente | Persona que crea pedidos, consulta su estado o recupera su historial. |
| Propietario | Usuario autorizado que administra su tienda y sus pedidos. |
| Sistema | Servicios backend, base de datos, correo y procesos automatizados. |
| Administrador técnico | Persona responsable de despliegue, respaldos y operación. |

## 3. Convención de prioridad

- **Must:** indispensable para la operación.
- **Should:** importante, pero puede tener una alternativa temporal.
- **Could:** mejora deseable que no bloquea la entrega principal.

---

## 4. Épicas

| Épica | Alcance |
|---|---|
| E1. Directorio público | Inicio, búsqueda, ubicación, mapa, horarios y tiendas. |
| E2. Catálogo público | Productos, categorías, imágenes y disponibilidad. |
| E3. Pedidos del cliente | Carrito, checkout, turno, seguimiento y cancelación. |
| E4. Historial del cliente | Códigos locales, correo, verificación y vinculación entre dispositivos. |
| E5. Acceso de propietarios | Registro, verificación, login, recuperación y cambio de clave. |
| E6. Gestión de pedidos | Estados, pagos, soportes, filtros y notificaciones. |
| E7. Gestión comercial | Productos, inventario, stock y disponibilidad. |
| E8. Perfil de tienda | Logo, banner, descripción, dirección, ubicación y horarios. |
| E9. Seguridad y privacidad | Sesiones, datos sensibles, archivos privados y permisos. |
| E10. Calidad y operación | Pruebas, respaldo, despliegue y manejo de errores. |

---

## 8. Reglas de negocio consolidadas

| ID | Regla |
|---|---|
| RN-001 | Un pedido pertenece a una única tienda activa. |
| RN-002 | Un pedido tiene un turno por tienda y fecha. |
| RN-003 | Un pedido comienza recibido y con pago pendiente. |
| RN-004 | Confirmar descuenta inventario; cancelar confirmado o en preparación devuelve inventario. |
| RN-005 | El cliente solo puede cancelar recibido o confirmado con pago pendiente. |
| RN-006 | Entregar exige que el pedido esté pagado. |
| RN-007 | Un pedido pagado no puede cancelarse directamente por el propietario o cliente sin gestión de reembolso. |
| RN-008 | Cancelado es terminal; entregado es terminal. |
| RN-009 | Los estados válidos son recibido, confirmado, preparando, entregado y cancelado. |
| RN-010 | El precio final puede variar según el peso al preparar. |
| RN-011 | Un pedido no puede repetir el mismo producto dentro de sus líneas. |
| RN-012 | La recuperación solo vincula pedidos sin correo o asociados al correo solicitado. |
| RN-013 | Los códigos temporales vencen a diez minutos y tienen cinco intentos. |
| RN-014 | Los archivos de comprobante solo admiten JPG, PNG o WebP y máximo 5 MB. |
| RN-015 | Las tiendas públicas deben estar activas. |
| RN-016 | El propietario solo puede gestionar su propia tienda y sus pedidos. |
| RN-017 | Los cambios de estado deben conservar evidencia en historial. |
| RN-018 | Los errores de correo no deben hacer que falle la operación principal. |

---

## 9. Matriz de trazabilidad

| Historias | Requisitos funcionales | Requisitos no funcionales | Evidencia relacionada |
|---|---|---|---|
| HU-001 | RF-001 | RNF-001 | Build y recorrido de inicio |
| HU-002–HU-003 | RF-002–RF-004 | RNF-001–RNF-002 | `test_catalog.py` |
| HU-004–HU-007 | RF-005–RF-008 | RNF-001, RNF-007 | `test_catalog.py` |
| HU-008–HU-010 | RF-009–RF-011 | RNF-001, RNF-009 | `test_catalog.py` |
| HU-011–HU-014 | RF-012–RF-015, RF-017, RF-019 | RNF-002–RNF-004 | `test_orders.py` |
| HU-015 | RF-016, RF-032 | RNF-003 | Pruebas de notificación |
| HU-016 | RF-018, RF-036 | RNF-003–RNF-004 | `test_orders.py`, `test_merchant.py` |
| HU-017, HU-032 | RF-031, RF-042 | RNF-008 | `test_orders.py`, `test_merchant.py` |
| HU-018–HU-022 | RF-020–RF-022 | RNF-005, RNF-007 | `test_customer.py` |
| HU-023–HU-028 | RF-023–RF-027 | RNF-005–RNF-007 | `test_merchant.py` |
| HU-029–HU-033 | RF-016, RF-028–RF-032 | RNF-002–RNF-004 | `test_merchant.py`, `test_orders.py` |
| HU-034–HU-037 | RF-033–RF-036 | RNF-001, RNF-004 | `test_merchant.py`, `test_orders.py` |
| HU-038–HU-041 | RF-037–RF-040 | RNF-001, RNF-004, RNF-007–RNF-008 | `test_merchant.py`, `test_catalog.py` |
| Operación general | RF-041–RF-042 | RNF-009–RNF-012 | CI, despliegue, respaldo |

---

## 10. Criterios generales de aceptación del sistema

El producto se considera aceptado funcionalmente cuando:

1. Un visitante puede explorar, buscar, filtrar y abrir una tienda.
2. Un visitante puede consultar horarios y catálogo.
3. Un cliente puede crear, seguir y cancelar un pedido elegible.
4. El cliente puede recuperar el historial por correo o códigos antiguos.
5. Un propietario puede crear una cuenta, verificarla e iniciar sesión.
6. El propietario puede administrar pedidos, pagos, catálogo, perfil, ubicación y horarios.
7. Las transiciones de estado respetan las reglas de pago e inventario.
8. Los datos sensibles no quedan expuestos en URLs, logs o capturas.
9. Las operaciones críticas pasan pruebas unitarias o de integración.
10. El despliegue público y los respaldos cuentan con evidencia real.

## 11. Fuera de alcance del cierre actual

- Pago electrónico en línea.
- Aplicación móvil nativa.
- Chat en tiempo real.
- Evaluación de calificaciones o reseñas.
- Gestión multiusuario avanzada dentro de una misma tienda.
- Aplicación IoT.
- Reportería contable avanzada.
- Análisis de ventas con inteligencia artificial.
- Integración pública con redes sociales.

## 12. Criterios de prueba sugeridos

| Grupo | Prueba mínima |
|---|---|
| Catálogo | Buscar, filtrar, ordenar y abrir tienda. |
| Pedidos | Crear, seguir, cancelar y consultar soporte. |
| Inventario | Confirmar descuento y cancelar devolución. |
| Historial | Solicitar código, validar código y vincular códigos antiguos. |
| Propietarios | Registrar, verificar, ingresar y recuperar contraseña. |
| Catálogo interno | Crear, editar, ocultar y buscar producto. |
| Perfil | Cambiar datos, imágenes, ubicación y horarios. |
| Seguridad | Acceso cruzado, sesión inválida y archivo privado. |
| Despliegue | Healthcheck, migraciones, correo y restauración. |
