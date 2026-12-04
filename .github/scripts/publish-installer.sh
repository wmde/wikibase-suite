#!/usr/bin/env bash
# shellcheck source-path=SCRIPTDIR

set -euo pipefail

# shellcheck source=preview-branch-tag.sh
source "$(dirname "${BASH_SOURCE[0]}")/preview-branch-tag.sh"

readonly INSTALLER_REPOSITORY="wmde/wikibase-suite-install"
readonly PAGES_ROOT="https://wmde.github.io/wikibase-suite-install"
readonly STATE_DIR="${RUNNER_TEMP:-/tmp}/wikibase-suite-installer"
readonly PREVIEW_PAYLOAD_PATH="$STATE_DIR/preview-dispatch.json"
readonly BRANCH_CLEANUP_PAYLOAD_PATH="$STATE_DIR/branch-cleanup-dispatch.json"
readonly RELEASE_PAYLOAD_PATH="$STATE_DIR/release-dispatch.json"

validate_origin_repository() {
  case "${ORIGIN_REPOSITORY:-}" in
    wmde/wikibase-suite) ;;
    *)
      echo "Unexpected origin repository: ${ORIGIN_REPOSITORY:-unset}" >&2
      exit 1
      ;;
  esac
}

dispatch_payload() {
  local payload_path="$1"
  [[ -s "$payload_path" ]] || {
    echo "No installer publication payload found at $payload_path." >&2
    exit 1
  }
  gh api --method POST \
    "repos/$INSTALLER_REPOSITORY/dispatches" \
    --input "$payload_path"
}

wait_for_publication() {
  local url="$1"
  local expected="$2"
  local description="$3"
  local content

  echo "Waiting for $description at $url..."
  for _ in {1..60}; do
    if content="$(curl --location --connect-timeout 3 --max-time 5 --fail --silent --show-error "$url" 2>/dev/null)" &&
      grep -Fq "$expected" <<< "$content"; then
      echo "Published $description."
      return
    fi
    sleep 5
  done
  echo "Timed out waiting for $description at $url." >&2
  exit 1
}

cleanup_branch() {
  validate_origin_repository
  git check-ref-format "refs/heads/$SOURCE_BRANCH"

  mkdir -p "$STATE_DIR"
  jq -n \
    --arg origin_repository "$ORIGIN_REPOSITORY" \
    --arg branch "$SOURCE_BRANCH" \
    --arg image_tag "$(preview_branch_tag "$SOURCE_BRANCH")" \
    '{
      event_type: "cleanup-branch-installation",
      client_payload: {
        schemaVersion: 1,
        operation: "delete-branch",
        originRepository: $origin_repository,
        sourceRepository: $origin_repository,
        branch: $branch,
        imageTag: $image_tag
      }
    }' > "$BRANCH_CLEANUP_PAYLOAD_PATH"
  dispatch_payload "$BRANCH_CLEANUP_PAYLOAD_PATH"
}

# CI invokes this after moving the aliases for each successful image.
prepare_preview() {
  validate_origin_repository
  if [[ "${PREVIEW_TARGET:-}" != branch:* ]]; then
    echo "Expected a branch preview target." >&2
    exit 1
  fi
  local branch="${PREVIEW_TARGET#branch:}"
  git check-ref-format "refs/heads/$branch"
  [[ "${SOURCE_COMMIT:-}" =~ ^[0-9a-f]{40}$ ]] || {
    echo "Invalid preview source commit." >&2
    exit 1
  }
  [[ "${BUILD_TAG:-}" =~ ^dev-([1-9][0-9]*)-([1-9][0-9]*)$ ]] || {
    echo "Expected the CI run image tag dev-RUN-ATTEMPT." >&2
    exit 1
  }
  local build_run_id="${BASH_REMATCH[1]}"
  local build_attempt="${BASH_REMATCH[2]}"
  local build_run
  build_run="$(gh api "repos/$ORIGIN_REPOSITORY/actions/runs/$build_run_id")"
  if ! jq -e --arg branch "$branch" --arg commit "$SOURCE_COMMIT" --arg repo "$ORIGIN_REPOSITORY" \
      '.name == "Build and Test" and .head_branch == $branch and .head_sha == $commit and
        .head_repository.full_name == $repo and (.event | IN("push", "workflow_dispatch", "pull_request"))' \
      <<< "$build_run" >/dev/null; then
    echo "The CI run does not belong to the requested branch and commit." >&2
    exit 1
  fi
  if ! gh api "repos/$ORIGIN_REPOSITORY/actions/runs/$build_run_id/attempts/$build_attempt/jobs" \
      --paginate | jq -es 'any(.[].jobs[]; .name == "Tag successful CI images" and
        any(.steps[]; .name == "Preview aliases are ready" and .conclusion == "success"))' >/dev/null; then
    echo "The CI run has no published preview aliases." >&2
    exit 1
  fi
  mkdir -p "$STATE_DIR"
  local image_tag
  image_tag="$(preview_branch_tag "$branch")"
  jq -n \
    --arg origin_repository "$ORIGIN_REPOSITORY" \
    --arg branch "$branch" \
    --arg image_tag "$image_tag" \
    --arg commit "$SOURCE_COMMIT" \
    '{event_type: "publish-preview-checkpoint", client_payload: {
      schemaVersion: 1, operation: "preview-checkpoint", originRepository: $origin_repository,
      sourceRepository: $origin_repository, branch: $branch, imageTag: $image_tag, commit: $commit
    }}' \
    > "$PREVIEW_PAYLOAD_PATH"
}

