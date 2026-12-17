## Know — Foundations and terminology

Information disclosure is the leak of data that helps an attacker understand or access a system. Examples include stack traces, debug headers, source maps, directory listings, backup files, API errors, version numbers and verbose comments. Individually these may look low severity. Together they reveal the stack, internal paths, database schema, secret keys or user details that make a later attack possible.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Stack trace** | A detailed error showing function names, file paths and sometimes query fragments. |
| **Source map** | .map files that map minified JavaScript back to original source code. |
| **Debug endpoint** | A route that exposes configuration, environment, metrics or health details. |
| **Default file** | A sample, installer, backup or configuration file left in the web root. |
| **Differential response** | A difference in error, status or timing that reveals internal behaviour or valid accounts. |
| **Secret leak** | Exposed API keys, tokens, passwords or private keys in code, config or repositories. |

### Small leaks make good maps

Information disclosure rarely pays on its own. It pays when it shortens every
later step: stack traces reveal frameworks, headers reveal proxies, source maps
reveal endpoints, and verbose errors reveal schema.

Think of information disclosure as finding puzzle pieces. Each piece might not be valuable alone, but together they can reveal the full picture of how an application works and where it is vulnerable.

### Learning objectives

By the end of this tutorial you will be able to:

- Systematically collect disclosure from errors, headers and static assets.
- Distinguish acceptable transparency from harmful leakage.
- Chain disclosure into a higher-impact finding.
- Report it at the right severity with the right evidence.
- Understand how small leaks can lead to big compromises.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- **Terminal basics:** Complete "Terminal basics for beginners" to be comfortable with the command line.
- Burp Suite and curl.
- A target with a few features that can fail.

## Understand — How it works under the hood

Developers add verbose errors, debug mode and source maps to make their work easier. In production, those outputs cross the boundary to users. An error may reveal a framework version and file path; a JavaScript bundle may contain internal API routes and keys; a backup file may contain database credentials. Search engines and public repositories expose more, and configuration mistakes like directory listing reveal files that were never meant to be linked. The risk compounds: a leaked path plus a file read bug, or a leaked API key plus an unprotected internal endpoint.

### How it works, step by step

1. **Trigger errors.** Send malformed input, missing fields, wrong methods and oversized values.
2. **Inspect headers and bodies.** Look for server versions, framework hints, internal IPs, stack traces and debug banners.
3. **Review static files.** Check robots.txt, sitemaps, JavaScript bundles, source maps, backups and well-known paths.
4. **Test debug and metrics routes.** Probe only names suggested by the stack and scope; avoid aggressive brute force.
5. **Chain and assess.** Decide what the leak enables and report actual data or access, not just a version string.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is information disclosure?

Information disclosure is when an application reveals more information than it should. This can happen through error messages, HTTP headers, comments in HTML, debug endpoints, or many other ways.

**Why it matters:**
- It helps attackers understand the application architecture.
- It can reveal internal hostnames, IP addresses and paths.
- It can expose version information that helps identify vulnerabilities.
- It can provide clues that lead to more serious attacks.

**Severity levels:**
- **Low:** A version banner that reveals the framework but no known vulnerability.
- **Medium:** Debug information that reveals internal paths or configuration.
- **High:** Credentials, API keys or sensitive data exposed.
- **Critical:** Information that directly leads to a compromise (like database credentials).

The key is context. A stack trace that reveals nothing but the framework version is low severity. A stack trace that reveals SQL queries with table names is higher. A stack trace that includes database credentials is critical.

### Step 1 — Force errors

Send structurally wrong requests and read the response:

```bash
curl -s -i 'https://target.example/api/users/%00'
curl -s -i 'https://target.example/api/users/not-an-id'
curl -s -i -X POST 'https://target.example/api/users' -H 'Content-Type: application/json' -d '{}'
```

Look for:

- Framework and version in stack traces.
- File paths and line numbers.
- SQL fragments or ORM queries.
- Internal hostnames.
- Debug flags.

A production application returning a stack trace is a finding, but its severity
depends on what the trace reveals.

### Step 2 — Read the headers

