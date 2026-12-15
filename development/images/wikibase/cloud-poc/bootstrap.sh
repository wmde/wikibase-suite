#!/usr/bin/env bash

set -euo pipefail

maintenance=/var/www/html/w/maintenance/run.php

until curl --silent --fail \
  'http://api.svc/backend/wiki/getWikiForDomain?domain=cloud1.wikibase.test' \
  >/dev/null; do
  echo 'Waiting for the Cloud fixture API…'
  sleep 1
done

for tenant in cloud1 cloud2; do
  WBS_DOMAIN="$tenant.wikibase.test" php "$maintenance" createAndPromote \
    --sysop --bureaucrat CloudAdmin cloud-admin-password
  printf 'Cloud smoke fixture.\n' |
    WBS_DOMAIN="$tenant.wikibase.test" php "$maintenance" edit --user CloudAdmin Main_Page
done
