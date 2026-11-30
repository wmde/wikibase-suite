#!/usr/bin/env bash

set -euo pipefail

if [[ "$SOURCE_BRANCH" == main || "$SOURCE_BRANCH" =~ ^release/wbs-[1-9][0-9]*$ ]]; then
  branch_tag="branch-${SOURCE_BRANCH//\//-}"
else
  slug="$(printf '%s' "$SOURCE_BRANCH" | tr -c 'A-Za-z0-9._-' '-')"
  branch_hash="$(printf '%s' "$SOURCE_BRANCH" | git hash-object --stdin)"
  branch_tag="branch-${slug:0:90}-${branch_hash:0:12}"
fi

head="$(git ls-remote "https://github.com/$GITHUB_REPOSITORY.git" "refs/heads/$SOURCE_BRANCH" | cut -f1)"
if [[ "$head" != "$SOURCE_COMMIT" ]]; then
  echo 'The source branch moved before tagging. Its CI aliases were left alone.'
  exit 0
fi

preview_tag="$branch_tag"
if [[ -n "$PR_NUMBER" ]]; then
  preview_tag="pr-$PR_NUMBER"
fi

image_available() {
  docker buildx imagetools inspect "$1" >/dev/null 2>&1
}

ready=true
promoted=false
tools_promoted=false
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
    if [[ -n "$PR_NUMBER" ]]; then tags+=(--tag "$image:$preview_tag"); fi
    docker buildx imagetools create --prefer-index=false "${tags[@]}" "${sources[@]}"
    promoted=true
    if [[ "$name" == wbs-tools ]]; then tools_promoted=true; fi
  elif ! image_available "$image:$preview_tag"; then
    ready=false
  fi
done < <(jq -r '.[]' <<< "$IMAGES")

if [[ "$ready" != true || "$promoted" != true ]]; then exit 0; fi

# An alias left behind by the previous publisher may contain Tools from before
# this checkout accepted --preview-tag. Seed Tools before switching its URL.
if [[ "$tools_promoted" != true ]] &&
   ! curl --fail --silent --show-error --max-time 10 \
     "https://wmde.github.io/wikibase-suite-install/$preview_tag" | grep -Fxq "export WBS_PREVIEW_TAG='$preview_tag'"; then
  echo 'Waiting for a successful WBS Tools build before publishing this preview.'
  exit 0
fi
echo 'ready=true' >> "$GITHUB_OUTPUT"
