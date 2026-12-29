#!/usr/bin/env bash
# Points GitHub Pages at the custom domain, once the Cloudflare record exists.
set -euo pipefail
DOMAIN="${1:-lastbowl.kahdev.me}"
REPO="$(gh repo view --json nameWithOwner -q .nameWithOwner)"
TARGET="${REPO%%/*}.github.io"

FOUND="$(node -e '
  require("node:dns").promises.resolveCname(process.argv[1]).then((r) => console.log(r[0] || ""), () => console.log(""));
' "$DOMAIN")"

if [ "$FOUND" != "$TARGET" ]; then
  echo "The DNS record is not ready yet."
  echo "  Found:    ${FOUND:-nothing}"
  echo "  Expected: $DOMAIN CNAME $TARGET"
  echo "In Cloudflare: type CNAME, name ${DOMAIN%%.*}, target $TARGET, proxy status DNS only (grey cloud)."
  exit 1
fi

gh api -X PUT "repos/$REPO/pages" -f cname="$DOMAIN" > /dev/null
echo "Domain set on $REPO. GitHub now issues the certificate, which can take up to a day."
echo "When https://$DOMAIN loads, turn on HTTPS only with:"
echo "  gh api -X PUT repos/$REPO/pages -F https_enforced=true"
