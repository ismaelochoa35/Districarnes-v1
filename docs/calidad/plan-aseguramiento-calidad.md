# Plan de aseguramiento de calidad — Districarnes IMO

- **Versión:** 1.0
**Fecha:** 2026-12-09

## 1. Objetivo

Definir estándares, pruebas, métricas y herramientas para detectar defectos antes de liberar una versión.

## 2. Alcance

Incluye backend, frontend, base de datos, migraciones, correo, despliegue y operación básica.

## 3. Estándares

- Código Python organizado por rutas, esquemas y servicios.
- Código React dividido en páginas y componentes reutilizables.
- Cambios acompañados de pruebas cuando modifican una regla.
- Las migraciones deben ser reversibles o tener respaldo previo.
- Los secretos deben estar fuera del repositorio.
- Toda liberación debe pasar build y pruebas relacionadas.

## 4. Métricas

| Métrica | Objetivo inicial | Evidencia |
|---|---|---|
| Pruebas backend aprobadas | 100 % de las ejecutadas | Consola unittest |
| Build frontend | Terminado sin error | Salida Vite |
| Errores críticos abiertos | 0 antes de liberar | Lista de incidencias |
| Migraciones no aplicadas | 0 en el ambiente objetivo | Logs de Compose |
| Pruebas de humo aprobadas | 100 % | Script de humo |
| Cobertura de líneas backend | Al menos 80 % | `coverage report --fail-under=80` |
| Defectos corregidos | 100 % de críticos y altos | Registro de cierre |

## 5. Herramientas

| Herramienta | Uso | Estado |
|---|---|---|
| `unittest` + `coverage.py` | Pruebas backend y cobertura de líneas | Configurado; 94 pruebas y 80.4 % en la medición del 2026-12-09 |
| Ruff | Análisis estático Python | Configurado; `ruff check app tests` aprobado |
| ESLint + React Hooks | Análisis estático JavaScript/React | Configurado; `pnpm lint` aprobado |
| Vite build | Construcción frontend | Configurado y ejecutado |
| Docker Compose | Integración y despliegue local | Configurado |
| GitHub Actions | Análisis, pruebas, umbral de cobertura, build y prueba de humo | Configurado |
| Healthcheck Docker | Disponibilidad de servicios | Configurado |

## 6. Tipos de prueba

| Tipo | Responsabilidad | Cuándo |
|---|---|---|
| Unitarias | Desarrollo | Cada cambio |
| Integración | Desarrollo y pruebas | Antes de integrar |
| Migraciones | Administrador de datos | Base nueva y existente |
| Contrato API | Desarrollo | Después de cambiar rutas |
| Seguridad básica | Equipo técnico | Antes de liberar |
| Prueba de humo | CI y despliegue | Después de publicar |
| Aceptación | Equipo y usuarios | Antes del cierre |
| Restauración | Administrador de datos | Mensualmente |

## 7. Casos críticos

- Crear pedido sin stock suficiente.
- Confirmar pedido y descontar inventario.
- Cancelar pedido confirmado y devolver inventario.
- Impedir cancelación después de pagado.
- Evitar pedidos huérfanos.
- Vincular historial sin exponer datos.
- Limitar intentos y expiración del código.
- Registrar motivo obligatorio de cancelación.
- No exponer comprobantes privados.
- Mantener estados válidos en el panel.

## 8. Proceso de defecto

1. Registrar síntoma, versión y pasos.
2. Clasificar crítica, alta, media o baja.
3. Determinar causa y alcance.
4. Crear prueba que reproduce el defecto.
5. Corregir y ejecutar pruebas relacionadas.
6. Ejecutar prueba de humo.
7. Documentar cierre o defecto aceptado.

## 9. Puerta de liberación

No liberar si:

- Existe un error crítico abierto.
- Fallan las pruebas existentes.
- La cobertura de líneas backend es inferior al 80 %.
- Ruff o ESLint reportan errores.
- El build frontend falla.
- Una migración no aplica.
- El despliegue no supera el smoke test.
- Los secretos están expuestos.
- No existe respaldo previo.

## 10. Evidencia de calidad

Adjuntar por cada liberación:

- Fecha y versión.
- Lista de pruebas ejecutadas.
- Resultado unitario, cobertura, Ruff, ESLint y build.
- Resultado del despliegue.
- Defectos abiertos y cerrados.
- Evidencias de restauración.
- Responsables y aprobaciones.
