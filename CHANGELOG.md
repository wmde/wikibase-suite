# 8.1.0-fv.3 (2026-11-11)

- Adds the Federated Values alpha to the Suite 8 configuration and documentation layout while using MediaWiki 1.45.
- Uses the branch preview installer and its GHCR images for alpha installations.
- Documents new installations and the existing Suite 7 to 8 migration path for Federated Values instances.

## Changes

- fix(wikibase): run database updates on web startup
- feat(wbs): route public hostnames through Traefik on the Compose network. Public URLs and TLS routing remain unchanged.

# 8.0.1 (2026-09-03)

## Dependency updates

- WBS Tools image from wikibase/wbs-tools:1.0.0 to wikibase/wbs-tools:1.0.1.

# 8.0.0 (2026-07-20)

Updates in concert with Wikibase image v8.0.0 (MediaWiki 1.46.0) release.

- Moves the Wikibase and Wikibase jobrunner services to the `wikibase/wikibase:8` image.
- Moves the search service to the new `wikibase/opensearch:1` image, based on OpenSearch 1.3.20 and required by MediaWiki 1.46.
- Moves the Wikibase Suite Compose configuration from `deploy/` to the repository root. Existing installations must move their `.env`, complete `config/` contents, and any Compose override to the root during the upgrade.
- Adds the Wikibase Suite installer.
- Makes Suite and image documentation part of the root product documentation and moves image sources, integration tests, and release tooling under `development/`.
- See the [Wikibase image changelog](https://github.com/wmde/wikibase-suite/blob/main/development/images/wikibase/CHANGELOG.md#800-2026-07-20) for the paired image changes in this release.

## 7.0.0 (2026-04-20)

Updates in concert with Wikibase image v7.0.0 (mw-1.45.3) release

- See `development/images/wikibase/CHANGELOG.md` for the paired Wikibase image changes in this release.

## 6.0.0 (2026-02-16)

Updates in concert with Wikibase image v6.0.0 (mw-1.45) release

- Moves wikibase and wikibase-jobrunner to wikibase/wikibase:6 source image spec
- Passes Deploy version reporting through to Wikibase image so it appears in Special:Version and action API

## 5.0.1 (2025-08-26)


### 🩹 Fixes

- bump wikbase container to 5

# 5.0.0 (2025-07-24)


### 💅 Refactors

- ⚠️  move callback to wikibase image


### 📖 Documentation

- suggest METADATA_CALLBACK settings

- notes about upgrade from 4 to 5


#### ⚠️  Breaking Changes

- ⚠️  move callback to wikibase image

## 4.2.1 (2025-07-11)


### 🩹 Fixes

- do not require METADATA_CALLBACK for now

## 4.2.0 (2025-07-03)


### 🚀 Features

- Adds a [Call Back](https://github.com/wmde/wikibase-suite/blob/main/development/images/wikibase/README.md#wikibase-suite-call-back) feature to allow instances to share publicly available data to analyze the use of Wikibase and increase discoverability.


## 4.0.1 (2025-03-21)


### 🏡 Chore

- allow traefik updates within 3.x.x

# 4.0.0 (2025-03-20)

### 🚀 Features

- ⚠️ wikibase:4, based on MediaWiki 1.43
- ⚠️ wdqs-frontend:2, support user config
- ⚠️ Serve QuickStatements from subdirectory
- ⚠️ Update SPARQL endpoint URL
- User defined MediaWiki extensions

### 📖 Documentation

- Describe new features
- Clarifications

### 🏡 Chore

- ⚠️ Remove wdqs-proxy

#### ⚠️ Breaking Changes

- ⚠️ wikibase:4, based on MediaWiki 1.43
- ⚠️ wdqs-frontend:2, support user config
- ⚠️ Serve QuickStatements from subdirectory
- ⚠️ Remove wdqs-proxy
- ⚠️ Update SPARQL endpoint URL

## 3.0.4 (2025-02-24)

### 🩹 Fixes

- set traefik restart policy to 'unless-stopped'

### 📖 Documentation

- fix updating images section

- update docs to mention version tags

## 3.0.3 (2024-11-07)

### 🩹 Fixes

- Bump WDQS-Updater version to 2

## 3.0.2 (2024-10-28)

### 🩹 Fixes

- Provide Concept URI to WDQS

### 📖 Documentation

- Add some notes about WDQS-frontend

- Fix backup script volume names

## 3.0.1 (2024-10-09)

### 🩹 Fixes

- `*_PUBLIC_HOST` URLs default to `.example` TLD from `example.com` ([T372455](https://phabricator.wikimedia.org/T372455))
- Removes extra published ports for wikibase, quickstatements, and wdqs-frontend services ([T372455](https://phabricator.wikimedia.org/T372455))
- Wikibase waits for Elasticsearch service to be up ([T371162](https://phabricator.wikimedia.org/T371162))

### 📖 Documentation

- Do not use `--wait` in `docker compose up` in order to see logs
- Link to WDQS updater crash FAQ entry
- Corrected typos

### 🏡 Chore

- Adds default Traefik LetsEncrypt configuration for services
