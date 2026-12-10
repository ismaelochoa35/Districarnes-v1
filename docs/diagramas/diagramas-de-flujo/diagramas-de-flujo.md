# Diagramas de flujo de Districarnes IMO

Los siguientes flujos cubren las tareas principales de clientes y propietarios según la interfaz y las reglas actuales del backend.

## 1. Explorar el directorio y abrir una carnicería

```mermaid
flowchart TD
    A([Inicio]) --> B[Visitante abre el directorio]
    B --> C[Escribe tienda, barrio, producto o corte]
    C --> D[El sistema carga tiendas activas]
    D --> E{¿Hay resultados?}
    E -- No --> F[Mostrar mensaje sin resultados]
    F --> C
    E -- Sí --> G[Mostrar lista y mapa]
    G --> H{¿Aplica filtros?}
    H -- Sí --> I[Filtrar por abiertas, ubicación u orden]
    I --> J[Actualizar lista y mapa]
    H -- No --> K[Elegir una tarjeta]
    J --> K
    K --> L{¿Qué desea consultar?}
    L -- Horarios --> M[Ver horario semanal y nota de aproximación]
    M --> K
    L -- Catálogo --> N[Abrir página pública de la tienda]
    N --> O[Buscar producto o filtrar categoría]
    O --> P([Fin de exploración])
```
## 2. Crear pedido y confirmar disponibilidad

```mermaid
flowchart TD
    A([Inicio]) --> B[Cliente abre catálogo de tienda activa]
    B --> C[Agrega, modifica o quita productos]
    C --> D[Revisa cantidades y total estimado]
    D --> E[Escribe nombre, correo y nota opcional]
    E --> F[Frontend envía solicitud de pedido]
    F --> G{¿Datos válidos y entre 1 y 50 productos distintos?}
    G -- No --> H[Mostrar errores para corregir]
    H --> C
    G -- Sí --> I{¿Tienda activa y productos disponibles en esa tienda?}
    I -- No --> J[Rechazar; informar tienda o producto no disponible]
    J --> C
    I -- Sí --> K{¿Cantidad de cada producto menor o igual al stock?}
    K -- No --> L[Rechazar; informar producto sin stock suficiente]
    L --> C
    K -- Sí --> M[Iniciar transacción]
    M --> N[Bloquear y asignar siguiente turno de tienda y fecha]
    N --> O[Guardar pedido Recibido y Pago pendiente]
    O --> P[Guardar detalle con precio y datos del producto]
    P --> Q[Confirmar transacción]
    Q --> R[Enviar confirmación y avisar a propietarios activos]
    R --> S[Devolver turno, código y URL de seguimiento]
    S --> T([Fin])
```

**Importante:** este flujo valida stock, pero no lo descuenta. La reserva se realiza en el flujo de confirmación por el propietario.

## 3. Confirmar pedido y reservar inventario

```mermaid
flowchart TD
    A([Inicio]) --> B[Propietario inicia sesión]
    B --> C[Abre Pedidos y turnos]
    C --> D[Filtra fecha, búsqueda o estado]
    D --> E[Abre el detalle y selecciona Confirmar pedido]
    E --> F[Backend valida sesión, rol y tienda]
    F --> G[Inicia transacción y bloquea pedido]
    G --> H{¿Estado actual es Recibido?}
    H -- No --> I[Rechazar transición]
    I --> Z([Fin])
    H -- Sí --> J[Bloquear detalle y productos]
    J --> K{¿Los productos y el stock siguen disponibles?}
    K -- No --> L[Rollback y mostrar falta de stock]
    L --> Z
    K -- Sí --> M[Descontar cantidades del stock]
    M --> N[Registrar movimientos de reserva]
    N --> O[Actualizar estado a Confirmado]
    O --> P[Registrar cambio en historial]
    P --> Q[Commit]
    Q --> R[Notificar cambio al cliente]
    R --> S[Actualizar tarjeta y resumen del panel]
    S --> Z
```

## 4. Registrar pago y marcar pedido entregado

