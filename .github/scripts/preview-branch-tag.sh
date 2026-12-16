#!/usr/bin/env bash

preview_branch_tag() {
  local branch="$1"
  local tag
  tag="$(printf '%s' "${branch//\//--}" | LC_ALL=C tr -c 'A-Za-z0-9._-' '-')"
  printf 'branch-%s\n' "${tag:0:121}"
}
