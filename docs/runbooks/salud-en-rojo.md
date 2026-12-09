# Runbook — Salud API en rojo

**Alerta:** monitor "Districarnes API - Salud" en rojo en Uptime Kuma  
**Nivel:** N2  
**Tiempo máximo de respuesta:** 30 minutos (P1) / 2 horas (P2)

---

## 1. Verificar que la alerta es real

```bash
curl -s https://districarnes-backend.onrender.com/health
```

- Si responde `{"status":"ok",...}` → falsa alarma, verificar configuración de Uptime Kuma.
- Si da error o `{"status":"degraded",...}` → continuar.

---

## 2. Revisar logs en Render

1. Ir a [render.com](https://render.com) → `districarnes-backend` → **Logs**
2. Buscar errores en rojo en los últimos 10 minutos
3. Identificar el tipo de error:

| Error en logs | Causa probable | Ir al paso |
|---------------|---------------|------------|
| `Connection refused` / `Can't connect to MySQL` | Base de datos caída o credenciales inválidas | 3 |
| `RuntimeError: Faltan variables` | Variable de entorno faltante | 4 |
| `ModuleNotFoundError` | Error en el build | 5 |
| Sin logs / servicio dormido | Arranque en frío (free tier) | 6 |

---

## 3. Base de datos no disponible

```bash
# Verificar estado de Aiven
# Ir a: console.aiven.io → districarnes-db → Overview
# Si el nodo está en rojo → abrir ticket en Aiven
```

Si Aiven está operativo, verificar que las variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` en Render → Environment sean correctas.

---

## 4. Variable de entorno faltante

1. Render → `districarnes-backend` → **Environment**
2. Comparar con `deploy/env.prod.example`
3. Agregar la variable faltante → Render redespliega automáticamente

---

## 5. Error en el build — rollback

```bash
# Desde GitHub Actions → release.yml → Run workflow
# Input: version = v1.0.0  (última versión estable)
```

O desde Render → **Deploys** → seleccionar deploy anterior → **Rollback to this deploy**.

---

## 6. Arranque en frío (free tier)

El backend en Render free tier se suspende tras 15 minutos sin tráfico. El primer request tarda ~30s. Esperar y verificar de nuevo. Si persiste más de 2 minutos → ir al paso 2.

---

## 7. Escalar si no se resuelve

Si en 30 minutos no se resolvió → escalar a N3 (Ismael Ochoa) por Telegram o correo.

---

## Cierre del incidente

1. Documentar causa, hora de inicio, hora de resolución y acción tomada en el issue de GitHub
2. Si fue un bug → crear issue con label `falla` y asignar versión
3. Actualizar este runbook si se encontró un paso faltante
