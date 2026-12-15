# Cloud image POC on MediaWiki 1.43

This branch builds MediaWiki 1.43.13 for the Suite, neutral Wikibase runtime,
and Cloud targets. All three use the same MediaWiki source checkout,
extension and skin registry, patch installer, and Composer build. Bake
builds that shared application at `/var/www/html/w` for Cloud and passes the
result to the [Cloud Dockerfile](../../wikibase-cloud/Dockerfile) as its base
image. The Cloud Dockerfile adds the WBStack runtime to that image.

The [Cloud release behind `sha-a3ce3a6`](https://github.com/wbstack/mediawiki/tree/a3ce3a6a154e1733abf40be6b55452605e3de9c6)
supplied the initial MediaWiki, extension, and skin commits and the patches in
`build/patches/cloud/`. The upstream Wikibase and VisualEditor Git commits
come from the revision metadata in Cloud's respective source archives.
Suite-only dependencies have separate 1.43-compatible pins in the same registry.
Composer resolves the merged package requirements during the Suite build.

## Build and update

Build from the repository root. This command tags the experimental Cloud
image `mw1.43.13-split-test` for the local rollout.

```sh
(cd development/images/wikibase && docker buildx bake \
  --allow=fs.read=../wikibase-cloud \
  --set wikibase-cloud.tags=wikibase/wikibase-cloud:mw1.43.13-split-test \
  wikibase wikibase-cloud)
```

The `--allow` flag lets Bake read the sibling Cloud build context. It builds
the base as a dependency in the same invocation. For a cross-build, set
`CLOUD_PLATFORMS=linux/amd64` (or `linux/arm64`) to select the platform for
both Cloud build targets.

The standard `wbs-dev update wikibase` command refreshes MediaWiki on
`REL1_43` and resolves the extension and skin refs in `build/extensions.json`.
Review the proposed commits, test the Cloud patches against them, and rebuild
both images. Update `CLOUD_SOURCE.commit` in the Bake manifest to select a
different revision from the designated WBStack source branch. This source
supplies only Cloud's settings, custom PHP, static resources, and entrypoint
shim script. Suite builds the application and its dependencies itself.

## Split build verification

Both AMD64 images built successfully with matching MediaWiki and Composer
inputs. Suite booted against a fresh database. The Cloud image initialized
two `mw1.43-wbs2` tenants with a mock Platform API and kept a tenant-scoped
CLI edit isolated.

## Try the image in Cloud

In a healthy local Cloud stack, override the existing `mediawiki-143` image
repository to `wikibase/wikibase-cloud` and use the tag from the build command.
Keep the Platform API on `mw1.43-wbs2` and use the existing roles, probes,
service names and tenant routing. Use a fresh image tag for subsequent trials
when the cluster uses `IfNotPresent`.

The earlier [assembled-tree trial](https://github.com/wmde/wikibase-suite/blob/a3df1918/development/images/wikibase/cloud-poc/README.md)
and the [MediaWiki 1.46 POC](https://github.com/wmde/wikibase-suite/pull/973) are
separate baselines. The checked-in Compose fixture and Kubernetes notes from
that POC describe the 1.46 variant.
