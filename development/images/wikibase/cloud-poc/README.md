# Cloud Compose POC

This is a local two-tenant Compose fixture for the `wikibase-cloud` image
target. It adapts the existing WBStack MediaWiki Compose contract: a shared
MediaWiki container resolves each request domain through `api.svc` and then
uses that tenant's database and settings.

Related documents:

- [ADR 26: Shared Wikibase application image for Suite and Cloud](../../../docs/adr/0026-shared-wikibase-application-image.md)
  covers the POC's proposal, objectives, architecture, and remaining questions.
- [The MediaWiki 1.46 adaptation review](docs/mw146-adaptation.md) compares the
  WBStack-derived runtime code packaged into the `wikibase-cloud` image with
  its recorded upstream revision. It includes a [semantic diff](docs/mw146-adaptation.diff).
- [Cloud Kubernetes validation](docs/kubernetes-validation.md) records the
  isolated full-stack rehearsal of the Suite-built Cloud image and its result.

## Build and run the fixture

Before starting it, map both test hosts to localhost:

```
127.0.0.1 cloud1.wikibase.test cloud2.wikibase.test
```

Build the local Cloud image from the Wikibase image directory:

```
(cd development/images/wikibase && docker buildx bake --load wikibase-cloud)
```

The WBS development command also accepts the Cloud target and builds it
alongside the default Suite target:

```
wbs-dev build wikibase --load wikibase-cloud
```

Then start the fixture:

```
docker compose -f development/images/wikibase/cloud-poc/compose.yml up --build
```

After the one-shot `bootstrap` service completes, visit:

- `http://cloud1.wikibase.test:5440/wiki/Main_Page`
- `http://cloud2.wikibase.test:5440/wiki/Main_Page`

The fixture creates fresh MediaWiki 1.46 schemas for two static tenants. It is
for local POC use; its scope and remaining integration work are recorded in the
ADR.

## MediaWiki 1.43 compatibility build

The separate `wikibase-cloud-143` target reuses the Suite PHP build and Apache
configuration. It packages the assembled `dist/` tree from [the Cloud source
revision behind `sha-a3ce3a6`](https://github.com/wbstack/mediawiki/tree/a3ce3a6a154e1733abf40be6b55452605e3de9c6).
That tree carries MediaWiki 1.43.13, Cloud's pinned extensions and Composer
dependencies, and its original settings and entrypoint shims at `/var/www/html/w`.
The 1.43 build uses Cloud's PHP, APCu, and Redis versions.

```sh
(cd development/images/wikibase && docker buildx bake wikibase-cloud-143)
```

In the existing local Cloud release, use `wikibase/wikibase-cloud` with tag
`mw1.43.13-poc` as the `mediawiki-143` image. Keep the Platform API on
`mw1.43-wbs2` and retain the release's existing role configuration and services.
Use a unique tag for subsequent cluster trials so the node pulls the new image.

On December 14, 2026, the ARM64 candidate passed the existing OrbStack Cloud
release's alpha readiness probe after an image-only override. The API, backend
and web pods could not schedule because the node had insufficient memory. The
Platform API also had no ready backend endpoint. The original image settings
were restored after the trial.

A separate two-tenant Compose smoke test loaded the Platform API's original
`mw1.43-wbs2` schema with tenant-specific table prefixes. Both tenants passed
`wbstackInit` and served MediaWiki 1.43.13 with distinct site names. A
tenant-scoped CLI edit appeared only on its target wiki. The fixture used a mock
WikiInfo API.
