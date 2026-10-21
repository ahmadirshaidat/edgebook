#!/usr/bin/env bash
# Run after gh auth login. This creates a PRIVATE repository, never public.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v gh >/dev/null || { echo 'Install the official GitHub CLI first: https://cli.github.com'; exit 1; }
gh auth status
npm run check
npm test
if [ ! -d .git ]; then git init --initial-branch=main; fi
git add .
if ! git diff --cached --quiet; then git commit -m "Build private EDGEBOOK journal and read-only MT5 bridge"; fi
if git remote get-url origin >/dev/null 2>&1; then
  echo 'An origin already exists. Review it and push manually; no repository was created.'
  exit 1
fi
gh repo create edgebook --private --source=. --remote=origin --push --description="Private mobile trading journal with a read-only MT5 history bridge"
gh repo view --json url,isPrivate --jq '{url,isPrivate}'
