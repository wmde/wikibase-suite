# Cloud image POC on MediaWiki 1.43

This branch builds MediaWiki 1.43.13 for the Suite, neutral Wikibase runtime,
and Cloud targets. All three use the same MediaWiki source checkout,
extension and skin registry, patch installer, and Composer build. The Cloud
target packages the result under `/var/www/html/w`, where the existing
`mediawiki-143` deployment expects it.

The [Cloud release behind `sha-a3ce3a6`](https://github.com/wbstack/mediawiki/tree/a3ce3a6a154e1733abf40be6b55452605e3de9c6)
supplied the initial MediaWiki, extension, and skin commits and the patches in
`build/patches/cloud/`. The upstream Wikibase and VisualEditor Git commits
come from the revision metadata in Cloud's respective source archives.
Suite-only dependencies have separate 1.43-compatible pins in the same registry.
Composer resolves the merged package requirements during the Suite build.

## Build and update

From the repository root:

```sh
(cd development/images/wikibase && docker buildx bake wikibase wikibase-cloud)
```

The standard `wbs-dev update wikibase` command refreshes MediaWiki on
`REL1_43` and resolves the extension and skin refs in `build/extensions.json`.
Review the proposed commits, test the Cloud patches against them, and rebuild
both images. Update `CLOUD_SOURCE.commit` in the Bake manifest to select a
different revision from the designated WBStack source branch. This source
supplies only Cloud's settings, custom PHP, static resources, and entrypoint
shim script. Suite builds the application and its dependencies itself.

## Try the image in Cloud

In a healthy local Cloud stack, override the existing `mediawiki-143` image
repository to `wikibase/wikibase-cloud` and its tag to `mw1.43.13-poc`.
Keep the Platform API on `mw1.43-wbs2` and use the existing roles, probes,
service names and tenant routing. Use a fresh image tag for subsequent trials
when the cluster uses `IfNotPresent`.

## Cloud integration tests

Run `wbs-dev test wikibase-cloud` for the same smoke assertions as the 1.46
POC. This branch's Compose fixture imports the stock `mw1.43-wbs2` pool
schema for two tenants before creating their fixture accounts. The schema
archive contains the unmodified SQL template from the pinned WBStack API
revision. [Schema source](https://github.com/wbstack/api/blob/fd5d19160738e5be2b3709c618145899408a6052/database/mw/new/mw1.43-wbs2.sql)

The fixture uses a mock Platform API and separates the public and backend
roles. The tests verify tenant-specific settings, CLI edit isolation, and
administrator initialization through the backend. CI builds the Cloud image
from the same commit as the Suite image.

To reuse a locally built image, tag it `wikibase/wikibase-cloud:latest`, then
run `wbs-dev test wikibase-cloud --skip-build`. The fixture also needs the
local `wikibase/opensearch:latest` image.

The Kubernetes notes in this directory record the 1.46 rehearsal. The
[earlier assembled-tree trial](https://github.com/wmde/wikibase-suite/blob/a3df1918/development/images/wikibase/cloud-poc/README.md)
remains available as a 1.43 compatibility baseline.
