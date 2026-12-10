# Diagramas de Districarnes IMO

Diagramas de análisis y diseño de la aplicación activa, construidos a partir de las historias, requisitos, rutas de API y esquema de base de datos vigentes.

## Contenido

- [Casos de uso](casos-de-uso/casos-de-uso.md) — siete diagramas para el sistema, clientes, propietarios y servicios de apoyo.
- [Diagramas de clases](diagramas-de-clases/diagrama-de-clases.md) — modelo comercial, inventario y acceso.
- [Diagramas de flujo](diagramas-de-flujo/diagramas-de-flujo.md) — nueve procesos de cliente y propietario.
- [Diagramas de secuencia](diagramas-de-secuencia/diagramas-de-secuencia.md) — ocho interacciones con rutas de API y persistencia.

Los bloques Mermaid se pueden visualizar en la vista previa Markdown de VS Code y en plataformas compatibles. En VS Code, abre un archivo y usa **Markdown: Open Preview**.

## Alcance del modelo

- La clase `Cliente` no aparece como tabla independiente: sus datos de compra se guardan en `Pedido` y el acceso al historial se verifica por correo.
- El pago se representa como atributos del pedido, según el flujo utilizado actualmente por la API.
- Los diagramas de flujo describen procesos de negocio; no sustituyen diagramas de infraestructura ni de despliegue.
- La confirmación del pedido reserva inventario. Crear el pedido valida disponibilidad, pero aún no descuenta stock.
