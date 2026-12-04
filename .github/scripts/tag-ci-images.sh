#!/usr/bin/env bash
# shellcheck source-path=SCRIPTDIR

set -euo pipefail

# shellcheck source=preview-branch-tag.sh
source "$(dirname "${BASH_SOURCE[0]}")/preview-branch-tag.sh"
branch_tag="$(preview_branch_tag "$SOURCE_BRANCH")"

head="$(git ls-remote "https://github.com/$GITHUB_REPOSITORY.git" "refs/heads/$SOURCE_BRANCH" | cut -f1)"
if [[ "$head" != "$SOURCE_COMMIT" ]]; then
  echo 'The source branch moved before tagging. Its CI aliases were left alone.'
  exit 0
fi

image_available() {
  docker buildx imagetools inspect "$1" >/dev/null 2>&1
}

ready=true
promoted=false
while IFS= read -r name; do
  image="$CI_IMAGE_REGISTRY/$name"
  if [[ "$MULTI_PLATFORM" == true ]]; then
    sources=("$image:$BUILD_TAG-amd64" "$image:$BUILD_TAG-arm64")
  else
    sources=("$image:$BUILD_TAG-amd64")
  fi

  if image_available "${sources[0]}" &&
     { [[ "$MULTI_PLATFORM" != true ]] || image_available "${sources[1]}"; }; then
    tags=(--tag "$image:$branch_tag")
    if [[ -n "$PR_NUMBER" ]]; then tags+=(--tag "$image:pr-$PR_NUMBER"); fi
    docker buildx imagetools create --prefer-index=false "${tags[@]}" "${sources[@]}"
    promoted=true
  elif ! image_available "$image:$branch_tag"; then
    ready=false
  fi
done < <(jq -r '.[]' <<< "$IMAGES")

if [[ "$ready" != true || "$promoted" != true ]]; then exit 0; fi
echo 'ready=true' >> "$GITHUB_OUTPUT"
