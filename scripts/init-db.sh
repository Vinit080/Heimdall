#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 --username postgres --dbname soc --set=app_password="$SOC_DB_PASSWORD" <<'SQL'
CREATE ROLE heimdall LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE;
GRANT CONNECT ON DATABASE soc TO heimdall;
GRANT USAGE, CREATE ON SCHEMA public TO heimdall;
SQL
