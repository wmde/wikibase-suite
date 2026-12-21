#!/usr/bin/env bash
set -euo pipefail

# Callers start this script in the mounted development directory.
entrypoint="$PWD/images/wbs-tools/wbs.ts"
export WBS_TOOLS_VERSION=source

# Trust the checkout at its host path for this invocation. The dev image
# already trusts the same checkout at /workspace.
git_config_index=${GIT_CONFIG_COUNT:-0}
export "GIT_CONFIG_KEY_$git_config_index=safe.directory"
export "GIT_CONFIG_VALUE_$git_config_index=$WBS_DIR"
export GIT_CONFIG_COUNT=$((git_config_index + 1))

cd "$WBS_DIR"
exec tsx "$entrypoint" "$@"
