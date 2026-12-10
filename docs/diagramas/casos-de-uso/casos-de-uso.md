# Diagramas de casos de uso

**Sistema:** Districarnes IMO

**Actores principales:** visitante/cliente y propietario de carnicería

**Actores de apoyo:** servicio de correo y servicio de geolocalización del dispositivo o navegador

Mermaid no tiene una notación UML nativa de casos de uso. Por eso se representan los actores, los límites del sistema, los casos de uso ovalados y sus relaciones con diagramas de flujo Mermaid. Las flechas discontinuas etiquetadas `«include»` indican comportamiento requerido; las etiquetadas `«extend»` indican comportamiento condicional.

## 1. Vista general del sistema

```mermaid
flowchart LR
    Visitor[Visitante]
    Customer[Cliente sin cuenta]
    Owner[Propietario de carnicería]
    Mail[Servicio de correo]
    Geo[Geolocalización del navegador]

    subgraph System["Sistema Districarnes IMO"]
        Discover([Explorar directorio y tiendas])
        Inspect([Consultar perfil, horarios y catálogo])
        Order([Crear pedido y obtener turno])
        Follow([Consultar seguimiento])
        Cancel([Solicitar cancelación])
        History([Recuperar historial por correo])
        MerchantAccount([Administrar cuenta del propietario])
        Fulfill([Gestionar pedidos, estados y pagos])
        Inventory([Administrar productos e inventario])
        StoreInfo([Administrar perfil, ubicación y horarios])
    end

    Visitor --> Discover
    Visitor --> Inspect
    Visitor --> Order
    Customer --> Discover
    Customer --> Order
    Customer --> Follow
    Customer --> Cancel
    Customer --> History
    Owner --> MerchantAccount
    Owner --> Fulfill
    Owner --> Inventory
    Owner --> StoreInfo
    Discover -. "«extend»: compartir ubicación" .-> Geo
    Order -. "confirmación" .-> Mail
    History -. "código temporal" .-> Mail
    MerchantAccount -. "verificación y recuperación" .-> Mail
    Fulfill -. "notificaciones" .-> Mail
```

## 2. Descubrir carnicerías y consultar el catálogo

```mermaid
flowchart LR
    Visitor[Visitante]
    Geo[Geolocalización del navegador]

    subgraph System["Sistema Districarnes IMO"]
        Explore([Explorar carnicerías activas])
        Search([Buscar tienda, barrio o producto])
        Filter([Filtrar tiendas y ordenar resultados])
        OpenStatus([Consultar si una tienda aparece abierta])
        StoreDetails([Consultar perfil y dirección])
        Hours([Consultar horarios semanales])
        Catalog([Consultar productos y categorías])
        ProductSearch([Buscar o filtrar productos])
        Location([Compartir ubicación o elegir punto])
    end

    Visitor --> Explore
    Visitor --> Search
    Visitor --> Filter
    Visitor --> StoreDetails
    Visitor --> Hours
    Visitor --> Catalog
    Visitor --> ProductSearch
    Search -. "«include»" .-> Explore
    Filter -. "«include»" .-> Explore
    OpenStatus -. "«include»" .-> Explore
    StoreDetails -. "«include»" .-> Hours
    StoreDetails -. "«include»" .-> Catalog
    ProductSearch -. "«extend»: al consultar catálogo" .-> Catalog
    Location -. "«extend»: ubicación opcional" .-> Explore
    Location --> Geo
```

## 3. Crear, seguir y cancelar pedidos

