# Requisitos no funcionales — Districarnes IMO

**Proyecto:** Districarnes IMO | **Versión del documento:** 1.1.0 | **Sistema de referencia:** 1.0.0 | **Fecha:** 9 de diciembre de 2026

Los requisitos no funcionales establecen atributos de calidad y restricciones generales del sistema. Se consolidaron requisitos similares para evitar contar como requisitos separados detalles que forman parte de una misma cualidad.

| ID | Categoría | Requisito no funcional y criterios verificables |
|---|---|---|
| RNF-001 | Usabilidad y accesibilidad | La interfaz debe ser comprensible y operable en celular, tablet y escritorio. Los campos, botones y ventanas deben tener nombres identificables; los formularios deben comunicar errores, carga, éxito y estados vacíos; las acciones en curso deben indicar que están procesándose. |
| RNF-002 | Rendimiento percibido | La interfaz no debe bloquearse mientras espera la API. Debe informar carga, limitar los listados con paginación y evitar solicitudes repetidas innecesarias durante la búsqueda y el seguimiento. La verificación se realiza observando la interfaz y las solicitudes del navegador. |
| RNF-003 | Confiabilidad y manejo de errores | Ante fallos de base de datos u otros servicios, la API debe devolver errores controlados y el cliente debe recibir mensajes comprensibles sin detalles internos. Las operaciones fallidas deben revertirse; fallos SMTP no deben revertir pedidos o cambios ya confirmados. |
| RNF-004 | Integridad y consistencia | Las operaciones de pedidos, pagos e inventario deben mantener consistencia mediante transacciones y claves foráneas. Los turnos no deben duplicarse para una tienda y fecha, y los cambios de inventario no deben ejecutarse más de una vez por la misma transición. |
| RNF-005 | Protección de credenciales | Las contraseñas deben almacenarse como hash PBKDF2-SHA256 con sal aleatoria; los códigos temporales también deben almacenarse como hash. Ninguna contraseña o código completo debe escribirse en logs. |
| RNF-006 | Autenticación y autorización | Las sesiones deben usar cookies HttpOnly de duración limitada, con atributo Secure en HTTPS. Cada ruta privada debe validar la sesión, el rol y que el usuario solo opere sobre su propia tienda. |
| RNF-007 | Privacidad y minimización | Los datos personales deben usarse para las finalidades informadas. La ubicación del dispositivo solo se solicita con permiso del usuario; las respuestas de recuperación no deben revelar innecesariamente si una cuenta o pedidos existen; los borradores no deben incluir credenciales ni códigos temporales. |
| RNF-008 | Protección de archivos | Los archivos cargados deben validarse por formato, tamaño y resolución, procesarse antes de almacenarse y no confiar en el nombre enviado por el usuario. Los comprobantes deben conservarse fuera de rutas estáticas públicas y solo exponerse mediante el flujo de autorización definido. |
| RNF-009 | Compatibilidad e interoperabilidad | La aplicación debe funcionar en navegadores modernos con soporte para JavaScript y APIs web utilizadas, y frontend/backend deben intercambiar datos mediante contratos JSON consistentes y códigos HTTP apropiados. |
| RNF-010 | Mantenibilidad y verificabilidad | El esquema debe evolucionar mediante migraciones versionadas; las dependencias deben estar declaradas y bloqueadas; los cambios de reglas críticas deben contar con pruebas enfocadas. Las verificaciones configuradas deben ejecutarse y revisarse antes de aceptar una liberación. |
| RNF-011 | Despliegue seguro y configuración | Desarrollo, pruebas y producción deben mantener configuración y credenciales separadas. Producción debe usar HTTPS, CORS limitado a orígenes autorizados y secretos fuera del repositorio. Los servicios deben disponer de healthchecks o comprobaciones de disponibilidad equivalentes. |
| RNF-012 | Respaldo y recuperación | La base de datos y los volúmenes persistentes de medios deben incluirse en una política de respaldo. Antes de liberar cambios se debe definir reversión; periódicamente debe verificarse la restauración y documentarse el resultado. |

## Evidencia para verificar los RNF

| RNF | Evidencia sugerida |
|---|---|
| RNF-001 | Recorrido funcional en celular y escritorio; revisión de etiquetas, mensajes y navegación por teclado. |
| RNF-002 | Grabación o inspección del navegador durante búsquedas, paginación y seguimiento. |
| RNF-003 | Pruebas que simulan indisponibilidad de base de datos o correo y verifican respuesta/rollback. |
| RNF-004 | Pruebas de transacciones, claves foráneas, turnos concurrentes e inventario. |
| RNF-005 | Revisión de esquema y pruebas de autenticación; búsqueda de secretos en logs y repositorio. |
| RNF-006 | Pruebas de sesión inválida y acceso cruzado entre tiendas; inspección de atributos de cookie. |
| RNF-007 | Revisión del aviso de privacidad, permiso de ubicación y datos guardados localmente. |
| RNF-008 | Pruebas de tipo, tamaño, resolución, acceso y almacenamiento de imágenes. |
| RNF-009 | Pruebas de interfaz en los navegadores objetivo e inspección de respuestas API. |
| RNF-010 | Ejecución de pruebas, build y migraciones del pipeline. |
| RNF-011 | Inspección de configuración del proveedor, HTTPS, CORS, variables y healthchecks. |
| RNF-012 | Registro de respaldo y evidencia de restauración en ambiente separado. |
