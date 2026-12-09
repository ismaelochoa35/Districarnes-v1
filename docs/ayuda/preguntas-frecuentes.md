# Preguntas frecuentes — Districarnes IMO

**Versión del software:** 1.1.0

---

## Clientes

**¿Necesito crear una cuenta para hacer un pedido?**  
No. Los clientes hacen pedidos sin cuenta. Solo necesitas un correo para recibir la confirmación y el código de seguimiento.

**¿Cómo recupero mis pedidos anteriores desde otro dispositivo?**  
En la página principal haz clic en **"Mis pedidos"**, ingresa tu correo y recibirás un código de un solo uso para ver tu historial.

**¿Puedo hacer pedidos en varias carnicerías al mismo tiempo?**  
No. El carrito es por tienda. Si agregas productos de otra tienda, se te pedirá confirmar si quieres reemplazar el carrito actual.

**¿Cómo sé si mi pedido fue confirmado?**  
Recibirás un correo cada vez que el estado de tu pedido cambie. También puedes consultar el estado en tiempo real con el enlace de seguimiento.

**¿Puedo modificar un pedido después de enviarlo?**  
No. Una vez enviado, el pedido no se puede modificar. Si necesitas cambios, cancela el pedido (si aún está en estado Recibido o Confirmado y no ha sido pagado) y crea uno nuevo.

**¿Cómo pago mi pedido?**  
El pago se coordina directamente con la carnicería. No se procesa pago en línea. La carnicería registra el pago cuando lo recibe.

---

## Propietarios de carnicerías

**¿Cuánto cuesta usar Districarnes IMO?**  
El registro y uso de la plataforma es gratuito durante la etapa inicial.

**¿Puedo tener varios administradores en mi tienda?**  
Sí. Desde el panel puedes invitar a otros administradores con diferentes roles: propietario, administrador o cajero.

**¿Qué pasa con el inventario cuando se confirma un pedido?**  
El stock se descuenta automáticamente al confirmar el pedido y se devuelve si el pedido es cancelado antes de ser pagado.

**¿Puedo pausar mi tienda temporalmente?**  
Actualmente no hay una función de pausa. Puedes desactivar los productos para que no aparezcan en el catálogo público.

**¿Los pedidos pagados se pueden cancelar?**  
No. Una vez registrado el pago, el pedido no se puede cancelar desde la plataforma. Coordina la devolución directamente con el cliente.

**¿Cómo configuro mis horarios de atención?**  
En el panel ve a **"Mi tienda"** → **"Horarios"**. Puedes configurar horarios por día de la semana.

**Olvidé mi contraseña, ¿qué hago?**  
En la pantalla de login haz clic en **"¿Olvidaste tu contraseña?"**, ingresa tu correo y recibirás un código para restablecerla.

---

## Técnicas

**¿Por qué el sitio tarda en cargar la primera vez?**  
El servicio corre en el plan gratuito de Render, que suspende el backend tras 15 minutos de inactividad. El primer acceso puede tardar hasta 30 segundos mientras se reactiva.

**¿Mis datos están seguros?**  
Sí. Las contraseñas se almacenan con hash PBKDF2-SHA256. Las sesiones usan cookies HttpOnly. La conexión a la base de datos usa TLS. Los soportes de pago son privados y solo accesibles con el código de seguimiento del pedido.

**¿Dónde reporto una falla?**  
En [GitHub Issues](https://github.com/ismaelochoa35/Districarnes-v1/issues) usando el formulario de reporte de falla, o escribe a ismaelochoagonzalez@gmail.com.