```bash
curl -s -I https://target.example/ | sort
```

| Header | What it can reveal |
| --- | --- |
| `Server`, `X-Powered-By` | Exact versions |
| `X-AspNet-Version` | Framework patch level |
| `Via`, `X-Cache` | Proxy and CDN topology |
| `X-Debug-Token` | Symfony profiler access |
| `X-Runtime` | Framework internals |
| `Set-Cookie` names | Framework defaults |

Remove the obvious ones, then check whether the version is actually vulnerable.
A version banner alone is informational.

### Step 3 — Static assets

```bash
# Source maps can reveal original source and internal endpoints
curl -s -o /dev/null -w '%{http_code}\n' https://target.example/assets/app.js.map

# Common leftover files
for f in .env .git/HEAD .DS_Store backup.zip config.json package.json; do
  printf '%-16s ' "$f"
  curl -s -o /dev/null -w '%{http_code}\n' "https://target.example/$f"
done
```

A readable source map is valuable when it contains API keys, internal URLs or
unreleased features. A `.git/HEAD` is valuable when the repository can be
reconstructed (do not dump it; demonstrate access to one object).

### Step 4 — Debug and administrative surfaces

```bash
for path in /actuator /actuator/env /debug /__debug__ /server-status /phpinfo.php /telescope; do
  printf '%-16s ' "$path"
  curl -s -o /dev/null -w '%{http_code}\n' "https://target.example$path"
done
```

A 200 on `/actuator/env` can expose configuration and credentials. Stop at reading
the keys — do not use them.

### Step 5 — Differential disclosure

Compare responses across users and roles:

- Does an error message differ when a resource exists but is forbidden?
- Does a search endpoint reveal the total count of hidden records?
- Does an export include fields the UI hides?

The last one is often a high-severity finding disguised as disclosure.

### Step 6 — Chain it

| Disclosure | Chain |
| --- | --- |
| Internal hostname | SSRF target |
| API key in source map | Direct API access |
| Verbose SQL error | Injection confirmation |
| User ID format | IDOR enumeration |
| Debug endpoint | Environment variables or logs |

Report the chain, with the disclosure as the first step. That is how a low becomes
a high.

## Master — Advanced edge cases, chaining and defense

Masters connect leaks into an attack path. A source map reveals hidden API routes; a verbose error reveals a database table; a backup file reveals credentials; a debug endpoint reveals environment variables. They inspect client bundles for API keys and check whether each key has limited scope. They also review public code repositories and document metadata. Defensively, production should disable debug mode, return generic errors with a request ID, remove source maps and backups from deploy artefacts, keep secrets out of client code and scan repositories for keys.

### Defense and remediation

- Disable debug mode and detailed errors in production; log details server-side with a correlation ID.
- Exclude source maps, backups, test files and secrets from build and deploy artefacts.
- Rotate any exposed credential immediately and use secret scanning in CI and repositories.

### The fix

- Return generic error messages and a correlation ID; log details server-side.
- Disable debug modes and profilers in production.
- Remove version headers at the edge.
- Do not publish source maps for internal code, or restrict them.
- Block access to VCS and backup paths at the web server.
- Review exports for field-level least privilege.

### Common mistakes

- Reporting every missing security header as a vulnerability.
- Claiming impact from a version banner without a matching CVE.
- Dumping a backup file instead of demonstrating access.
- Missing source maps because only HTML was reviewed.
- Ignoring the difference between "exists" and "forbidden" responses.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Header inspection | curl, Burp |
| Path checks | ffuf, custom loops |
| Source map review | browser DevTools, `source-map` tools |
| Chaining notes | Markdown |

### Practice lab

1. Provoke three different error responses and record what each leaks.
2. List every response header and mark which reveal infrastructure.
3. Check for a source map and inspect it for endpoints.
4. Test five common leftover paths.
5. Write a chain from a leaked internal hostname to an SSRF test.

### Further reading

- OWASP WSTG — Information gathering and error handling.
- OWASP Top 10 — A05 Security Misconfiguration.
- PortSwigger Academy — Information disclosure labs.
