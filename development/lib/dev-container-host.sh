#!/usr/bin/env bash

# Source on the host from development/ to launch the shared dev container.
load_dev_environment() {
  # Local development overrides are optional, but Docker Compose requires the
  # configured env file to exist.
  [ -f "local.env" ] || touch local.env
  # shellcheck disable=SC1091
  source local.env

  # Public cache records produced by CI accelerate source builds without requiring
  # registry credentials. Set BUILD_CACHE_REGISTRY to an empty value to opt out.
  if [[ -z "${BUILD_CACHE_REGISTRY+x}" ]]; then
    BUILD_CACHE_REGISTRY="ghcr.io/wmde/wikibase"
  fi
  export BUILD_CACHE_REGISTRY
}

dev_image_sha256() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$@"
  else
    shasum -a 256 "$@"
  fi
}

run_dev_container() {
  local image_fingerprint installed_fingerprint builder_name cache_registry cache_scope
  local cache_ref legacy_cache_ref create_output
  local -a bake_args compose_run_args

  # Host and CI execution use the same wbs-dev image.
  docker network create wbs-dev > /dev/null 2>&1 || true

  WBS_DEV_IMAGE=${WBS_DEV_IMAGE:-wbs-dev:latest}
  export WBS_DEV_IMAGE

  image_fingerprint=$(
    dev_image_sha256 \
      docker-bake.hcl \
      Dockerfile \
      .dockerignore \
      package.json \
      pnpm-lock.yaml \
      pnpm-workspace.yaml \
      images/wbs-tools/package.json |
      dev_image_sha256 |
      cut -d ' ' -f 1
  )
  installed_fingerprint=$(docker image inspect \
    --format '{{ index .Config.Labels "org.wikibase-suite.wbs-dev.fingerprint" }}' \
    "$WBS_DEV_IMAGE" 2>/dev/null || true)

  if [[ "${WBS_DEV_NO_CACHE:-false}" == true ]] ||
    [[ "$installed_fingerprint" != "$image_fingerprint" ]]; then
    bake_args=(--progress quiet)

    if [[ "${WBS_DEV_NO_CACHE:-false}" == true ]]; then
      bake_args+=(--no-cache --pull)
    fi

    if [[ -n "$BUILD_CACHE_REGISTRY" ]]; then
      builder_name=wbs-dev-builder
      cache_registry=${BUILD_CACHE_REGISTRY%/}
      cache_scope=${BUILD_CACHE_SCOPE:-$(docker info --format '{{.OSType}}-{{.Architecture}}')}
      cache_scope=${cache_scope//\//-}
      cache_scope=${cache_scope//,/_}
      cache_scope=${cache_scope//aarch64/arm64}
      cache_scope=${cache_scope//x86_64/amd64}
      cache_ref="${cache_registry}/wbs-dev:buildcache-${cache_scope}"
      legacy_cache_ref="${cache_registry}/wbs-dev:buildcache"

      bake_args+=(--builder "$builder_name")
      if [[ "${WBS_DEV_NO_CACHE:-false}" != true ]]; then
        bake_args+=(
          --set "wbs-dev.cache-from=type=registry,ref=${cache_ref}"
          --set "wbs-dev.cache-from+=type=registry,ref=${legacy_cache_ref}"
        )
      fi
      if [[ "${BUILD_CACHE_PUSH:-false}" == true ]]; then
        bake_args+=(
          --set "wbs-dev.cache-to=type=registry,ref=${cache_ref},mode=max,ignore-error=true"
        )
      fi

      if ! docker buildx inspect "$builder_name" >/dev/null 2>&1; then
        if ! create_output=$(docker buildx create \
          --name "$builder_name" \
          --driver docker-container 2>&1); then
          docker buildx inspect "$builder_name" >/dev/null 2>&1 || {
            printf '%s\n' "$create_output" >&2
            exit 1
          }
        fi
      fi
      docker buildx inspect "$builder_name" --bootstrap >/dev/null
    fi

    env \
      WBS_DEV_IMAGE="$WBS_DEV_IMAGE" \
      WBS_DEV_IMAGE_FINGERPRINT="$image_fingerprint" \
      docker buildx bake "${bake_args[@]}" wbs-dev >/dev/null
  fi

  compose_run_args=(--progress quiet run --rm)
  # Interactive commands need the host terminal forwarded so prompt libraries can
  # enable raw mode and interpret arrow keys. Non-interactive runs must disable
  # Compose's TTY allocation explicitly.
  if [[ ! -t 0 || ! -t 1 ]]; then
    compose_run_args+=(--no-TTY)
  fi
  exec docker compose "${compose_run_args[@]}" "$@"
}
