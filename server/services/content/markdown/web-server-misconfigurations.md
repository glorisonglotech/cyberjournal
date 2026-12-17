## Know — Foundations and terminology

Web server misconfigurations are insecure defaults or careless settings in the server, framework or cloud layer. Examples include directory listing, sample files, verbose errors, permissive CORS, missing security headers, exposed admin panels, weak TLS and unnecessary HTTP methods. They are often found by looking carefully at normal responses and known files rather than by fuzzing.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Directory listing** | A server feature that shows files in a folder when no index page exists. |
| **CORS** | Cross-Origin Resource Sharing headers that decide which origins may read responses from a browser. |
| **Security header** | Headers such as Content-Security-Policy, HSTS, X-Content-Type-Options and Referrer-Policy that add browser protections. |
| **TLS configuration** | Protocol versions, cipher suites, certificate chain and HSTS settings. |
| **Default file** | A vendor sample, installer, manual or config file shipped with software. |
| **HTTP method** | GET, POST, PUT, DELETE, OPTIONS, TRACE and others; servers may allow more than the app needs. |

### Defaults are the vulnerability

Misconfiguration findings come from comparing what is deployed with what should be
deployed. They are found by looking, not by fuzzing, and they are frequently the
easiest findings to remediate.

Web server misconfigurations happen when the server or application is not set up securely. This is one of the most common vulnerability categories because default configurations are often insecure, and developers may forget to change them when moving from development to production.

### Learning objectives

By the end of this tutorial you will be able to:

- Review headers, methods and default content systematically.
- Test CORS, directory listing and TLS configuration.
- Identify exposed administrative interfaces.
- Write findings that separate cosmetic issues from real risk.
- Understand common misconfiguration patterns.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- **Networking basics:** Complete "Networking basics for security" to understand IP addresses, ports and DNS.
- curl, nmap, testssl.sh.
- A target with permission to inspect configuration.
- The application's intended behaviour as a baseline.

## Understand — How it works under the hood

A web server or framework starts with defaults designed for development or convenience. Directory listing is on, debug errors show stack traces, sample apps remain installed, CORS allows any origin, TLS accepts old protocols, or TRACE echoes requests. Each setting changes the attack surface. CORS does not stop requests; it controls whether JavaScript on one origin may read responses from another, so a wildcard with credentials or a reflected origin can expose authenticated data. Missing headers do not create a bug alone, but they remove browser defences that reduce the impact of XSS, clickjacking or MIME sniffing.

### How it works, step by step

1. **Fingerprint.** Identify server, framework, proxies and cloud services from headers and errors.
2. **Review normal responses.** Check security headers, cookies, CORS and cache headers.
3. **Check exposed content.** Look for directory listing, default files, source maps, status pages and admin interfaces.
4. **Review TLS and methods.** Use testssl.sh or nmap ssl scripts and OPTIONS/TRACE where in scope.
5. **Assess impact.** Report configurations that expose data or enable an attack, not every missing header.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is a web server misconfiguration?

A web server misconfiguration is when the server or application settings are not secure. This can happen at many levels: the web server itself (nginx, Apache), the application framework, or the application code.

**Why it happens:**
- Default configurations are often insecure for convenience.
- Developers copy settings from development to production without changes.
- Security features are disabled during development and never re-enabled.
- Unused features are not removed.
- Configuration is not reviewed regularly.

**Common misconfiguration types:**
- Missing security headers
- Debug mode enabled in production
- Directory listing enabled
- Default credentials not changed
- Overly permissive CORS settings
- Weak TLS configuration
- Exposed administrative interfaces

### Step 1 — Security headers

```bash
curl -sI https://target.example/ | sort
```

| Header | Expected | Risk if missing |
| --- | --- | --- |
| `Strict-Transport-Security` | Present | Downgrade and cookie theft |
| `Content-Security-Policy` | Present, restrictive | XSS impact amplification |
| `X-Content-Type-Options` | `nosniff` | MIME confusion |
| `X-Frame-Options` / `frame-ancestors` | Deny or same-origin | Clickjacking |
| `Referrer-Policy` | Strict | Token leakage via `Referer` |
| `Permissions-Policy` | Restrictive | Feature abuse |