```mermaid
flowchart TD
    A([Inicio]) --> B[Propietario abre detalle del pedido]
    B --> C{¿Pedido existe y no está cancelado?}
    C -- No --> D[Mostrar error; no registrar pago]
    C -- Sí --> E{¿Pago está pendiente?}
    E -- No --> F[Informar que ya tiene pago]
    E -- Sí --> G[Seleccionar efectivo, tarjeta o transferencia]
    G --> H{¿Adjunta soporte opcional?}
    H -- Sí --> I[Validar formato, tamaño y resolución]
    I --> J{¿Archivo válido?}
    J -- No --> K[Mostrar error y permitir seleccionar otro archivo]
    K --> H
    J -- Sí --> L[Normalizar y guardar en almacenamiento privado]
    H -- No --> M[Continuar sin soporte]
    L --> N[Registrar pago en el pedido]
    M --> N
    N --> O[Confirmar transacción]
    O --> P[Notificar pago al cliente]
    P --> Q{¿El propietario marca el pedido como entregado?}
    Q -- No --> R[Pedido permanece en su estado actual, pagado]
    Q -- Sí --> S[Validar transición y pago registrado]
    S --> T{¿Validación aprobada?}
    T -- No --> U[Rechazar entrega]
    T -- Sí --> V[Actualizar estado a Entregado y registrar historial]
    V --> W[Notificar cambio al cliente]
    R --> X([Fin])
    U --> X
    W --> X
```

La plataforma registra el pago que la carnicería confirma fuera del sistema; no procesa cobros electrónicos.

## 5. Cancelar un pedido y devolver inventario

```mermaid
flowchart TD
    A([Inicio]) --> B[Cliente usa seguimiento o propietario abre el panel]
    B --> C[Solicitar cancelación]
    C --> D{¿Pedido existe y pertenece a la tienda indicada?}
    D -- No --> E[Mostrar pedido no encontrado]
    D -- Sí --> F{¿Pago pendiente?}
    F -- No --> G[Rechazar; gestionar reembolso directamente con la tienda]
    F -- Sí --> H{¿Actor y estado permiten cancelar?}
    H -- Cliente: recibido o confirmado --> I[Exigir motivo de 5 a 300 caracteres]
    H -- Propietario: recibido, confirmado o preparando --> J[Continuar con cancelación desde panel]
    H -- No permitido --> K[Rechazar transición]
    I --> L{¿Motivo válido?}
    L -- No --> I
    L -- Sí --> M[Iniciar transacción y bloquear pedido]
    J --> M
    M --> N{¿Existía una reserva de inventario?}
    N -- Sí --> O[Devolver stock y registrar movimiento de liberación]
    N -- No --> P[No modificar stock]
    O --> Q[Guardar estado Cancelado y motivo]
    P --> Q
    Q --> R[Registrar cambio en historial y confirmar transacción]
    R --> S[Notificar al cliente si tiene correo]
    S --> T([Fin])
    E --> T
    G --> T
    K --> T
```

## 6. Registrar y verificar cuenta del propietario

```mermaid
flowchart TD
    A([Inicio]) --> B[Propietario elige Crear cuenta]
    B --> C[Completa datos de tienda, persona, ubicación y contraseña]
    C --> D[Acepta términos y política de privacidad]
    D --> E{¿Datos completos, ubicación válida y contraseña de 12 caracteres?}
    E -- No --> F[Mostrar validaciones]
    F --> C
    E -- Sí --> G[Escribe correo para recibir código]
    G --> H[Backend valida disponibilidad y guarda registro pendiente]
    H --> I[Enviar código de seis dígitos]
    I --> J[Propietario ingresa código]
    J --> K{¿Código vigente y quedan intentos?}
    K -- No --> L[Informar código inválido o vencido]
    L --> M{¿Puede solicitar reenvío?}
    M -- Sí --> I
    M -- No --> N([Fin sin activar cuenta])
    K -- Sí --> O{¿Código correcto?}
    O -- No --> P[Incrementar intento fallido]
    P --> J
    O -- Sí --> Q[Crear tienda y cuenta activa]
    Q --> R[Eliminar registro pendiente]
    R --> S[Mostrar cuenta creada]
    S --> T[Propietario inicia sesión]
    T --> U([Fin])
```

## 7. Iniciar sesión o recuperar contraseña