```mermaid
flowchart LR
    Customer[Cliente sin cuenta]

    subgraph System["Sistema Districarnes IMO"]
        CreateOrder([Crear pedido])
        SelectProducts([Seleccionar productos y cantidades])
        EnterContact([Ingresar nombre y correo])
        CheckAvailability([Validar tienda, productos y stock disponible])
        AssignTurn([Asignar turno de la tienda])
        ViewReceipt([Consultar comprobante y código de seguimiento])
        FollowOrder([Consultar estado y detalle del pedido])
        CancelOrder([Solicitar cancelación])
        Reason([Indicar motivo de cancelación])
        ReleaseStock([Liberar inventario reservado])
        ViewPayment([Consultar estado y método de pago registrado])
    end

    Customer --> CreateOrder
    Customer --> FollowOrder
    Customer --> CancelOrder
    CreateOrder -. "«include»" .-> SelectProducts
    CreateOrder -. "«include»" .-> EnterContact
    CreateOrder -. "«include»" .-> CheckAvailability
    CreateOrder -. "«include»" .-> AssignTurn
    CreateOrder -. "«include»" .-> ViewReceipt
    FollowOrder -. "«include»" .-> ViewPayment
    CancelOrder -. "«extend»: recibido o confirmado y pago pendiente" .-> FollowOrder
    CancelOrder -. "«include»" .-> Reason
    CancelOrder -. "«extend»: si el pedido fue confirmado" .-> ReleaseStock
```

Crear el pedido valida la disponibilidad, pero no descuenta el inventario. La reserva sucede cuando el propietario confirma el pedido. El cliente no paga dentro de la plataforma; consulta el pago que registra la carnicería.

## 4. Recuperar el historial de pedidos

```mermaid
flowchart LR
    Customer[Cliente]
    Mail[Servicio de correo]

    subgraph System["Sistema Districarnes IMO"]
        RequestCode([Solicitar código con correo])
        FindOrders([Buscar pedidos asociados])
        SendCode([Enviar código temporal])
        VerifyCode([Verificar código de acceso])
        LinkLegacy([Vincular UUID antiguos elegibles])
        ViewHistory([Consultar pedidos recuperados])
        Resend([Solicitar reenvío del código])
    end

    Customer --> RequestCode
    Customer --> VerifyCode
    Customer --> ViewHistory
    RequestCode -. "«include»" .-> FindOrders
    RequestCode -. "«include»" .-> SendCode
    SendCode --> Mail
    VerifyCode -. "«include»" .-> LinkLegacy
    ViewHistory -. "«include»" .-> VerifyCode
    Resend -. "«extend»: después del intervalo permitido" .-> RequestCode
```

## 5. Registrar y administrar la cuenta del propietario

```mermaid
flowchart LR
    Owner[Propietario]
    Mail[Servicio de correo]

    subgraph System["Sistema Districarnes IMO"]
        Register([Iniciar registro de carnicería])
        StoreData([Ingresar datos de tienda y propietario])
        AcceptTerms([Aceptar términos y condiciones de uso])
        VerifyEmail([Verificar correo con código])
        ResendCode([Reenviar código de verificación])
        Login([Iniciar sesión])
        ChangePassword([Cambiar contraseña autenticado])
        ForgotPassword([Solicitar recuperación de contraseña])
        ResetPassword([Verificar código y establecer contraseña nueva])
        Logout([Cerrar sesión])
    end

    Owner --> Register
    Owner --> VerifyEmail
    Owner --> ResendCode
    Owner --> Login
    Owner --> ChangePassword
    Owner --> ForgotPassword
    Owner --> ResetPassword
    Owner --> Logout
    Register -. "«include»" .-> StoreData
    Register -. "«include»" .-> AcceptTerms
    Register -. "«include»" .-> VerifyEmail
    VerifyEmail -. "«extend»: si necesita otro código" .-> ResendCode
    ForgotPassword -. "«include»" .-> ResetPassword
    Register -. "código de registro" .-> Mail
    ResendCode -. "código nuevo" .-> Mail
    ForgotPassword -. "código de recuperación" .-> Mail
```

## 6. Gestionar pedidos y operación de la carnicería