Missing headers alone are usually informational. Report them with the specific
impact they enable on this application.

### Step 2 — Methods and default routes

```bash
for m in OPTIONS TRACE PUT DELETE; do
  printf '%-8s ' "$m"
  curl -s -o /dev/null -w '%{http_code}\n' -X "$m" https://target.example/
done
```

`TRACE` enabled is a minor finding (Cross-Site Tracing). `PUT` enabled on the web
root is serious. Also check:

```bash
for p in /server-status /server-info /nginx_status /actuator /debug /console; do
  printf '%-16s ' "$p"
  curl -s -o /dev/null -w '%{http_code}\n' "https://target.example$p"
done
```

### Step 3 — Directory listing

```bash
curl -s https://target.example/uploads/ | head -20
```

A listing page (`Index of /`) exposes filenames, which often reveal backups,
source archives and user uploads. Test directories discovered during enumeration,
not only the web root.

### Step 4 — CORS

```bash
curl -s -I https://target.example/api/me \
  -H 'Origin: https://evil.example' | grep -i 'access-control'
```

| Response | Meaning |
| --- | --- |
| No ACAO header | Not CORS-enabled for this origin |
| `ACAO: https://evil.example` | Any origin reflected — dangerous with credentials |
| `ACAO: *` | No credentials allowed; check what data is exposed |
| `ACAO` + `ACAC: true` + reflected origin | Critical when the endpoint returns private data |

Also test a null origin and a sibling subdomain.

### Step 5 — TLS

```bash
testssl.sh --quiet https://target.example
```

Focus on: protocol versions (TLS 1.0/1.1), weak ciphers, certificate validity,
HSTS preload, and mixed content. Report protocol support only if it is exploitable
in context; many programmes treat it as informational.

### Step 6 — Exposed administrative interfaces

| Interface | Risk |
| --- | --- |
| Database admin (phpMyAdmin) | Credential attacks, data access |
| Cache console (Redis, Memcached) | Data exposure, RCE in some setups |
| JMX / Actuator | Environment variables, heap dumps |
| Kubernetes dashboard | Cluster access |
| CI/CD UI | Source and secrets |

Access to a login page is not access to the system. Demonstrate only what you can
reach without credentials.

### Step 7 — Separate real risk from noise

| Finding | Typical severity |
| --- | --- |
| Directory listing with user uploads | Medium to high |
| CORS reflecting origin on authenticated endpoint | High |
| Missing HSTS without a downgrade path | Low |
| `TRACE` enabled | Low |
| Default admin page reachable but authenticated | Medium |
| Verbose stack traces | Low to medium |

Write the impact, not the checklist item.

## Master — Advanced edge cases, chaining and defense

Experienced testers connect configuration to application context. A permissive CORS policy matters only if the endpoint returns sensitive data with credentials. A missing HSTS header matters when HTTPS is available. An exposed admin panel matters when it has weak authentication or default credentials. They inspect cloud storage permissions, server-side request proxies and CDN caching rules. They distinguish lab-only issues from production. Defensively, hardening baselines, infrastructure as code, automated config checks and removing unused features prevent drift.

### Defense and remediation

- Apply a hardened baseline: disable directory listing and debug mode, remove sample files and restrict methods.
- Configure CORS with an explicit allow-list and never reflect arbitrary origins with credentials.
- Enable HSTS, a suitable CSP and other security headers; monitor TLS configuration and renew certificates.

### Common mistakes

- Reporting every missing header as a vulnerability.
- Testing CORS without credentials (`ACAC`).
- Confusing a login page with an exposed system.
- Ignoring non-web services on the same host.
- Missing per-path configuration differences.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Headers | curl, Burp |
| TLS | testssl.sh, sslscan |
| Default paths | ffuf, curl |
| Server scanning | nikto (with permission) |

### Practice lab

1. Record all security headers for a lab host.
2. Test methods and three default paths.
3. Check for directory listing in an uploads directory.
4. Test CORS with a foreign origin and with credentials.
5. Classify five findings by real risk and justify each.

### Further reading

- OWASP WSTG — Configuration and deployment testing (WSTG-CONF).
- OWASP Secure Headers Project.
- MDN — CORS documentation.