dispatch_preview() {
  dispatch_payload "$PREVIEW_PAYLOAD_PATH"
  local commit image_tag
  commit="$(jq -r '.client_payload.commit' "$PREVIEW_PAYLOAD_PATH")"
  image_tag="$(jq -r '.client_payload.imageTag' "$PREVIEW_PAYLOAD_PATH")"
  local installer_url="$PAGES_ROOT/branch/${image_tag#branch-}"
  local page_url="${installer_url}.html"
  wait_for_publication "$installer_url" "export WBS_REF='$commit'" "preview installer"
  wait_for_publication "$page_url" "/commit/$commit" "preview page"
  printf 'page_url=%s\n' "$page_url" >> "$GITHUB_OUTPUT"
}

link_preview_to_pr() {
  [[ "$PR_NUMBER" =~ ^[1-9][0-9]*$ ]] || return 0
  local environment="Installer preview (PR #$PR_NUMBER)"
  local deployments="repos/$GITHUB_REPOSITORY/deployments"
  local deployment_id
  # GitHub hides the link when the deployment is for an older PR commit.
  deployment_id="$(gh api "$deployments" --method GET -f environment="$environment" \
    -f sha="$SOURCE_COMMIT" -F per_page=1 --jq '.[0].id // empty')"
  if [[ -n "$deployment_id" ]]; then
    local state
    state="$(gh api "$deployments/$deployment_id/statuses" --method GET \
      -F per_page=1 --jq '.[0].state // empty')"
    if [[ "$state" == success ]]; then return 0; fi
  fi

  local pr_head expected_head
  pr_head="$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR_NUMBER" \
    --jq 'select(.state == "open") | [.head.repo.full_name, .head.ref, .head.sha] | @tsv')"
  expected_head="$(printf '%s\t%s\t%s' "$GITHUB_REPOSITORY" "${PREVIEW_TARGET#branch:}" "$SOURCE_COMMIT")"
  if [[ "$pr_head" != "$expected_head" ]]; then return 0; fi
  if [[ -z "$deployment_id" ]]; then
    deployment_id="$(gh api "$deployments" --method POST -f ref="$SOURCE_COMMIT" \
      -f environment="$environment" -F auto_merge=false -F 'required_contexts[]' --jq '.id')"
  fi
  gh api "$deployments/$deployment_id/statuses" --method POST --silent \
    -f state=success -f description='Preview installer available' -f environment_url="$PREVIEW_PAGE" \
    -f log_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
}

publish_release() {
  validate_origin_repository

  local release_ref="${RELEASE_REF:-}"
  [[ "$release_ref" =~ ^wbs@([0-9]+\.[0-9]+\.[0-9]+)$ ]] || {
    echo "Expected a WBS release tag: $release_ref." >&2
    exit 1
  }
  local version="${BASH_REMATCH[1]}"
  git rev-parse --verify --quiet "refs/tags/$release_ref" >/dev/null || {
    echo "Release tag $release_ref was not created." >&2
    exit 1
  }

  mkdir -p "$STATE_DIR"
  jq -n \
    --arg event_type publish-release \
    --arg origin_repository "$ORIGIN_REPOSITORY" \
    --arg source_repository "$ORIGIN_REPOSITORY" \
    --arg version "$version" \
    '{
      event_type: $event_type,
      client_payload: {
        schemaVersion: 1,
        originRepository: $origin_repository,
        sourceRepository: $source_repository,
        version: $version
      }
    }' > "$RELEASE_PAYLOAD_PATH"

  dispatch_payload "$RELEASE_PAYLOAD_PATH"
  local expected="export WBS_REF='$release_ref'"
  wait_for_publication "$PAGES_ROOT/$version" "$expected" \
    "Wikibase Suite $version installer"
}

case "${1:-}" in
  prepare-preview) prepare_preview ;;
  dispatch-preview) dispatch_preview ;;
  link-preview-to-pr) link_preview_to_pr ;;
  cleanup-branch) cleanup_branch ;;
  publish-release) publish_release ;;
  *)
    echo "Usage: $0 {prepare-preview|dispatch-preview|link-preview-to-pr|cleanup-branch|publish-release}" >&2
    exit 2
    ;;
esac
