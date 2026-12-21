# Wikibase Suite (WBS) Development

This directory contains the build, test, update, and release tooling for Wikibase Suite. It is for contributors and advanced users building customized images; installing and operating published WBS releases is documented from the [repository root](../README.md). For all development documentation, see the [development documentation index](./docs/README.md).

## Getting started

1. Install Git and a supported Docker environment: Docker Engine 22.0 or later, Docker Compose 2.10 or later, and the Buildx plugin. Node.js, pnpm, Python, and the repository linters do not need to be installed on the host.

   Confirm that each Docker component is available:

   ```bash
   docker --version
   docker compose version
   docker buildx version
   ```

2. Add the checkout's `wikibase-suite/development` directory to your shell's `PATH` to make `wbs-dev` available from any working directory.

   ```bash
   export PATH="$PATH:/path/to/wikibase-suite/development"
   ```

   Add that line, with the absolute path to your checkout, to your shell configuration to keep it across sessions. You can also run `./development/wbs-dev` from the repository root.

3. For manual testing, map the local Suite domains in `/etc/hosts`:

   ```text
   127.0.0.1 wikibase.test query.wikibase.test
   ```

4. Run both help commands from the repository root.

   ```bash
   wbs-dev -h
   ./wbs -h
   ```

   Use `wbs-dev` to build, test, lint, prepare updates, and make releases. Use `./wbs` to configure and operate the Suite instance in the checkout. Every subcommand has its own help, for example `wbs-dev test -h` or `./wbs up -h`.

## Development cycle

Make changes in the checkout, then use the relevant `wbs-dev` commands to build, test, and lint them:

```bash
wbs-dev test all
wbs-dev lint
```

The command help describes the available projects, test suites, and options. Commit completed work according to the [versioning and commit policy](./docs/versioning-and-commits.md).

Every image directory contains an authoritative `docker-bake.hcl`. Running `docker buildx bake` there builds and loads the native local image with its `latest` tag, while `docker buildx bake --print` shows the resolved definition without building. Use `wbs-dev build` when you want the shared cache, CI publication, parallelism, or optional platform handling.

The WBS DevTools image follows the same convention with `development/docker-bake.hcl`: run `docker buildx bake` from `development/` for a direct local build. The `wbs-dev` launcher uses that manifest too, adding the shared cache policy and rebuilding only when its image inputs change.

`wbs-dev build --list=json` and `wbs-dev test --list=json` expose the same convention-based target lists used by CI. Omit `=json` for a human-readable list.

With no targets in an interactive terminal, `build` and `test` present a target picker; press `a` to toggle every target. Non-interactive calls require explicit target names or `all`.

WBS Tools is the one workspace-aware exception: its direct Bake build asks you to approve read access to the shared `development/` lockfile and package metadata. Confirm the Buildx prompt, or use `wbs-dev build wbs-tools`, which grants that exact path automatically.

Build and install the Suite from your checkout with `wbs-dev install`. Add `--local` for local hostnames or `--web` for the browser installer.

```bash
wbs-dev install --local
```

The install records the source image selection in `.wbs/images.override.yml`. After editing an image, rebuild it and start the Suite with the existing data and configuration.

```bash
wbs-dev build wikibase
./wbs up
```

`./wbs down` preserves the source image selection. Removing instance data with `./wbs reset` also clears the generated image selection. See the [reset documentation](../docs/operate/reset.md) for what reset can remove.

When editing WBS Tools commands, use `./wbs --dev` from the repository root to run the current TypeScript source in the dev container. Rerun after each edit to pick up the changes.

```bash
./wbs --dev status
```

For a longer development session, export `WBS_TOOLS_DEV=true` to enable source mode for every `wbs` invocation in that shell. Each invocation announces development mode on stderr. Run `unset WBS_TOOLS_DEV` to return to the image selected by the checkout.

To test the packaged Tools image and host launcher, build and select the image explicitly.

```bash
wbs-dev build wbs-tools
WBS_TOOLS_IMAGE=wikibase/wbs-tools:latest WBS_TOOLS_SKIP_PULL=true ./wbs status
```

When an image or WBS itself is ready for release preparation, run the update interview for the relevant projects or for all projects:

```bash
wbs-dev update <project...>
wbs-dev update all
```

The command checks supported upstream dependencies, proposes release versions, and generates changelog drafts as unstaged changes for review. For more information on using `wbs-dev update` in addition to the full release workflow see the [release guide](./docs/release.md).

## Developing the browser installer

The installer begins with a host-side bootstrap script that checks the environment, obtains the selected WBS checkout and tools image, and then delegates configuration and installation to the containerized WBS Tools application. See the [WBS Tools image overview](./images/wbs-tools/README.md) for its scope and architecture.

From the repository root, start the browser installer from source with live reload:

```bash
./wbs --dev install --web --local
```

This builds the local images needed by the instance and uses local test domains. Completing the installer performs a real local Suite installation. The web interface listens on port 8888 by default. Set `WBS_INSTALLER_PORT` to use a different port.

For UI and UX work that should not write configuration or start Suite services, use mock mode:

```bash
./wbs --dev install --web --local --mock
```

Mock mode uses the same live development server and runs normal form validation. It starts with a fresh configuration in temporary storage, even if the checkout already has an installation. Submitting the form keeps settings in memory and shows simulated progress. Use `--mock failure` to exercise the failure screen.

## Local overrides

Put optional development-tooling overrides in `development/local.env`; `wbs-dev` creates the file when it is missing. Test defaults come from the root `.env.example`, `development/tests/test-services.env`, and `development/tests/test-runner.env`.

Two particularly useful test overrides are:

- `WBS_TEST_MAX_INSTANCES`

  Some integration suites use up to three parallel browser workers and Selenium instances to run efficiently in GitHub Actions. If tests are slow or exhaust CPU or memory on your machine, set this to `1`. The setting can reduce, but never increase, a suite's configured concurrency.

- `WBS_TEST_HEADED`

  Browser tests run headlessly by default for speed. Set this to `true`, or pass `--headed` to `wbs-dev test`, to watch them run. Each test suite prints the URL to open in your browser, which is also a useful way to see what that suite exercises.

See the [integration test guide](./tests/README.md) for test suites, exploratory test environments, and other test-specific configuration.

## Further documentation

- [Contributor guide](../CONTRIBUTING.md)
- [Development documentation](./docs/README.md)
- [WBS Tools image](./images/wbs-tools/README.md)
- [Documentation terminology](./docs/terminology.md)
- [Architecture Decision Records](./docs/adr/index.md)
