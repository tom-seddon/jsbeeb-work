#!/bin/sh
# Run a command on agentbox against a jsbeeb working tree: committed, staged, unstaged and untracked files
# alike. The tree goes over as a snapshot commit force-pushed to one transient branch on the fork; the local
# index and branches are left alone.
#
#   tools/agentbox-run.sh [command...]   default: npm run ci-checks && E2E_PROJECT=chromium npm test
#
# JSBEEB_DIR picks the checkout (default: the jsbeeb submodule next to this script's folder).
# AGENTBOX_HOST, AGENTBOX_REPO (folder under ~ there), AGENTBOX_REMOTE and AGENTBOX_BRANCH override the rest.
set -eu

Host=${AGENTBOX_HOST:-agentbox}
RemoteRepo=${AGENTBOX_REPO:-jsbeeb}
Remote=${AGENTBOX_REMOTE:-origin}
Branch=${AGENTBOX_BRANCH:-claude/agentbox-run}
Cmd=${*:-npm run ci-checks && E2E_PROJECT=chromium npm test}

cd "${JSBEEB_DIR:-$(dirname "$0")/../jsbeeb}"
cd "$(git rev-parse --show-toplevel)"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp "$(git rev-parse --git-path index)" "$tmp/index" 2>/dev/null || true
GIT_INDEX_FILE="$tmp/index" git add -A
tree=$(GIT_INDEX_FILE="$tmp/index" git write-tree)
snapshot=$(git commit-tree "$tree" -p HEAD -m "agentbox snapshot of $(git rev-parse --abbrev-ref HEAD)")

git push -q --force "$Remote" "$snapshot:refs/heads/$Branch"
echo "Snapshot $snapshot of $(pwd) pushed to $Remote/$Branch; running on $Host: $Cmd"
# shellcheck disable=SC2029
ssh "$Host" "set -e; cd ~/$RemoteRepo
git fetch -q --no-recurse-submodules origin
git fetch -q --no-recurse-submodules upstream || true
git checkout -q --detach $snapshot
git submodule update -q --init --recursive
git clean -qfd
lock=\$(shasum package-lock.json | cut -c1-40)
if [ \"\$(cat node_modules/.agentbox-lock 2>/dev/null)\" != \"\$lock\" ]; then npm ci --no-audit --no-fund >/dev/null && echo \$lock > node_modules/.agentbox-lock; fi
$Cmd"
