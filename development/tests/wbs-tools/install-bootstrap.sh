#!/usr/bin/env bash
set -euo pipefail

# Exercise the real bootstrap against local Git remotes. Each fixture launcher
# records the selected WBS Tools image and the arguments passed to the installer.
TEST_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$TEST_DIR/../../.." && pwd)"
if [[ -n "${HOST_PWD:-}" ]]; then
  # The nested Docker daemon resolves bind mounts on the host.
  mkdir -p "$REPO_DIR/development/tests/wbs-tools/tmp"
  TEST_ROOT="$(mktemp -d "$REPO_DIR/development/tests/wbs-tools/tmp/bootstrap.XXXXXX")"
  HOST_REPO_DIR="$(cd "$HOST_PWD" && pwd)"
  HOST_TEST_ROOT="${TEST_ROOT/#$REPO_DIR/$HOST_REPO_DIR}"
else
  TEST_ROOT="$(mktemp -d)"
  HOST_TEST_ROOT="$TEST_ROOT"
fi

cleanup() {
  rm -r "$TEST_ROOT"
}
trap cleanup EXIT

create_commit() {
  local fixture_repo="$1"
  local version="$2"
  local tools_image="${3:-wikibase/wbs-tools:1.0.0}"

  mkdir -p "$fixture_repo/.wbs"
  printf 'WBS_VERSION=%s\nWBS_TOOLS_IMAGE=%s\n' \
    "$version" "$tools_image" > "$fixture_repo/.wbs/version"
  git -C "$fixture_repo" add .wbs/version
  git -C "$fixture_repo" commit -q -m "WBS $version"
}

create_fixture_remote() {
  local fixture_name="$1"
  local fixture_repo="$TEST_ROOT/$fixture_name"
  local fixture_remote="$TEST_ROOT/$fixture_name.git"

  git init -q "$fixture_repo"
  git -C "$fixture_repo" config user.email "installer-test@example.invalid"
  git -C "$fixture_repo" config user.name "WBS tools test"

  mkdir -p "$fixture_repo/scripts"
  # shellcheck disable=SC2016 # The generated fixture expands these variables when invoked.
  printf '#!/usr/bin/env bash\nif [[ -z "${WBS_TOOLS_IMAGE:-}" ]]; then source "$WBS_DIR/.wbs/version"; fi\nprintf "%%s\\n" "$WBS_TOOLS_IMAGE" > "$WBS_DIR/wbs-tools-image"\nprintf "%%s\\n" "$@" > "$WBS_DIR/wbs-invocation"\n' > "$fixture_repo/scripts/run-wbs-tools.sh"
  chmod +x "$fixture_repo/scripts/run-wbs-tools.sh"
  git -C "$fixture_repo" add scripts/run-wbs-tools.sh

  create_commit "$fixture_repo" "1.9.0" "wikibase/wbs-tools:0.9.0"
  git -C "$fixture_repo" tag 'wbs@1.9.0'

  create_commit "$fixture_repo" "1.10.0"
  git -C "$fixture_repo" tag 'wbs@1.10.0'

  create_commit "$fixture_repo" "2.0.0-rc.1"
  git -C "$fixture_repo" tag 'wbs@2.0.0-rc.1'
  git -C "$fixture_repo" tag 'wbs@not-semver'

  git -C "$fixture_repo" branch release/wbs-1
  git -C "$fixture_repo" branch feature/preview
  git clone -q --bare "$fixture_repo" "$fixture_remote"
  printf '%s' "$fixture_remote"
}

