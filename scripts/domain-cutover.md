# Domain cutover (local workstation only)

Use PowerShell 7, Node 22+, globally npm-installed Cloudflare CLI `cf` and authenticated GitHub CLI `gh`. The wrapper resolves the actual npm CLI entry point so JSON arguments are not mangled by Windows command shims. Authenticate separately; never paste credentials into a script. Cloudflare needs Zone Read and DNS Edit for only jandersoncampelo.dev; GitHub needs Pages write and read access to release policy and Actions variables.

```powershell
cf --version
gh auth status
.\scripts\domain-cutover.ps1 -Mode Audit
```

Audit makes read-only requests. It saves a paginated DNS snapshot and Pages info in `$HOME/.jc-domain-cutover/audit.json` (outside the repo). Do not commit or share this file. Review conflicts and plan digest. It adds missing GitHub Pages A/AAAA/www CNAME records only; existing matching records and unrelated records are unchanged. Conflicting apex/www records block apply instead of being replaced. TXT verification is separate: obtain and add GitHub's account-level domain verification challenge, then verify in Settings > Pages. Never invent the challenge.

Only after S3/S4 privacy review, integrated site deployment on github.io, and domain ownership verification:

```powershell
.\scripts\domain-cutover.ps1 -Mode Apply -ApprovePlan '<audit digest>' -ConfirmOwnershipVerified
```

Apply re-audits the target, checks the approved digest, live release policy and launch variable, probes integrated routes, configures Pages CNAME before adding records, and journals each operation. It does NOT set workflow variables, start deployments, enforce HTTPS, or enable indexing. After DNS propagation, verify Pages DNS health and HTTPS in GitHub, then follow S5.md for canonical host, redeploy and indexing. DNS-only is intentional.

```powershell
.\scripts\domain-cutover.ps1 -Mode Rollback -ConfirmRollback
```

Rollback removes only records created by the script and unchanged since creation, and restores empty Pages CNAME only if the script set it. It preserves the verification TXT, preexisting records and unrelated services. If an operation is uncertain (pending journal entry), a record was changed externally, or a lock remains after crash, stop and inspect state manually. Do not delete the journal to bypass this protection. A successful rollback archives the journal. Restore any separately changed workflow variables/HTTPS/settings using the S5 runbook.

Local dry unit tests: `cd portfolio; node --test tests/domain-cutover.test.mjs`. Actual Cloudflare/GitHub operations require authenticated workstation; no real API mutation was tested during implementation.

Cloudflare CLI reference: https://developers.cloudflare.com/cf/get-started/resources/
GitHub Pages API: https://docs.github.com/en/rest/pages/pages
