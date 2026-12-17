## Know — Foundations and terminology

Nikto is an open-source web server scanner. It sends requests for thousands of potentially interesting files, checks server configuration issues and looks for outdated software and dangerous defaults. It is fast to start and useful for a first-pass check of a web server, but its output is noisy and incomplete. It does not understand your application's business logic, authentication flows or custom APIs.

Use Nikto as one input in a wider web assessment. It can surface missing security headers, exposed backup or admin files, dangerous HTTP methods and version banners. Every item it reports still needs manual confirmation and an impact assessment.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| Database (`-dbcheck`) | Nikto's list of tests and signatures for servers, files and headers. Update it with `-update`. |
| Tuning (`-Tuning`) | Selects test categories, such as `1` interesting files, `2` misconfiguration, `3` information disclosure, `4` injection, `5` file retrieval, `9` SQL injection. |
| SSL/TLS (`-ssl`) | Forces SSL/TLS when the target only serves HTTPS on a port not recognised as TLS. |
| Output (`-o`) | Writes results to a file in CSV, HTML, JSON, XML or other formats. |
| Host header (`-h`, `-vhost`) | Specifies target host or virtual host. |
| Proxy (`-useproxy`) | Sends scanner traffic through a proxy such as Burp or ZAP. |
| False positive | A warning caused by a generic page, wildcard response or changed behaviour rather than a real issue. |

## Understand — How it works under the hood

Nikto builds HTTP requests for paths and tests in its database. Some checks ask for files such as `/admin/`, `/backup.zip` or `/.git/config`; others inspect response headers or send unusual methods and payloads. It first fingerprints the server and then chooses relevant tests. Because it compares responses heuristically, a site that returns a custom page with status 200 for every path can trigger many false positives. A WAF or rate limiter can also hide real issues and cause connection errors.

Nikto is not stealthy. It sends many requests quickly and is easy to spot in logs. On production or shared hosting, high concurrency may cause rate limits or outages. The safe pattern is to scan a lab or staging environment, or use conservative tuning and timing with written permission. After scanning, verify each interesting finding manually with curl or Burp, and combine Nikto results with content discovery, authenticated testing and manual review.

### How it works, step by step

1. **Identify the target.** Confirm host, port, scheme and scope.
2. **Fingerprint.** Nikto requests the root page and headers to identify the server.
3. **Run checks.** It requests candidates from its database and records responses that differ from baseline.
4. **Filter noise.** Review tuning options and exclusions before large runs.
5. **Confirm by hand.** Replay each relevant item, capture the exact request and response and judge impact.

## Practice — Step-by-step walkthrough

> Run Nikto only against a lab or a host with written permission. Start with a single target, update the database, and save output. Do not use `-maxtime`-free aggressive scans on production.

### Step 1 — Install and update

On Kali Linux Nikto is usually installed. On Debian or Ubuntu:

```bash
sudo apt update && sudo apt install -y nikto
nikto -Version
nikto -update
```

```text
Nikto v2.5.0
```

If `-update` fails behind a proxy, check your network settings or package version. The packaged database is usually sufficient for a first lab.

### Step 2 — Run a basic scan

```bash
nikto -h http://10.10.10.5 -o nikto-basic.txt
```

Example output:

```text
- Nikto v2.5.0
---------------------------------------------------------------------------
+ Target IP:          10.10.10.5
+ Target Hostname:    10.10.10.5
+ Target Port:        80
+ Start Time:         2026-12-17 09:00:00
---------------------------------------------------------------------------
+ Server: nginx/1.18.0 (Ubuntu)
+ The anti-clickjacking X-Frame-Options header is not present.
+ The X-Content-Type-Options header is not set.
+ /robots.txt: contains 2 entries which should be manually viewed.
+ /admin/: Admin login page/section found.
+ 8083 host(s) tested
```

Read the last line to see scan completion. The first warnings are often header hardening, not exploitable bugs.

### Step 3 — Scan HTTPS and a non-standard port

```bash
nikto -h https://10.10.10.5:8443 -ssl -o nikto-tls.txt
nikto -h 10.10.10.5 -p 80,443,8080 -o nikto-multi.txt
```

If a site is HTTPS on port 8443, `-ssl` forces TLS. Use `-p` for a list of ports. Certificate validation failures in a lab can be ignored for the scan, but a production finding about a bad certificate needs manual verification with `openssl s_client`.

### Step 4 — Tune the tests for speed and relevance

```bash
# Interesting files and misconfiguration only
nikto -h http://10.10.10.5 -Tuning 12 -o nikto-t12.txt

# Information disclosure checks
nikto -h http://10.10.10.5 -Tuning 3 -o nikto-info.txt
```

Tuning categories include interesting files (`1`), misconfiguration (`2`), information disclosure (`3`), injection (`4`), file retrieval (`5`), denial of service (`6`), remote file retrieval (`7`), command execution (`8`) and SQL injection (`9`). Use `-list-plugins` or `nikto -Help` to confirm options for your version. Categories such as denial of service and command execution can be intrusive; exclude them unless the scope explicitly allows.