run_bootstrap() {
  local case_name="$1"
  local fixture_remote="$2"
  shift 2

  local case_dir="$TEST_ROOT/$case_name"
  local host_case_dir="$HOST_TEST_ROOT/$case_name"
  local host_fixture_remote="${fixture_remote/#$TEST_ROOT/$HOST_TEST_ROOT}"
  mkdir -p "$case_dir/bootstrap"
  cp "$REPO_DIR/install" "$case_dir/bootstrap/install"

  local bootstrap_image="${WBS_TEST_IMAGE_REGISTRY:-wikibase}/wbs-tools:${WBS_TEST_IMAGE_TAG:-latest}"
  if [[ "${WBS_TEST_USE_INSTALL_DEFAULT:-false}" == true ]]; then
    local install_default_image
    install_default_image="$(sed -n 's/^WBS_TOOLS_IMAGE=//p' "$REPO_DIR/.wbs/version")"
    sed "s|$install_default_image|$bootstrap_image|" \
      "$case_dir/bootstrap/install" > "$case_dir/bootstrap/install.tmp"
    mv "$case_dir/bootstrap/install.tmp" "$case_dir/bootstrap/install"
  fi

  local installer_input=/dev/null
  local -a installer_command=(bash "$case_dir/bootstrap/install")
  if [[ "${WBS_TEST_INSTALL_FROM_STDIN:-false}" == true ]]; then
    installer_input="$case_dir/bootstrap/install"
    installer_command=(bash -s --)
  fi

  if [[ "${WBS_TEST_USE_INSTALL_DEFAULT:-false}" == true ]]; then
    env -u WBS_TOOLS_IMAGE \
      WBS_DIR="$case_dir/wikibase-suite" \
      WBS_DOCKER_DIR="$host_case_dir/wikibase-suite" \
      WBS_REPO_URL="$fixture_remote" \
      WBS_DOCKER_REPO_URL="$host_fixture_remote" \
      WBS_REF="${WBS_REF:-}" \
      WBS_TOOLS_SKIP_PULL=true \
      WBS_SKIP_DEPENDENCY_INSTALLS=true \
      "${installer_command[@]}" "$@" < "$installer_input"
  else
    WBS_DIR="$case_dir/wikibase-suite" \
      WBS_DOCKER_DIR="$host_case_dir/wikibase-suite" \
      WBS_REPO_URL="$fixture_remote" \
      WBS_DOCKER_REPO_URL="$host_fixture_remote" \
      WBS_REF="${WBS_REF:-}" \
      WBS_TOOLS_IMAGE="$bootstrap_image" \
      WBS_TOOLS_SKIP_PULL=true \
      WBS_SKIP_DEPENDENCY_INSTALLS=true \
      "${installer_command[@]}" "$@" < "$installer_input"
  fi
}

fixture_remote="$(create_fixture_remote releases)"

# Default installs select the highest stable tag and track its release branch.
run_bootstrap latest "$fixture_remote"
grep -q '^WBS_VERSION=1.10.0$' "$TEST_ROOT/latest/wikibase-suite/.wbs/version"
grep -qx "${WBS_TEST_IMAGE_REGISTRY:-wikibase}/wbs-tools:${WBS_TEST_IMAGE_TAG:-latest}" \
  "$TEST_ROOT/latest/wikibase-suite/wbs-tools-image"
grep -qx 'install' "$TEST_ROOT/latest/wikibase-suite/wbs-invocation"
grep -qx -- '--web' "$TEST_ROOT/latest/wikibase-suite/wbs-invocation"
test -f "$TEST_ROOT/latest/wikibase-suite/.wbs/logs/wbs.log"
grep -q '===== Bootstrap =====' "$TEST_ROOT/latest/wikibase-suite/.wbs/logs/wbs.log"
stable_checkout="$TEST_ROOT/latest/wikibase-suite"
test "$(git -C "$stable_checkout" rev-parse --abbrev-ref HEAD)" = 'release/wbs-1'
test "$(git -C "$stable_checkout" rev-parse --abbrev-ref '@{upstream}')" = 'origin/release/wbs-1'
test "$(git -C "$stable_checkout" rev-parse HEAD)" = "$(git --git-dir="$fixture_remote" rev-parse 'wbs@1.10.0^{commit}')"
test ! -e "$stable_checkout/docker-compose.override.yml"

# Piped installs select the same release and launch the browser installer.
WBS_TEST_INSTALL_FROM_STDIN=true \
  run_bootstrap piped "$fixture_remote"
grep -q '^WBS_VERSION=1.10.0$' "$TEST_ROOT/piped/wikibase-suite/.wbs/version"
grep -qx -- '--web' "$TEST_ROOT/piped/wikibase-suite/wbs-invocation"

# An explicit tag selects that release and forwards the installer options.
WBS_REF='wbs@1.9.0' \
  run_bootstrap explicit "$fixture_remote" --local --debug
grep -q '^WBS_VERSION=1.9.0$' "$TEST_ROOT/explicit/wikibase-suite/.wbs/version"
grep -qx -- '--local' "$TEST_ROOT/explicit/wikibase-suite/wbs-invocation"
grep -qx -- '--debug' "$TEST_ROOT/explicit/wikibase-suite/wbs-invocation"

# A commit SHA checks out the exact revision.
commit_ref="$(git --git-dir="$fixture_remote" rev-parse 'refs/tags/wbs@1.9.0^{commit}')"
WBS_REF="$commit_ref" run_bootstrap commit "$fixture_remote"
test "$(git -C "$TEST_ROOT/commit/wikibase-suite" rev-parse HEAD)" = "$commit_ref"

# A preview tracks its source branch at the published commit and saves the
# preview tag for image selection during installation.
WBS_REF="$commit_ref" WBS_SOURCE_BRANCH='feature/preview' WBS_PREVIEW_TAG='pr-942' \
  run_bootstrap tracking "$fixture_remote"
