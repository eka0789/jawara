#!/usr/bin/env bash
# JAWARA — database backup (Phase 11: backup automation + restore drill).
#
# Usage (Linux/VPS production host):
#   ./scripts/backup-database.sh                      # create backup
#   ./scripts/backup-database.sh --restore <file>     # restore drill
#
# Works both topologies (audit MEDIUM): bare-metal MariaDB via mariadb-dump
# when available, Docker `jawara-db-1` container as fallback. Backups land in
# ./storage/backups as gzip-compressed SQL dumps.
# Keep at least 7 daily + 4 weekly copies OFF-BOX (rsync example in
# docs/DEPLOYMENT.md).

set -euo pipefail

BACKUP_DIR="./storage/backups"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
FILE="${BACKUP_DIR}/jawara-${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

# Resolve a MariaDB client pipe: bare-metal binary if present, else the
# Docker container.
mysql_pipe() {  # $1 = client binary (mariadb-dump | mariadb)
  if command -v "${1}" >/dev/null 2>&1; then
    "${1}" -u"${DB_USERNAME:-jawara}" -p"${DB_PASSWORD:-}" --single-transaction --routines --triggers "${DB_DATABASE:-jawara}" 2>/dev/null || \
    "${1}" -u"${DB_USERNAME:-jawara}" -p"${DB_PASSWORD:-}" "${DB_DATABASE:-jawara}"
  elif docker ps --format '{{.Names}}' | grep -q '^jawara-db-1$'; then
    docker exec jawara-db-1 "${1}" \
      -u"${DB_USERNAME:-jawara}" \
      -p"${DB_PASSWORD:-}" \
      --single-transaction \
      --routines \
      --triggers \
      "${DB_DATABASE:-jawara}"
  else
    echo ">> ERROR: no local ${1} and no docker container jawara-db-1 running." >&2
    return 1
  fi
}

if [[ "${1:-}" == "--restore" ]]; then
  RESTORE_FILE="${2:?Usage: --restore <file>}"
  echo ">> RESTORE DRILL from ${RESTORE_FILE}"
  echo ">> This will OVERWRITE the database. Press Ctrl+C to abort."
  read -r -p "Type RESTORE to continue: " confirm
  [[ "${confirm}" == "RESTORE" ]] || { echo "Aborted."; exit 1; }
  gunzip -c "${RESTORE_FILE}" | mysql_pipe mariadb
  echo ">> Restore complete. Verify: php artisan tinker --execute=\"echo \App\Models\User::count();\""
  exit 0
fi

echo ">> Dumping ${DB_DATABASE:-jawara} to ${FILE}"
mysql_pipe mariadb-dump | gzip > "${FILE}"

echo ">> Backup complete: ${FILE} ($(du -h "${FILE}" | cut -f1))"
echo ">> Rotate: keep 7 daily + 4 weekly. Example cron:"
echo "   15 2 * * * cd /var/www/jawara && ./scripts/backup-database.sh >> storage/logs/backup.log 2>&1"
echo ">> Off-box copy (run after backup, from the VPS):"
echo "   rsync -az ${FILE} backup-user@backup-host:/srv/jawara-backups/"

# Audit infra: otomatisasi off-box — set BACKUP_REMOTE (user@host:/path) agar
# dump langsung direplikasi ke host lain setiap backup berjalan.
if [[ -n "${BACKUP_REMOTE:-}" ]]; then
  echo ">> Replikasi off-box ke ${BACKUP_REMOTE}"
  rsync -az "${FILE}" "${BACKUP_REMOTE}/" \
    || echo ">> WARNING: replikasi off-box gagal — dump lokal tetap ada." >&2
fi
