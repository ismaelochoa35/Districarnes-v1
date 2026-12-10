# Diagramas de secuencia

Los diagramas muestran las interacciones principales entre las interfaces React, la API FastAPI, MySQL y los servicios externos. Las rutas se expresan con el prefijo `/api/v1`.

## 1. Crear un pedido

```mermaid
sequenceDiagram
    actor Cliente
    participant Web as Frontend React
    participant API as FastAPI
    participant DB as MySQL
    participant Correo as Servicio SMTP

    Cliente->>Web: Completa carrito, nombre y correo
    Web->>API: POST /stores/{slug}/orders
    API->>DB: Inicia transacción
    API->>DB: Busca tienda activa
    API->>DB: Bloquea turno diario (FOR UPDATE)
    API->>DB: Consulta productos activos y stock
    alt Tienda, productos o cantidades no válidos
        API->>DB: Rollback
        API-->>Web: Error de validación o disponibilidad
        Web-->>Cliente: Mostrar error y permitir corregir
    else Datos válidos
        API->>DB: Incrementa turno
        API->>DB: Inserta pedido Recibido y detalle
        Note over API,DB: El stock todavía no se descuenta
        API->>DB: Commit
        API->>Correo: Envía confirmación y enlace de seguimiento
        Correo-->>API: Resultado o advertencia de envío
        API-->>Web: Turno, código, detalle y avisos
        Web-->>Cliente: Muestra el pedido y su seguimiento
    end
```
## 2. Confirmar el pedido y reservar stock

```mermaid
sequenceDiagram
    actor Propietario
    participant Web as Panel de carnicería
    participant API as FastAPI
    participant DB as MySQL
    participant Correo as Servicio SMTP

    Propietario->>Web: Selecciona Confirmar pedido
    Web->>API: PATCH /merchant/orders/{id}
    API->>API: Valida sesión, rol y tienda
    API->>DB: Inicia transacción
    API->>DB: Bloquea pedido y verifica estado
    API->>DB: Bloquea líneas e inventario (FOR UPDATE)
    alt Stock insuficiente o transición no permitida
        API->>DB: Rollback
        API-->>Web: Error; pedido sin confirmar
        Web-->>Propietario: Mostrar motivo
    else Puede confirmar
        API->>DB: Descuenta stock y registra movimiento
        API->>DB: Actualiza estado a Confirmado
        API->>DB: Inserta historial del estado
        API->>DB: Commit
        API->>Correo: Notifica el cambio al cliente
        Correo-->>API: Resultado o advertencia de envío
        API-->>Web: Pedido actualizado y avisos
        Web-->>Propietario: Muestra confirmación
    end
```

## 3. Recuperar historial del cliente

```mermaid
sequenceDiagram
    actor Cliente
    participant Web as Frontend
    participant API as FastAPI
    participant DB as MySQL
    participant Correo as Servicio SMTP

    Cliente->>Web: Ingresa correo y opcionalmente UUID antiguos
    Web->>API: POST /customer/orders/access-code
    API->>DB: Busca pedidos del correo o UUID vinculables
    alt No encuentra pedidos o no puede reenviar
        API-->>Web: Respuesta genérica
    else Encuentra pedidos y permite reenvío
        API->>API: Genera código aleatorio de seis dígitos
        API->>API: Calcula hash del código
        API->>DB: Guarda hash, expiración e intentos
        API->>Correo: Envía código al correo
        Correo-->>API: Resultado del envío
        API-->>Web: Respuesta genérica
    end
    Cliente->>Web: Escribe el código recibido
    Web->>API: POST /customer/orders/verify-code
    API->>DB: Bloquea registro y consulta uso, expiración e intentos
    alt Código inválido, vencido o agotado
        API->>DB: Registra intento fallido si corresponde
        API-->>Web: Código inválido o vencido
    else Código válido
        API->>DB: Vincula UUID elegibles al correo
        API->>DB: Marca código como usado
        API->>DB: Consulta pedidos asociados
        API-->>Web: Lista de pedidos recuperados
        Web-->>Cliente: Muestra historial y seguimiento
    end
```

## 4. Cancelar un pedido desde seguimiento

