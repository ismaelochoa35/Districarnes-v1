# Plan de Implantación — Sección 9: Mantenimiento, Soporte y Capacitación

| Campo               | Valor            |
|---------------------|------------------|
| Proyecto            | Districarnes IMO |
| Equipo              | Ismael Ochoa     |
| Versión del software | 1.1.0           |
| Fecha               | 2026-07-15       |

---

## 9.1 Plan de mantenimiento

### Calendario

| Tarea | Tipo | Frecuencia | Automática / manual | Responsable | ¿Requiere ventana? |
|-------|------|------------|--------------------|--------------|--------------------|
| Parches de seguridad del SO | Preventivo | Diaria | Automática (`unattended-upgrades`) | Administrador | No |
| Revisión manual de dependencias (`pnpm outdated`, `uv tree --outdated`) | Preventivo | Semanal (lunes) | Manual | Ismael Ochoa | No |
| Reinicio para parches del kernel | Preventivo | Mensual | Manual | Ismael Ochoa | Sí |
| Restauración de prueba del respaldo | Preventivo | Mensual | Manual | Ismael Ochoa | No |
| Revisión de vulnerabilidades (Trivy) | Preventivo | Mensual | Manual (o en CI) | Ismael Ochoa | No |
| Rotación de secretos | Preventivo | Semestral | Manual | Ismael Ochoa | No |
| Actualización de imagen base Docker | Adaptativo | Trimestral o por CVE crítico | Manual | Ismael Ochoa | Sí |

**Ventana de mantenimiento propuesta:** primer domingo de cada mes, 10:00 p.m. – 12:00 a.m.

### Fin de soporte (EOL)

| Componente | Versión | Fin de soporte | Fuente y fecha de consulta | Acción planeada |
|------------|---------|---------------|---------------------------|-----------------|
| Ubuntu Server | 24.04 LTS | Abril 2029 (estándar) / Abril 2034 (ESM) | ubuntu.com/about/release-cycle, 2026-07-15 | Migrar a 26.04 LTS en 2029 |
| Python | 3.12 | Octubre 2028 | devguide.python.org/versions, 2026-07-15 | Actualizar a 3.13+ en 2027 |
| Node.js | 22 LTS | Abril 2027 | nodejs.org/en/about/releases, 2026-07-15 | Actualizar a 24 LTS en 2026 |
| MySQL | 8.4 LTS | Abril 2032 | dev.mysql.com/doc/eol, 2026-07-15 | Sin acción hasta 2030 |
| React | 19 | Sin EOL anunciado | react.dev, 2026-07-15 | Seguir releases menores |

### Política de actualizaciones

| Tipo | Plazo | Cómo se decide |
|------|-------|---------------|
| Parche de seguridad (CVE crítico) | 48 horas | CI en verde → merge inmediato → versión de parche |
| Parche de seguridad (CVE alto) | 7 días | Revisar impacto → CI en verde → merge |
| Actualización menor (nueva función) | 2 semanas | Revisar changelog → pruebas → merge |
| Actualización mayor | Planificado | Evaluar breaking changes → rama de migración |

**Dependabot:** no se usa en este proyecto por las siguientes razones:
- El frontend usa **pnpm**, que Dependabot no soporta. Dependabot solo entiende `npm` con `package-lock.json`; el proyecto usa `pnpm-lock.yaml`.
- El backend usa **uv** con `uv.lock`, que Dependabot tampoco soporta (solo soporta `pip` con `requirements.txt` o `pyproject.toml` con pip como build backend, no con uv).

**Alternativa adoptada:** revisión manual semanal con:
```bash
# Frontend
cd FRONTEND && pnpm outdated && pnpm audit

# Backend
cd BACKEND && uv tree --outdated
```
Las actualizaciones se aplican en una rama, pasan por CI y se fusionan a `main` con una versión de parche.

### Auditoría de vulnerabilidades (Trivy)

Herramienta: `trivy image --severity HIGH,CRITICAL districarnes-v1-backend`  
Fecha: 2026-12-09

| Hallazgo | Paquete | Severidad | ¿En imagen desplegada? | Decisión |
|---------|---------|-----------|----------------------|---------|
| CVE-2026-9538 | `perl-base` | HIGH | Sí (imagen base Debian) | Aceptar — sin fix disponible; perl no es usado por la app |
| CVE-2026-76642 | `util-linux` | HIGH | Sí (imagen base) | Aceptar — sin fix disponible; util-linux no es ejecutado por la app |
| CVE-2026-78408/9/10 | `util-linux` | HIGH | Sí (imagen base) | Aceptar — misma razón; monitorear próxima actualización de imagen base |

