#!/bin/sh
# JAWARA backend container entrypoint. Caches config/routes AT RUNTIME (not
# build time): env vars from env_file/compose are only present when the
# container starts, so caching during `docker build` would bake empty values
# into the image (audit BLOCKER). Fails loudly if the cache cannot be built —
# running with stale/empty config is worse than refusing to start.
set -e

cd /var/www/html

php artisan config:cache --no-ansi
php artisan route:cache --no-ansi || true

exec "$@"
