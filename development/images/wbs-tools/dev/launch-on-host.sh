#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
# shellcheck source-path=SCRIPTDIR source=../../../lib/dev-container-host.sh
source lib/dev-container-host.sh
load_dev_environment

entrypoint=images/wbs-tools/dev/run-in-container.sh
installer_entrypoint=images/wbs-tools/dev/installer-in-container.ts
container_args=(
  --env WBS_DIR --env ENV_FILE_PATH --env WBS_STATE_DIR
  --env WBS_LOG_PATH --env INSTALLATION_LOG_PATH
)
# Let the installation's Compose file choose its project unless overridden.
if [[ -v COMPOSE_PROJECT_NAME ]]; then
  container_args+=(--env "COMPOSE_PROJECT_NAME=$COMPOSE_PROJECT_NAME")
fi
# Bind the instance at its host path for the Docker daemon.
if [[ "$WBS_DIR" != "$(cd .. && pwd)" ]]; then
  container_args+=(--volume "$WBS_DIR:$WBS_DIR:z")
fi

if [[ "${1:-}" == install ]]; then
  web=false
  for argument in "${@:2}"; do
    case "$argument" in
      --web) web=true ;;
      --help|-h) web=false; break ;;
      --) break ;;
    esac
  done
  if [[ "$web" == true ]]; then
    entrypoint=$installer_entrypoint
    installer_port=${WBS_INSTALLER_PORT:-8888}
    export WBS_INSTALLER_WORKER_CONTAINER_NAME="wbs-dev-installer-worker-$$-$RANDOM"
    container_args+=(
      --publish "$installer_port:443" --env "WBS_INSTALLER_PORT=$installer_port"
      --env WBS_INSTALLER_WORKER_CONTAINER_NAME
    )
  fi
fi

if [[ -f /.dockerenv ]]; then
  if [[ "$entrypoint" == "$installer_entrypoint" ]]; then
    exec tsx "$entrypoint" "$@"
  fi
  exec bash "$entrypoint" "$@"
fi

# The override belongs to the Suite instance, while the dev container uses its own project.
unset COMPOSE_PROJECT_NAME
if [[ "$entrypoint" == "$installer_entrypoint" ]]; then
  # The worker runs in a separate container. Clean up this run's worker on interruption.
  trap 'docker rm -fv "$WBS_INSTALLER_WORKER_CONTAINER_NAME" >/dev/null 2>&1 || true' EXIT
  ( run_dev_container "${container_args[@]}" wbs-dev -c 'exec tsx "$@"' -- "$entrypoint" "$@" )
else
  run_dev_container "${container_args[@]}" wbs-dev "$entrypoint" "$@"
fi