```mermaid
flowchart TD
    A([Inicio]) --> B[Propietario abre Ingresar]
    B --> C{¿Recuerda la contraseña?}
    C -- Sí --> D[Ingresa correo y contraseña]
    D --> E{¿Credenciales válidas?}
    E -- No --> F[Mostrar error sin revelar información sensible]
    F --> B
    E -- Sí --> G[Crear sesión y cookie HttpOnly]
    G --> H{¿Debe cambiar contraseña?}
    H -- Sí --> I[Solicitar contraseña actual y nueva de 12 caracteres]
    I --> J{¿Datos válidos y nueva diferente?}
    J -- No --> I
    J -- Sí --> K[Guardar hash y quitar cambio obligatorio]
    H -- No --> L[Abrir panel de carnicería]
    K --> L
    C -- No --> M[Solicitar código de recuperación por correo]
    M --> N[Ingresar código de seis dígitos y nueva contraseña]
    N --> O{¿Código válido y contraseña cumple requisitos?}
    O -- No --> P[Mostrar error y permitir corregir o solicitar nuevo código]
    P --> M
    O -- Sí --> Q[Actualizar contraseña y cerrar códigos temporales]
    Q --> B
    L --> R([Fin])
```

## 8. Recuperar historial del cliente

```mermaid
flowchart TD
    A([Inicio]) --> B[Cliente abre Historial]
    B --> C[Escribe correo y opcionalmente UUID antiguos]
    C --> D[Solicita código de acceso]
    D --> E{¿Hay pedidos asociados o códigos vinculables?}
    E -- No --> F[Responder con mensaje genérico]
    E -- Sí --> G{¿Ya pasó el tiempo mínimo de reenvío?}
    G -- No --> F
    G -- Sí --> H[Generar código aleatorio y guardar su hash]
    H --> I[Enviar código al correo]
    I --> J[Cliente ingresa código de seis dígitos]
    J --> K{¿No venció, no se usó y hay intentos disponibles?}
    K -- No --> L[Informar código no válido o vencido]
    L --> M{¿Puede solicitar uno nuevo?}
    M -- Sí --> D
    M -- No --> N([Fin sin acceso])
    K -- Sí --> O{¿Código coincide?}
    O -- No --> P[Incrementar intento fallido]
    P --> J
    O -- Sí --> Q[Vincular códigos antiguos elegibles al correo]
    Q --> R[Marcar el código como usado]
    R --> S[Devolver pedidos vinculados]
    S --> T[Mostrar historial y seguimiento]
    T --> U([Fin])
    F --> U
```

## 9. Administrar catálogo, perfil y horarios

```mermaid
flowchart TD
    A([Inicio]) --> B[Propietario autenticado abre panel]
    B --> C{¿Qué desea administrar?}
    C -- Productos --> D[Crear o editar nombre, categoría, unidad, precio y stock]
    D --> E{¿Datos del producto válidos?}
    E -- No --> F[Mostrar errores]
    F --> D
    E -- Sí --> G[Guardar producto]
    G --> H[Elegir si queda publicado u oculto]
    H --> I[Refrescar listado público e interno]

    C -- Perfil --> J[Editar nombre, eslogan, descripción y dirección]
    J --> K{¿Datos válidos?}
    K -- No --> L[Mostrar errores]
    L --> J
    K -- Sí --> M[Guardar perfil]
    M --> N{¿Seleccionó logo o banner?}
    N -- No --> O[Mostrar perfil actualizado]
    N -- Sí --> P[Validar formato, tamaño y resolución]
    P --> Q{¿Archivo válido?}
    Q -- No --> R[Mostrar error y permitir seleccionar otra imagen]
    R --> N
    Q -- Sí --> S[Normalizar imagen y guardar en volumen público]
    S --> O

    C -- Ubicación --> T[Permitir geolocalización o ingresar dirección]
    T --> U{¿Coordenadas dentro del rango?}
    U -- No --> V[Mostrar error de ubicación]
    U -- Sí --> W[Guardar coordenadas]

    C -- Horarios --> X[Completar los siete días]
    X --> Y{¿Día cerrado o tiene apertura y cierre válidos?}
    Y -- No --> Z[Mostrar error de horario]
    Z --> X
    Y -- Sí --> AA[Guardar horarios y marca de aproximación]
    AA --> AB[Publicar cambios en directorio]
    I --> AC([Fin])
    O --> AC
    W --> AC
    AB --> AC
```