```mermaid
flowchart LR
    Owner[Propietario autenticado]
    Customer[Cliente]
    Mail[Servicio de correo]

    subgraph System["Sistema Districarnes IMO"]
        ListOrders([Consultar pedidos])
        FilterOrders([Buscar, filtrar y paginar])
        ViewOrder([Consultar detalle del pedido])
        ConfirmOrder([Confirmar pedido])
        ReserveStock([Reservar stock y registrar movimiento])
        PrepareOrder([Cambiar pedido a preparando])
        RegisterPayment([Registrar pago y método])
        AttachProof([Adjuntar soporte opcional])
        ViewProof([Consultar soporte disponible])
        DeliverOrder([Marcar pedido entregado])
        CancelStoreOrder([Cancelar pedido permitido])
        ReleaseStock([Liberar reserva y auditar movimiento])
        NotifyCustomer([Notificar cambios al cliente])
    end

    Owner --> ListOrders
    Owner --> FilterOrders
    Owner --> ViewOrder
    Owner --> ConfirmOrder
    Owner --> PrepareOrder
    Owner --> RegisterPayment
    Owner --> AttachProof
    Owner --> DeliverOrder
    Owner --> CancelStoreOrder
    Customer --> ViewProof
    FilterOrders -. "«extend»: sobre el listado" .-> ListOrders
    ViewOrder -. "«include»" .-> ListOrders
    ConfirmOrder -. "«include»" .-> ReserveStock
    AttachProof -. "«extend»: soporte opcional o adjunto posterior" .-> RegisterPayment
    ReleaseStock -. "«extend»: pedido tenía reserva" .-> CancelStoreOrder
    ConfirmOrder -. "actualización" .-> NotifyCustomer
    PrepareOrder -. "actualización" .-> NotifyCustomer
    RegisterPayment -. "actualización" .-> NotifyCustomer
    DeliverOrder -. "actualización" .-> NotifyCustomer
    CancelStoreOrder -. "actualización" .-> NotifyCustomer
    NotifyCustomer --> Mail
```

Marcar el pedido como entregado tiene como precondición que el pago ya esté registrado. Registrar el pago no forma parte automática de la entrega.

## 7. Administrar catálogo, perfil, ubicación y horarios

```mermaid
flowchart LR
    Owner[Propietario autenticado]
    Geo[Geolocalización del navegador]

    subgraph System["Sistema Districarnes IMO"]
        ManageProducts([Crear y editar productos])
        SetPriceStock([Definir precio y stock])
        PublishProduct([Publicar u ocultar producto])
        ManageProfile([Actualizar perfil de la carnicería])
        ManageImages([Actualizar logo y banner])
        ManageLocation([Actualizar dirección y coordenadas])
        SelectLocation([Seleccionar ubicación en mapa o navegador])
        ManageHours([Configurar horarios semanales])
        MarkApproximate([Indicar que los horarios son aproximados])
    end

    Owner --> ManageProducts
    Owner --> SetPriceStock
    Owner --> PublishProduct
    Owner --> ManageProfile
    Owner --> ManageImages
    Owner --> ManageLocation
    Owner --> ManageHours
    ManageProducts -. "«include»" .-> SetPriceStock
    PublishProduct -. "«extend»: cambio de visibilidad" .-> ManageProducts
    ManageImages -. "«extend»: si cambia imágenes" .-> ManageProfile
    SelectLocation -. "«extend»: ubicación seleccionada en mapa" .-> ManageLocation
    SelectLocation --> Geo
    ManageHours -. "«extend»: indicador opcional" .-> MarkApproximate
```

## Reglas reflejadas

- El cliente puede crear y consultar pedidos sin registrarse. Su correo se usa para notificaciones y para recuperar el historial.
- La cancelación pública exige un motivo y solo está permitida para pedidos recibidos o confirmados con pago pendiente. El propietario tiene permisos de cancelación según las transiciones habilitadas en el panel.
- Si se cancela un pedido que ya reservó inventario, se libera el stock y se registra el movimiento correspondiente.
- Marcar un pedido como entregado requiere que el pago ya esté registrado. La aplicación no procesa pagos en línea.
- El propietario administra únicamente la tienda asociada a su sesión.
