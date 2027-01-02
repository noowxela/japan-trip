#!/usr/bin/env bash
# Bump the patch version on main, tag it, and publish a GitHub release.
# Usage: scripts/bump-version.sh
#
# Each attempt:
#   1. Reset to the latest origin/main (a concurrent merge may have landed)
#   2. If that tip is already tagged with package.json's version, stop
#   3. Refuse to continue when the next tag exists but is not on main
#   4. npm version patch, build notes, push commit+tag atomically
#   5. If the push is rejected because main moved, retry from step 1
set -euo pipefail

MAX_ATTEMPTS="${BUMP_MAX_ATTEMPTS:-5}"
NOTES_FILE="${BUMP_NOTES_FILE:-notes.md}"

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

package_version() {
  node -p "require('./package.json').version"
}

next_patch_tag() {
  node -e '
    const version = require("./package.json").version;
    const parts = version.split(".").map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n) || n < 0)) {
      console.error("package.json version is not a plain X.Y.Z semver: " + version);
      process.exit(1);
    }
    process.stdout.write("v" + parts[0] + "." + parts[1] + "." + (parts[2] + 1));
  '
}

sync_main() {
  git fetch --force --prune --prune-tags --tags origin main
  git checkout -B main origin/main
  git reset --hard origin/main
  rm -f "${NOTES_FILE}"
}

# Prints the commit SHA a remote tag peels to, or nothing if the tag is absent.
remote_tag_commit() {
  local tag="$1"
  local peeled plain
  peeled="$(git ls-remote origin "refs/tags/${tag}^{}" | awk 'NR == 1 { print $1 }')"
  if [ -n "${peeled}" ]; then
    printf '%s\n' "${peeled}"
    return 0
  fi
  plain="$(git ls-remote origin "refs/tags/${tag}" | awk 'NR == 1 { print $1 }')"
  if [ -n "${plain}" ]; then
    printf '%s\n' "${plain}"
  fi
}

fetch_tag() {
  local tag="$1"
  git fetch --force origin "refs/tags/${tag}:refs/tags/${tag}"
}

fail_stray_or_conflict_tag() {
  local tag="$1"
  local sha="$2"
  if git merge-base --is-ancestor "${sha}" origin/main; then
    echo "Tag ${tag} already exists and points to ${sha}, which is on main." >&2
    echo "Refusing to recreate or move it. If the GitHub release is missing, create it from that tag." >&2
  else
    echo "Tag ${tag} already exists and points to ${sha}, which is not on main." >&2
    echo "A previous bump likely pushed the tag after the branch update was rejected." >&2
    echo "Delete the stray tag, then rerun this workflow. This script will not delete tags." >&2
  fi
  exit 1
}

ensure_release() {
  local tag="$1"
  local prev
  if gh release view "${tag}" >/dev/null 2>&1; then
    return 0
  fi
  prev="$(git describe --tags --abbrev=0 "${tag}^" 2>/dev/null || true)"
  bash scripts/release-notes.sh "${tag}" "${prev}" > "${NOTES_FILE}"
  gh release create "${tag}" --title "${tag}" --notes-file "${NOTES_FILE}"
}

# 0 = tip already released, 1 = need a bump, other = hard failure
tip_release_state() {
  local current_tag sha head
  current_tag="v$(package_version)"
  sha="$(remote_tag_commit "${current_tag}")"
  if [ -z "${sha}" ]; then
    return 1
  fi
  fetch_tag "${current_tag}"
  sha="$(git rev-parse "${current_tag}^{commit}")"
  if ! git merge-base --is-ancestor "${sha}" origin/main; then
    fail_stray_or_conflict_tag "${current_tag}" "${sha}"
  fi
  head="$(git rev-parse origin/main)"
  if [ "${sha}" = "${head}" ]; then
    return 0
  fi
  return 1
}

assert_next_tag_available() {
  local tag="$1"
  local sha
  sha="$(remote_tag_commit "${tag}")"
  if [ -z "${sha}" ]; then
    return 0
  fi
  fetch_tag "${tag}"
  sha="$(git rev-parse "${tag}^{commit}")"
  fail_stray_or_conflict_tag "${tag}" "${sha}"
}

attempt=1
while [ "${attempt}" -le "${MAX_ATTEMPTS}" ]; do
  echo "Bump attempt ${attempt}/${MAX_ATTEMPTS}"
  sync_main

  set +e
  tip_release_state
  tip_state=$?
  set -e
  if [ "${tip_state}" -eq 0 ]; then
    current_tag="v$(package_version)"
    echo "origin/main is already ${current_tag}; skipping a new bump."
    ensure_release "${current_tag}"
    exit 0
  fi
  if [ "${tip_state}" -ne 1 ]; then
    exit "${tip_state}"
  fi

  NEXT_TAG="$(next_patch_tag)"
  assert_next_tag_available "${NEXT_TAG}"

  VERSION="$(npm version patch -m 'chore: v%s [skip version]')"
  PREV="$(git describe --tags --abbrev=0 "${VERSION}^" 2>/dev/null || true)"
  bash scripts/release-notes.sh "${VERSION}" "${PREV}" > "${NOTES_FILE}"

  if git push --atomic origin HEAD:refs/heads/main "refs/tags/${VERSION}"; then
    gh release create "${VERSION}" --title "${VERSION}" --notes-file "${NOTES_FILE}"
    exit 0
  fi

  echo "Atomic push of ${VERSION} failed; origin/main likely moved. Retrying from latest main." >&2
  git tag -d "${VERSION}" >/dev/null 2>&1 || true
  attempt=$((attempt + 1))
done

echo "Failed to push a version bump after ${MAX_ATTEMPTS} attempts." >&2
exit 1
