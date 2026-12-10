# Diagramas de clases del dominio

Los diagramas separan el dominio comercial del acceso y la trazabilidad. Los nombres se presentan en español funcional; los atributos corresponden a las entidades persistidas principales.

## 1. Tiendas, catálogo y pedidos

```mermaid
classDiagram
    class Tienda {
        +int id
        +string nombre
        +string slug
        +string eslogan
        +string descripcion
        +string direccion
        +string localidad
        +string ciudad
        +string departamento
        +decimal latitud
        +decimal longitud
        +string logoUrl
        +string bannerUrl
        +bool horariosAproximados
        +string estado
    }

    class Administrador {
        +int id
        +int tiendaId
        +string nombre
        +string email
        +string passwordHash
        +string rol
        +bool activo
        +bool cambioClaveRequerido
    }

    class HorarioTienda {
        +int tiendaId
        +int diaSemana
        +time horaApertura
        +time horaCierre
        +bool cerrado
    }

    class Categoria {
        +int id
        +string nombre
    }

    class Producto {
        +int id
        +int tiendaId
        +int categoriaId
        +string nombre
        +string tipoCorte
        +string unidadMedida
        +decimal precio
        +decimal stock
        +string imagenUrl
        +bool activo
    }

    class TurnoDiario {
        +int tiendaId
        +date fecha
        +int ultimoNumero
    }

    class Pedido {
        +long id
        +string codigoPublico
        +int tiendaId
        +date fechaTurno
        +string numeroTurno
        +string clienteNombre
        +string clienteCorreo
        +string notasCliente
        +string estado
        +string estadoPago
        +string metodoPago
        +string comprobantePago
        +decimal subtotalEstimado
        +decimal totalFinal
        +string motivoCancelacion
        +datetime fechaCreacion
    }

    class DetallePedido {
        +long id
        +long pedidoId
        +int productoId
        +string nombreProducto
        +string categoriaNombre
        +string tipoCorte
        +string unidadMedida
        +decimal cantidadSolicitada
        +decimal cantidadPreparada
        +decimal precioUnitario
        +decimal subtotalEstimado
        +decimal subtotalFinal
    }

    Tienda "1" --> "0..*" Administrador : tiene propietarios y personal
    Tienda "1" *-- "0..7" HorarioTienda : define horarios
    Tienda "1" --> "0..*" Producto : publica
    Categoria "1" --> "0..*" Producto : clasifica
    Tienda "1" --> "0..*" Pedido : recibe
    Tienda "1" *-- "0..*" TurnoDiario : numera por fecha
    Pedido "1" *-- "1..*" DetallePedido : contiene
    Producto "0..1" --> "0..*" DetallePedido : producto de origen
```

## 2. Inventario, pagos e historial del pedido

```mermaid
classDiagram
    class Tienda {
        +int id
        +string nombre
        +string slug
    }

    class Administrador {
        +int id
        +int tiendaId
        +string nombre
        +string rol
    }

    class Producto {
        +int id
        +int tiendaId
        +string nombre
        +decimal stock
    }

    class Pedido {
        +long id
        +int tiendaId
        +string estado
        +string estadoPago
        +string metodoPago
        +string comprobantePago
        +string motivoCancelacion
    }

    class DetallePedido {
        +long id
        +long pedidoId
        +int productoId
        +decimal cantidadSolicitada
        +decimal precioUnitario
    }

    class MovimientoInventario {
        +long id
        +int tiendaId
        +int productoId
        +long pedidoId
        +int administradorId
        +string tipo
        +decimal cantidad
        +decimal stockAnterior
        +decimal stockNuevo
        +string nota
        +datetime fechaCreacion
    }

    class HistorialPedido {
        +long id
        +long pedidoId
        +int administradorId
        +string estadoAnterior
        +string estadoNuevo
        +string comentario
        +datetime fechaCreacion
    }

    class Notificacion {
        +long id
        +int tiendaId
        +int administradorId
        +long pedidoId
        +string tipo
        +string titulo
        +string mensaje
        +datetime leidaEn
        +datetime fechaCreacion
    }

    Tienda "1" --> "0..*" Pedido : recibe
    Tienda "1" --> "0..*" MovimientoInventario : registra
    Tienda "1" --> "0..*" Notificacion : agrupa
    Pedido "1" *-- "1..*" DetallePedido : incluye
    Pedido "1" --> "0..*" MovimientoInventario : causa reserva o liberacion
    Pedido "1" *-- "0..*" HistorialPedido : registra cambios
    Pedido "0..1" --> "0..*" Notificacion : genera
    Producto "1" --> "0..*" DetallePedido : referencia opcional
    Producto "1" --> "0..*" MovimientoInventario : recibe movimientos
    Administrador "0..1" --> "0..*" MovimientoInventario : realiza
    Administrador "0..1" --> "0..*" HistorialPedido : modifica
    Administrador "0..1" --> "0..*" Notificacion : recibe
```

## 3. Cuentas, sesiones y recuperación del historial

```mermaid
classDiagram
    class Tienda {
        +int id
        +string slug
        +string nombre
    }

    class Administrador {
        +int id
        +int tiendaId
        +string email
        +string passwordHash
        +string rol
        +bool activo
        +bool cambioClaveRequerido
    }

    class SesionAdministrador {
        +long id
        +int administradorId
        +string tokenHash
        +datetime expiraEn
        +datetime fechaCreacion
    }

    class RegistroPropietarioPendiente {
        +long id
        +string nombreTienda
        +string nombrePropietario
        +string correo
        +string passwordHash
        +string codigoHash
        +int intentosFallidos
        +datetime expiraEn
        +datetime reenviarDespues
    }

    class CodigoAccesoPedidosCliente {
        +string correo
        +string codigoHash
        +int intentosFallidos
        +datetime expiraEn
        +datetime reenviarDespues
        +datetime usadoEn
    }

    class Pedido {
        +long id
        +string codigoPublico
        +int tiendaId
        +string clienteCorreo
        +string estado
        +string estadoPago
    }

    Tienda "1" --> "0..*" Administrador : administra
    Administrador "1" *-- "0..*" SesionAdministrador : inicia
    CodigoAccesoPedidosCliente "*" ..> "0..*" Pedido : vincula por correo y codigo
```

## Consideraciones del modelo

- Los datos del cliente están en `Pedido`; no hay una tabla de cuentas de clientes.
- `DetallePedido` conserva una copia del nombre, categoría, corte, unidad y precio. Si se elimina el producto de origen, los datos históricos del detalle se conservan.
- `Producto.stock` guarda la existencia actual. `MovimientoInventario` registra reservas y liberaciones efectuadas al cambiar el estado del pedido.
- `Pedido` mantiene estado y pago. El flujo activo de la API guarda método de pago y soporte en los campos del pedido.
- Los códigos de recuperación se guardan como hashes y no constituyen una entidad permanente de cliente.
- `RegistroPropietarioPendiente` solo existe durante la verificación; al completarse se crean la tienda y la cuenta activa.
