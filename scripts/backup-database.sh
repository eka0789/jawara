#!/usr/bin/env bash
# JAWARA — database backup (Phase 11: backup automation + restore drill).
#
# Usage (Linux/VPS production host):
#   ./scripts/backup-database.sh                      # create backup
#   ./scripts/backup-database.sh --restore <file>     # restore drill
#
# Backups land in ./storage/backups and are gzip-compressed SQL dumps.
# Keep at least 7 daily + 4 weekly copies off-box (see docs/DEPLOYMENT.md).

set -euo pipefail

BACKUP_DIR="./storage/backups"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
FILE="${BACKUP_DIR}/jawara-${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

if [[ "${1:-}" == "--restore" ]]; then
  RESTORE_FILE="${2:?Usage: --restore <file>}"
  echo ">> RESTORE DRILL from ${RESTORE_FILE}"
  echo ">> This will OVERWRITE the database. Press Ctrl+C to abort."
  read -r -p "Type RESTORE to continue: " confirm
  [[ "${confirm}" == "RESTORE" ]] || { echo "Aborted."; exit 1; }
  gunzip -c "${RESTORE_FILE}" | docker exec -i jawara-db-1 mariadb -u"${DB_USERNAME:-jawara}" -p"${DB_PASSWORD:-}" "${DB_DATABASE:-jawara}"
  echo ">> Restore complete. Verify: php artisan tinker --execute=\"echo \App\Models\User::count();\""
  exit 0
fi

echo ">> Dumping ${DB_DATABASE:-jawara} to ${FILE}"
docker exec jawara-db-1 mariadb-dump \
  -u"${DB_USERNAME:-jawara}" \
  -p"${DB_PASSWORD:-}" \
  --single-transaction \
  --routines \
  --triggers \
  "${DB_DATABASE:-jawara}" | gzip > "${FILE}"

echo ">> Backup complete: ${FILE} ($(du -h "${FILE}" | cut -f1))"
echo ">> Rotate: keep 7 daily. Example cron:"
echo "   15 2 * * * cd /var/www/jawara && ./scripts/backup-database.sh >> storage/logs/backup.log 2>&1"