```mermaid
sequenceDiagram
    actor Cliente
    participant Web as Seguimiento público
    participant API as FastAPI
    participant DB as MySQL
    participant Inventario as Servicio de inventario
    participant Correo as Servicio SMTP

    Cliente->>Web: Elige cancelar y escribe motivo
    Web->>API: POST /stores/{slug}/orders/{tracking_code}/cancel
    API->>API: Valida formato y longitud del motivo
    API->>DB: Inicia transacción y bloquea pedido
    API->>DB: Comprueba tienda, pago y estado
    alt No existe, ya está pagado o no permite cancelación
        API->>DB: Rollback
        API-->>Web: 404 o 409 con motivo
        Web-->>Cliente: Explica que no se pudo cancelar
    else Pedido recibido
        API->>DB: Actualiza estado y motivo de cancelación
        API->>DB: Guarda historial
        API->>DB: Commit
        API->>Correo: Notifica cancelación
        API-->>Web: Estado cancelado
        Web-->>Cliente: Muestra confirmación
    else Pedido confirmado y pago pendiente
        API->>Inventario: Libera stock reservado dentro de la transacción
        Inventario->>DB: Actualiza stock y registra movimiento
        API->>DB: Actualiza estado y motivo de cancelación
        API->>DB: Guarda historial
        API->>DB: Commit
        API->>Correo: Notifica cancelación
        API-->>Web: Estado cancelado
        Web-->>Cliente: Muestra confirmación
    end
```

## 5. Registrar pago y marcar como entregado

```mermaid
sequenceDiagram
    actor Propietario
    participant Web as Panel de carnicería
    participant API as FastAPI
    participant DB as MySQL
    participant Archivos as Almacenamiento privado
    participant Correo as Servicio SMTP

    Propietario->>Web: Selecciona método y opcionalmente soporte
    Web->>API: POST /merchant/orders/{id}/payment (multipart)
    API->>API: Valida sesión y método: efectivo, tarjeta o transferencia
    opt Se adjunta imagen de soporte
        API->>API: Valida, normaliza y limita imagen
        API->>Archivos: Guarda soporte privado
        Archivos-->>API: Nombre de archivo
    end
    API->>DB: Inicia transacción y bloquea pedido de su tienda
    alt Pedido no existe, está cancelado o ya pagado
        API->>DB: Rollback
        API->>Archivos: Elimina soporte recién guardado si aplica
        API-->>Web: Error explícito
        Web-->>Propietario: Muestra error
    else Puede registrar pago
        API->>DB: Guarda pagado, método y referencia de soporte
        API->>DB: Commit
        API->>Correo: Notifica actualización de pago al cliente
        API-->>Web: Devuelve pago y URL de soporte, si existe
        Web-->>Propietario: Muestra pago registrado
    end
    Propietario->>Web: Cuando termina preparación, marca Entregado
    Web->>API: PATCH /merchant/orders/{id} con estado entregado
    API->>DB: Bloquea pedido y valida pago y transición
    alt Pago pendiente o transición inválida
        API->>DB: Rollback
        API-->>Web: Rechaza el cambio
    else Pago registrado y transición permitida
        API->>DB: Actualiza estado e inserta historial
        API->>DB: Commit
        API->>Correo: Notifica entrega
        API-->>Web: Devuelve pedido actualizado
        Web-->>Propietario: Muestra estado Entregado
    end
```

El sistema registra pagos que la tienda confirma en el punto de venta; no procesa transacciones electrónicas.

## 6. Registrar cuenta del propietario y abrir sesión

