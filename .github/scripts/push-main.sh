#!/usr/bin/env bash
# Pushes the commit a workflow just made to main, also when main moved on meanwhile (30 Dec 2026).
#   bash .github/scripts/push-main.sh main   a file changed on both sides stays as it is on main (generated
#                                            pages: the change of a merged pull request must not be undone;
#                                            the next run writes the file again)
#   bash .github/scripts/push-main.sh mine   … takes the version of this run (what was already posted must
#                                            be remembered, or it is posted twice)
# Only the files in conflict follow the rule; all others are published as this run wrote them.
# Before: "git pull --rebase" in a loop; after the first conflict the rebase stayed open, so every
# other try failed with "Pulling is not possible because you have unmerged files".
set -u
keep="${1:-}"
case "$keep" in main|mine) ;; *) echo "usage: push-main.sh main|mine"; exit 2;; esac
cd "$(git rev-parse --show-toplevel)" || exit 1
export GIT_EDITOR=true
wait_s="${PUSH_MAIN_WAIT:-5}"

rebasing() { [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ]; }

# in a rebase "ours" is main and "theirs" is the commit of this run; a side that deleted the file has no version
resolve() {
  local side=--ours file
  [ "$keep" = mine ] && side=--theirs
  while IFS= read -r -d '' file; do
    echo "::warning::Changed on main meanwhile, kept the version of $([ "$keep" = main ] && echo main || echo 'this run'): $file"
    if git checkout -q "$side" -- "$file" 2>/dev/null; then git add -- "$file"; else git rm -q -f -- "$file" >/dev/null; fi || return 1
  done < <(git diff --name-only --diff-filter=U -z)
}

update() {
  git fetch -q origin main || return 1
  git rebase FETCH_HEAD && return 0
  local step
  for step in 1 2 3 4 5; do
    rebasing || return 1
    [ -n "$(git diff --name-only --diff-filter=U)" ] || break
    resolve || break
    git rebase --continue && return 0
  done
  rebasing && git rebase --abort
  return 1
}

for try in 1 2 3 4 5; do
  update && git push origin HEAD:main && exit 0
  [ "$try" = 5 ] || sleep $((try * wait_s))
done
echo "::error::Could not push to main after 5 tries"
exit 1
