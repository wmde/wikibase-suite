# Release guide

Release WBS and its images through **Create a Release** in GitHub Actions. Prepare the changes on `main`, then run the workflow from the appropriate `release/wbs-X` branch.

WBS and each image have independent versions. See the [WBS version policy](../../docs/reference/versions.md) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Make a release

Use these steps to prepare completed features or fixes for release and to check for upstream dependency updates. Dependency updates can ship on their own or alongside other changes. Work on the feature branch or a release preparation branch based on `main`.

1. **Run `wbs-dev update`.** Choose which packages to update when prompted. Once you review and approve the proposals, the tool writes the changes locally and leaves them uncommitted. The following guides explain what each updater does and provide addiontal guidance for deciding which updates to apply:

   - [Wikibase (`wikibase`)](../images/wikibase/UPDATING.md)
   - [Query Service (`wdqs`)](../images/wdqs/UPDATING.md)
   - [Query Service frontend (`wdqs-frontend`)](../images/wdqs-frontend/UPDATING.md)
   - [QuickStatements (`quickstatements`)](../images/quickstatements/UPDATING.md)
   - [OpenSearch (`opensearch`)](../images/opensearch/UPDATING.md)
   - [WBS Tools (`wbs-tools`)](../images/wbs-tools/UPDATING.md)

2. **Review and push.** Review the uncommitted changes, edit the changelogs as needed, then commit and push.
3. **Test and merge.** Check the PR's CI results or run the relevant suites locally with `./development/wbs-dev test`. Merge into `main` after review and required CI checks pass.

4. **Promote to the release branch.** Review the commits going into the release. This example uses `release/wbs-8`.

   ```bash
   git fetch origin
   git log --oneline origin/release/wbs-8..origin/main
   ```

   Once the changes are ready to ship, fast-forward the release branch.

   ```bash
   git push origin origin/main:release/wbs-8
   ```

   For an earlier release commit, use its SHA in place of `origin/main`. If you use a promotion PR, target the release branch from the reviewed commit and use a merge commit. For selected changes, use a backport PR.
5. **Open the workflow.** In GitHub Actions, open [Create a Release](https://github.com/wmde/wikibase-suite/actions/workflows/create_release.yml) and choose **Run workflow**.
6. **Select the branch and targets.** Choose the `release/wbs-X` branch you just prepared. Enter space-separated image names such as `wikibase quickstatements`, `wbs` for the Suite, or `all` for every project.
7. **Publish.** Press Run and CI then builds and tests the images, publishes the tested builds, then pushes the release tags.
8. **Verify the release.** Check that the run succeeded and the expected tags exist. A `wbs@…` tag starts a separate **Publish Installer** run. For a WBS release, check that run and the versioned installer URL.

## Release reference

### Updater details

- **Changelog drafts.** The updater presents supported upstream candidates, proposes semantic versions, and drafts changelogs. Each rerun rebuilds the draft from the latest published tag and replaces the generated `Changes` and `Dependency updates` sections. Keep manually maintained commentary under a separate heading.
- **MediaWiki release lines.** To move Wikibase to a new MediaWiki release line, change only `MEDIAWIKI.ref` in its `docker-bake.hcl`. The updater resolves the commit and reads the version from the source. Leave the ref unchanged for maintenance updates.
- **WBS Tools in a Suite release.** The checked-in `.wbs/version` records the Suite version and its exact WBS Tools image. When you prepare WBS Tools, the updater asks whether to adopt the image in WBS. Accepting also prepares a WBS patch. Declining keeps the products independent.

### Retry a CI release

For a transient failure, open the failed run in GitHub Actions and choose **Re-run jobs → Re-run failed jobs**. If only publication failed, the retry reuses the tested images. Existing image version tags are immutable.

### Local release fallback

Release policy is to publish from CI. Use this procedure if CI is unavailable or to see how the release tooling works.

Start from a clean checkout of the promoted `release/wbs-X` commit. Make registry credentials and Git push access available inside the development container.

```bash
cd development
./wbs-dev release wikibase quickstatements
```

After preflight, this command builds the full test stack locally and pushes the images to a staging registry. It runs the tests against those images, then publishes the selected targets and pushes their release tags.

Use `all` to release every project, including WBS. Add `--preflight` for checks only, or see `./wbs-dev release --help` for registry, platform, and build options.

If local publication fails after the tests pass, use the `--publish` command printed by `wbs-dev release` to retry from the same tested images.

### Platform settings

CI currently publishes AMD64 images. The Actions repository variable `WBS_RELEASE_ARM64=true` enables builds and tests for AMD64 and ARM64.

Local releases default to `linux/amd64`. For a multi-platform local release, use `--platform linux/amd64,linux/arm64` with a builder and runtime that support both architectures. The local release tests each architecture and stages the images in a registry.

## Preview installers

A preview installer sets up Wikibase Suite from a branch build so you can try changes in a local development environment or on a VPS before release. CI publishes the preview automatically when a branch build has images ready, including builds for PRs from this repository. The link follows the latest published build for that branch.

- **On a PR.** Choose **View deployment** under **Deployments**.
- **On a branch without a PR.** Use the preview link in the summary of the branch's **Publish Installer** run. If the branch needs a build, run **Build and Test** on it.
- **From the branch name.** Open `https://wmde.github.io/wikibase-suite-install/branch/<slug>.html`. Replace `/` with `--` to get the slug (`feat/example` becomes `feat--example`). Use single hyphens within branch names to avoid collisions.

Run the command from the preview page in your test environment. To update an existing preview, run `git pull` and `./wbs up --update` from its checkout.
