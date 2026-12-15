#!/usr/bin/env bash

set -euo pipefail

# Import WBStack's stock schema template into each test tenant's database.
schema=$(dirname "$0")/schema/mw1.43-wbs2.sql.gz
for tenant in cloud1 cloud2; do
  gzip -dc "$schema" | sed "s/<<prefix>>/mwt_${tenant}/g" |
    MYSQL_PWD="$MARIADB_ROOT_PASSWORD" mariadb --protocol=socket --user=root "mwdb_${tenant}"
done
