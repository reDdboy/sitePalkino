#!/bin/sh
set -eu

# В Docker с MySQL база создаётся средствами mysql-контейнера,
# поэтому здесь достаточно создать таблицы и заполнить их.
if [ "${DB_ENABLED:-false}" = "true" ]; then
    echo "[entrypoint] Инициализация базы данных..."
    node src/db/init.js
fi

exec node src/server.js
