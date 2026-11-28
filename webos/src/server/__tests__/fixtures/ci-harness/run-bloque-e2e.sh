set +x
WEBOS_API_KEY="$(openssl rand -hex 32)"
echo "::add-mask::${WEBOS_API_KEY}"
export WEBOS_API_KEY
e2e_rc=0
pnpm exec playwright test >"$RUNNER_TEMP/e2e-stdout.log" 2>"$RUNNER_TEMP/e2e-stderr.log" || e2e_rc=$?
bash scripts/scan-token-artifacts.sh test-results playwright-report "$RUNNER_TEMP/e2e-stdout.log" "$RUNNER_TEMP/e2e-stderr.log"
cat "$RUNNER_TEMP/e2e-stdout.log"
cat "$RUNNER_TEMP/e2e-stderr.log" >&2
echo "token_scan=ok" >> "$GITHUB_OUTPUT"
exit "$e2e_rc"