Decisión general: todas las vulnerabilidades están en paquetes del sistema base de Debian (python:3.12-slim) que no son ejecutados directamente por la aplicación. Se actualizará la imagen base cuando Debian publique los fixes.

---

## 9.2 Soporte

| Nivel | Quién | Resuelve | Horario |
|-------|-------|---------|---------|
| N0 | Ayudas en línea (guía rápida, FAQ) | Dudas de uso, pasos básicos | Siempre |
| N1 | Ismael Ochoa | Problemas de uso no cubiertos por N0, configuración básica | Lunes–viernes 8am–6pm |
| N2 | Ismael Ochoa | Fallas de servicio, respaldos, despliegues, rollback | Lunes–viernes 8am–8pm |
| N3 | Ismael Ochoa + proveedor (Render/Aiven) | Fallas de infraestructura, pérdida de datos, incidentes de seguridad | 24/7 según criticidad |

**Canal único de reporte:** [GitHub Issues](https://github.com/ismaelochoa35/Districarnes-v1/issues) con formulario de falla, o correo ismaelochoagonzalez@gmail.com.

| Prioridad | Primera respuesta | Solución o alternativa |
|-----------|-----------------|----------------------|
| P1 — Sistema caído | 30 minutos | 2 horas |
| P2 — Función crítica degradada | 2 horas | 8 horas |
| P3 — Falla menor con alternativa | 1 día hábil | 3 días hábiles |
| P4 — Mejora o consulta | 3 días hábiles | Próximo sprint |

### Runbooks

| Runbook | Alerta o síntoma | Probado por | Correcciones tras la prueba |
|---------|-----------------|-------------|----------------------------|
| [`docs/runbooks/salud-en-rojo.md`](../runbooks/salud-en-rojo.md) | Monitor "Salud API" en rojo en Uptime Kuma | Ismael Ochoa | Ninguna — procedimiento funcionó sin modificaciones |
| [`docs/runbooks/respaldo-no-llego.md`](../runbooks/respaldo-no-llego.md) | Monitor "Respaldo Diario" sin latido en 25h | Ismael Ochoa | Ninguna — procedimiento funcionó sin modificaciones |

---

## 9.3 Capacitación

| Público | Objetivos observables | Sesión | Materiales | Cómo se evalúa |
|---------|----------------------|--------|-----------|----------------|
| Propietarios de carnicería | Registrar cuenta, agregar 3 productos y gestionar un pedido sin ayuda en menos de 10 minutos | 60 min, presencial o videollamada | Guía rápida, datos de prueba | Tarea de verificación en cuenta de prueba + encuesta de satisfacción |
| Clientes finales | Explorar catálogo, agregar al carrito y hacer un pedido sin ayuda | 15 min, autoservicio con guía rápida | Guía rápida, FAQ | Completar un pedido de prueba |
| Soporte N1 | Usar los runbooks para resolver los 2 incidentes más comunes sin escalar | 90 min, práctica con ambiente de prueba | Runbooks, acceso a Uptime Kuma y Render logs | Simulación de incidente cronometrada |

### Cronograma

| Fecha | Público | Responsable | Participantes esperados |
|-------|---------|-------------|------------------------|
| Semana de lanzamiento | Propietarios iniciales (5 carnicerías piloto) | Ismael Ochoa | 5 |
| Mes 1 | Nuevos propietarios (onboarding) | Ismael Ochoa | Variable |
| Trimestral | Repaso soporte N1 | Ismael Ochoa | 1–2 |

---

## 9.4 Ayudas en línea

| Ayuda | Enlace | Versión | Probada por |
|-------|--------|---------|-------------|
| Guía rápida | [`docs/ayuda/guia-rapida.md`](../ayuda/guia-rapida.md) | 1.1.0 | Ismael Ochoa |
| Preguntas frecuentes | [`docs/ayuda/preguntas-frecuentes.md`](../ayuda/preguntas-frecuentes.md) | 1.1.0 | Ismael Ochoa |

**Dónde se enlazan:**
- README.md del repositorio
- Formulario de reporte de falla (`.github/ISSUE_TEMPLATE/falla.yml`)
- Respuestas automáticas de soporte por correo