```mermaid
sequenceDiagram
    actor Propietario
    participant Web as Portal de carnicería
    participant API as FastAPI
    participant DB as MySQL
    participant Correo as Servicio SMTP

    Propietario->>Web: Completa datos y envía registro
    Web->>API: POST /merchant/auth/register
    API->>DB: Verifica que el correo no tenga cuenta ni registro pendiente
    API->>API: Genera código y hashes de clave y código
    API->>DB: Guarda registro pendiente y vencimiento
    API->>DB: Commit
    API->>Correo: Envía código de verificación
    API-->>Web: 202; código enviado
    Propietario->>Web: Ingresa código recibido
    Web->>API: POST /merchant/auth/verify-email
    API->>DB: Bloquea registro y valida hash, vigencia e intentos
    alt Código incorrecto, vencido o intentos agotados
        API->>DB: Actualiza intentos cuando corresponda
        API-->>Web: Rechaza verificación
        opt Propietario solicita reenvío después del intervalo
            Web->>API: POST /merchant/auth/resend-code
            API->>DB: Actualiza hash, vencimiento e intentos
            API->>Correo: Envía nuevo código
            API-->>Web: Confirma reenvío
        end
    else Código válido
        API->>DB: Crea tienda y administrador
        API->>DB: Elimina registro pendiente y confirma
        API-->>Web: Registro verificado
        Propietario->>Web: Ingresa correo y contraseña
        Web->>API: POST /merchant/auth/login
        API->>DB: Verifica cuenta activa y hash de contraseña
        API->>DB: Crea sesión con token almacenado como hash
        API-->>Web: Identidad y cookie de sesión HttpOnly
        Web->>API: GET /merchant/auth/me
        API->>DB: Valida sesión y carga identidad de tienda
        API-->>Web: Perfil autenticado
        Web-->>Propietario: Abre panel
    end
```

## 7. Administrar catálogo, perfil y horarios

```mermaid
sequenceDiagram
    actor Propietario
    participant Web as Panel de carnicería
    participant API as FastAPI
    participant DB as MySQL
    participant Archivos as Almacenamiento de imágenes

    Propietario->>Web: Crea o edita producto
    Web->>API: POST o PUT /merchant/products
    API->>API: Valida sesión, tienda y datos del producto
    API->>DB: Inserta o actualiza solo producto de esa tienda
    DB-->>API: Producto guardado
    API-->>Web: Producto actualizado
    Web-->>Propietario: Refresca catálogo del panel

    Propietario->>Web: Edita perfil, dirección o coordenadas
    Web->>API: PUT /merchant/store/profile o PATCH /merchant/store/location
    API->>API: Valida sesión y campos permitidos
    API->>DB: Actualiza datos de la tienda propia
    DB-->>API: Datos guardados
    API-->>Web: Perfil actualizado

    opt Cambia logo o banner
        Propietario->>Web: Selecciona imagen
        Web->>API: POST /merchant/store/logo o /merchant/store/banner
        API->>API: Valida y normaliza imagen
        API->>Archivos: Guarda imagen de tienda
        Archivos-->>API: Ruta pública
        API->>DB: Actualiza referencia de imagen
        API-->>Web: Devuelve URL actualizada
    end

    Propietario->>Web: Consulta o cambia los siete días de horario
    Web->>API: GET /merchant/store/hours
    API->>DB: Consulta horarios de tienda
    DB-->>API: Horarios configurados
    API-->>Web: Horarios semanales
    Web-->>Propietario: Presenta formulario
    Propietario->>Web: Guarda horarios y marca aproximación si aplica
    Web->>API: PUT /merchant/store/hours
    API->>API: Valida días, horas e intervalos
    API->>DB: Actualiza horarios de la tienda
    API-->>Web: Horarios guardados
    Web-->>Propietario: Muestra confirmación
```

## 8. Solicitar y cambiar contraseña

```mermaid
sequenceDiagram
    actor Propietario
    participant Web as Portal de carnicería
    participant API as FastAPI
    participant DB as MySQL
    participant Correo as Servicio SMTP

    Propietario->>Web: Solicita recuperación con su correo
    Web->>API: POST /merchant/auth/forgot-password
    API->>DB: Busca cuenta y prepara código de recuperación
    API->>Correo: Envía código si aplica
    API-->>Web: Respuesta que no revela si el correo existe
    Propietario->>Web: Envía código y contraseña nueva
    Web->>API: POST /merchant/auth/reset-password
    API->>DB: Verifica código, límites y vencimiento
    alt Código inválido o expirado
        API-->>Web: Rechaza cambio
    else Código válido y contraseña cumple política
        API->>DB: Actualiza hash de contraseña
        API->>DB: Invalida código y sesiones anteriores
        API-->>Web: Confirma cambio
        Web-->>Propietario: Solicita iniciar sesión nuevamente
    end
```