### Step 5 — Capture through a proxy for evidence

```bash
nikto -h http://10.10.10.5 -useproxy http://127.0.0.1:8080 -o nikto-proxy.txt
```

With Burp or ZAP listening on 8080, you can see each request and response. This is invaluable for confirming findings: find the alert in Nikto's output, locate the matching request in the proxy history, send it to Repeater and inspect the actual response. A reported backup file may be a soft 404; a missing header may be set by the reverse proxy on a different host.

### Step 6 — Confirm findings manually

For an exposed admin path:

```bash
curl -sS -i http://10.10.10.5/admin/ | head -30
```

```text
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
...
<title>Admin Login</title>
```

For a backup file, check the response status, content type and actual bytes. For missing headers:

```bash
curl -sS -D - -o /dev/null http://10.10.10.5/
```

Decide whether the missing header has a real security consequence. `X-Frame-Options` or a CSP frame-ancestors directive matter if the app has sensitive clickable actions. `X-Content-Type-Options` matters when user-uploaded content can be MIME-sniffed. Missing `Strict-Transport-Security` matters if HTTPS is served and the site is reachable over HTTP.

### Step 7 — Produce a clean report

Use JSON or HTML for structured output:

```bash
nikto -h http://10.10.10.5 -Format json -o nikto.json
```

Many Nikto findings are informational. Build a small table with columns: Nikto line, manually confirmed?, affected URL, actual impact, recommendation. Report only confirmed issues (or clearly label hardening items). Do not paste the whole Nikto output into a client report.

## Master — Advanced edge cases, chaining and defense

### Pairing Nikto with other tools

Nikto is one lens. Use it alongside:

- **Content discovery:** Gobuster, Feroxbuster or ffuf with a stack-specific wordlist. Nikto may miss a custom path that a targeted list finds.
- **Nmap scripts:** `http-headers`, `http-methods`, `http-title` and `http-vuln-*` scripts for service versions and methods.
- **TLS scanning:** `testssl.sh` or `sslscan` for protocol and cipher issues. Nikto is not a full TLS auditor.
- **Manual browser testing:** Verify admin paths, default credentials, file downloads and POST behaviour by hand.

Example chain:

```bash
nikto -h http://10.10.10.5 -Format json -o nikto.json
gobuster dir -u http://10.10.10.5 -w /usr/share/seclists/Discovery/Web-Content/raft-small-words.txt -o gobuster.txt
curl -sS -D - -o /dev/null http://10.10.10.5/
```

Cross-check each interesting path from both outputs.

### Edge cases and interpretation traps

- **Soft 404 pages.** If every path returns 200 with the same template, Nikto may report many false positives. Compare response length and content before trusting a hit.
- **Wildcard virtual hosts.** A server may return the same default site for every Host header. Use `-vhost` or a correct Host header and check the response.
- **WAFs and rate limits.** A WAF may return 403 or block the scanner, hiding real issues. Slow down, split tests, or test in a staging environment where permitted.
- **HTTP/2 and HTTP/3.** Classic Nikto is built around HTTP/1.1-style requests. It may miss behaviour specific to newer protocols or report differences caused by proxies.
- **Caching.** A CDN cache may return a page for a path that does not exist on the origin. Bypass caches only within scope, or compare responses with cache-busting and direct origin checks where authorised.
- **Authentication.** Nikto is primarily unauthenticated. Most serious bugs live behind login. Use the app manually and targeted tools with valid test accounts.
- **Time and legal limits.** Always set a timeout and scope. Never point Nikto at a host outside the agreed range, even for a "quick check".

### Defensive view

Nikto's findings map to concrete hardening work: remove default files and sample applications, disable directory listing and unused HTTP methods, keep server software patched, remove version banners where practical, add appropriate security headers, protect admin interfaces with strong authentication and network restrictions, and rate-limit scanning traffic. WAFs are not a substitute for fixing the server. Monitor logs for a burst of requests to sensitive paths and alert on repeated 404s for backup and admin patterns.

### Common beginner mistakes

- Running Nikto at full speed against production and causing rate limits or outages.
- Reporting every output line as a vulnerability without manual confirmation.
- Ignoring the Host header or virtual host, so the scan tests the wrong site.
- Forgetting `-ssl` on HTTPS and misinterpreting TLS errors.
- Treating a missing security header as high severity without showing impact.
- Not saving output, then being unable to reproduce the finding.

### Practice lab

1. Start a deliberately vulnerable web app in a local lab, such as OWASP Juice Shop or DVWA.
2. Run a basic Nikto scan and save text and JSON output.
3. Run a tuned scan for interesting files and misconfiguration only, and compare the result count.
4. Route the scan through Burp or ZAP and locate three requests in proxy history.
5. Confirm two findings with curl and write a short report entry with impact and fix.
6. Harden one finding in a second lab container and rerun Nikto to show the alert is gone.

### Further reading

- Nikto official site: https://cirt.net/Nikto2
- Nikto GitHub and documentation: https://github.com/sullo/nikto
- OWASP WSTG configuration testing: https://owasp.org/www-project-web-security-testing-guide/
