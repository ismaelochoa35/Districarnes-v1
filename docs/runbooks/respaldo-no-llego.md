# Runbook — Respaldo diario no llegó

**Alerta:** monitor "Districarnes Respaldo Diario" en rojo en Uptime Kuma (sin latido en 25h)  
**Nivel:** N2  
**Tiempo máximo de respuesta:** 2 horas

---

## 1. Verificar el log del respaldo

```bash
# En el servidor
tail -50 /var/log/districarnes-respaldo.log
```

Buscar la última línea `OK` o `FAIL`.

---

## 2. Causas comunes y solución

| Síntoma en el log | Causa | Solución |
|-------------------|-------|---------|
| `ERROR: volcado de la base` | Credenciales BD inválidas o Aiven caído | Verificar `/etc/restic/env` y estado de Aiven |
| `ERROR: archivo de entorno no encontrado` | `/etc/restic/env` eliminado o permisos incorrectos | Recrear con `chmod 600`, dueño `respaldo` |
| Sin entradas recientes | Cron no corrió | Ver paso 3 |
| `OK` pero sin latido | URL de Uptime Kuma cambió | Actualizar `UPTIME_KUMA_HEARTBEAT_URL` en `/etc/restic/env` |

---

## 3. Verificar el cron

```bash
# Ver si el cron está configurado
crontab -l | grep respaldar

# Ver si corrió (en syslog)
grep CRON /var/log/syslog | grep respaldar | tail -5
```

Si el cron no existe, reconfigurarlo:
```bash
(crontab -l 2>/dev/null; echo '0 2 * * * respaldo RESTIC_ENV_FILE=/etc/restic/env RESTIC_PASSWORD_FILE=/etc/restic/password bash /opt/districarnes/scripts/implantacion/respaldar-cifrado.sh >> /var/log/districarnes-respaldo.log 2>&1') | crontab -
```

---

## 4. Ejecutar respaldo manual

```bash
sudo -u respaldo \
  RESTIC_ENV_FILE=/etc/restic/env \
  RESTIC_PASSWORD_FILE=/etc/restic/password \
  bash /opt/districarnes/scripts/implantacion/respaldar-cifrado.sh
```

Si tiene éxito → el latido llega a Uptime Kuma y el monitor vuelve a verde.

---

## 5. Verificar integridad del repositorio restic

```bash
export RESTIC_REPOSITORY=/var/backups/restic
export RESTIC_PASSWORD_FILE=/etc/restic/password
restic check
restic snapshots
```

---

## 6. Escalar

Si el volumen de respaldos está lleno o el repositorio restic está corrupto → escalar a N3 (Ismael Ochoa).

---

## Cierre del incidente

1. Documentar causa y acción en issue de GitHub con label `respaldo`
2. Verificar que el próximo respaldo automático corra correctamente
3. Actualizar este runbook si se encontró un paso faltante