preview_checkout="$TEST_ROOT/tracking/wikibase-suite"
test "$(git -C "$preview_checkout" rev-parse HEAD)" = "$commit_ref"
test "$(git -C "$preview_checkout" rev-parse --abbrev-ref HEAD)" = 'feature/preview'
test "$(git -C "$preview_checkout" rev-parse --abbrev-ref '@{upstream}')" = 'origin/feature/preview'
grep -qx 'WBS_PREVIEW_TAG=pr-942' "$preview_checkout/.wbs/install.env"
test ! -e "$preview_checkout/docker-compose.override.yml"
test ! -e "$preview_checkout/.wbs/images.override.yml"

# A tag-only remote exercises the fallback to a detached checkout.
historical_remote="$TEST_ROOT/historical.git"
git init -q --bare "$historical_remote"
git --git-dir="$historical_remote" fetch --quiet --no-tags "$fixture_remote" \
  'refs/tags/wbs@1.9.0:refs/tags/wbs@1.9.0'
WBS_REF='wbs@1.9.0' run_bootstrap branch-missing "$historical_remote"
historical_checkout="$TEST_ROOT/branch-missing/wikibase-suite"
test "$(git -C "$historical_checkout" rev-parse HEAD)" = "$commit_ref"
test "$(git -C "$historical_checkout" rev-parse --abbrev-ref HEAD)" = HEAD

# After bootstrapping with the default image, use the checkout's WBS Tools pin.
WBS_TEST_USE_INSTALL_DEFAULT=true \
  WBS_REF='wbs@1.9.0' run_bootstrap checkout-pin "$fixture_remote"
grep -qx 'wikibase/wbs-tools:0.9.0' \
  "$TEST_ROOT/checkout-pin/wikibase-suite/wbs-tools-image"

# A remote with only prerelease tags fails stable release selection.
prerelease_repo="$TEST_ROOT/prerelease-only"
prerelease_remote="$TEST_ROOT/prerelease-only.git"
git init -q "$prerelease_repo"
git -C "$prerelease_repo" config user.email "installer-test@example.invalid"
git -C "$prerelease_repo" config user.name "WBS tools test"
mkdir -p "$prerelease_repo/scripts"
printf '#!/usr/bin/env bash\nexit 0\n' > "$prerelease_repo/scripts/run-wbs-tools.sh"
chmod +x "$prerelease_repo/scripts/run-wbs-tools.sh"
git -C "$prerelease_repo" add scripts/run-wbs-tools.sh
create_commit "$prerelease_repo" "2.0.0-rc.1"
git -C "$prerelease_repo" tag 'wbs@2.0.0-rc.1'
git clone -q --bare "$prerelease_repo" "$prerelease_remote"

if run_bootstrap no-stable "$prerelease_remote" >"$TEST_ROOT/no-stable.log" 2>&1; then
  echo "Expected bootstrap without a stable release to fail."
  exit 1
fi
grep -q 'No stable Wikibase Suite release was found' "$TEST_ROOT/no-stable.log"

# An existing checkout installs in place using its own WBS Tools pin.
local_checkout="$TEST_ROOT/local-checkout"
mkdir -p "$local_checkout/scripts"
git init -q "$local_checkout"
cp "$REPO_DIR/install" "$local_checkout/install"
# shellcheck disable=SC2016 # The generated fixture expands these variables when invoked.
printf '#!/usr/bin/env bash\nif [[ -z "${WBS_TOOLS_IMAGE:-}" ]]; then source "$WBS_DIR/.wbs/version"; fi\nprintf "%%s\\n" "$WBS_TOOLS_IMAGE" > "$WBS_DIR/wbs-tools-image"\nprintf "%%s\\n" "$@" > "$WBS_DIR/wbs-invocation"\n' > "$local_checkout/scripts/run-wbs-tools.sh"
chmod +x "$local_checkout/scripts/run-wbs-tools.sh"
mkdir -p "$local_checkout/.wbs"
printf 'WBS_VERSION=1.10.0\nWBS_TOOLS_IMAGE=wikibase/wbs-tools:1.0.0\n' \
  > "$local_checkout/.wbs/version"
WBS_REPO_URL="$TEST_ROOT/missing.git" WBS_REF='' \
  WBS_SKIP_DEPENDENCY_INSTALLS=true bash "$local_checkout/install"
grep -qx -- '--web' "$local_checkout/wbs-invocation"
grep -qx 'wikibase/wbs-tools:1.0.0' "$local_checkout/wbs-tools-image"

echo "WBS bootstrap selection tests passed"
