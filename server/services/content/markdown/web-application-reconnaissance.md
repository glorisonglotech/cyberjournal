## Know — Foundations and terminology

Web application reconnaissance is the process of learning how an application is built and used before testing it. You map the technology stack, hosts, endpoints, roles and third-party services. It answers practical questions: what server and framework run, which routes exist, how authentication works, what data enters and leaves, and which parts look unusual.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Fingerprinting** | Identifying software, versions and frameworks from headers, cookies, error pages and assets. |
| **Virtual host** | A site served on the same IP based on the Host header or SNI. |
| **Endpoint inventory** | A structured list of URLs, methods, parameters and authentication requirements. |
| **Auth boundary** | The line between anonymous, normal user and privileged functionality. |
| **Third-party surface** | External scripts, analytics, payment providers, cloud buckets and CDNs the app depends on. |
| **Attack surface** | The sum of inputs, interfaces and services an attacker can reach. |

### Know the application before you test it

Reconnaissance for a pentest answers different questions than bounty recon: what
technology is this, how is it deployed, where are the authentication boundaries,
and which parts are third-party?

Think of reconnaissance as gathering intelligence before an operation. You would not attack a target without knowing what you are attacking. The same applies to security testing.

### Learning objectives

By the end of this tutorial you will be able to:

- Fingerprint the stack without relying on a single header.
- Discover virtual hosts and non-linked routes.
- Map authentication and authorisation surfaces.
- Identify third-party components and their ownership.
- Build a comprehensive host map that guides your testing.

### Prerequisites

- **Networking basics:** Complete "Networking basics for security" to understand IP addresses, ports and DNS.
- **Terminal basics:** Complete "Terminal basics for beginners" to be comfortable with the command line.
- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- nmap, whatweb, curl, httpx.
- Burp Suite for traffic review.
- The scope document.

## Understand — How it works under the hood

Applications leak their construction through normal behaviour. The Server header, cookie names, HTML comments, JavaScript filenames and error formats hint at frameworks. A single IP can host several virtual hosts, so changing the Host header may reveal a staging site. Single-page apps bundle API routes in JavaScript. Login and registration reveal different user roles. Third parties can introduce trust and data flows of their own. Recon turns these observations into a map that directs testing, so you spend time on custom logic rather than guessing.

### How it works, step by step

1. **Confirm scope and hosts.** Resolve domains, check certificates and discover virtual hosts.
2. **Fingerprint the stack.** Inspect headers, cookies, HTML, scripts and well-known files.
3. **Crawl and collect.** Use a browser, proxy and light crawler to build an endpoint inventory.
4. **Map authentication and roles.** Create test accounts and record which routes each can reach.
5. **Inventory third parties and anomalies.** Note CDNs, cloud storage, old versions and unusual routes.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is reconnaissance?

Reconnaissance (or "recon") is the process of gathering information about a target before testing it. This is not about attacking yet — it is about understanding what you are dealing with.

**Why it matters:**
- You cannot find vulnerabilities if you do not know what exists.
- Different technologies have different vulnerabilities.
- Some parts of the application may be out of scope.
- Understanding the architecture helps you plan your tests.

**Types of reconnaissance:**
- **Passive recon:** Gathering information without directly touching the target (DNS records, search engines, public data).
- **Active recon:** Directly interacting with the target to learn more (port scanning, HTTP requests).

This tutorial focuses on active reconnaissance for web applications.

### Step 1 — Network position

```bash
nmap -Pn -p- --min-rate 1000 -oG scan.txt target.example
nmap -Pn -sV -sC -p 80,443,8080,8443 target.example
```

Record: open ports, service versions, TLS certificate names (which often reveal
additional hostnames), and whether a WAF or CDN fronts the application.

### Step 2 — HTTP fingerprinting

```bash
curl -s -I https://target.example/ | sort
whatweb -a 3 https://target.example
```

Headers are hints, not proof. Confirm with behaviour:

| Signal | Confirmation |
| --- | --- |
| `X-Powered-By: Express` | Error page format, `ETag` style |
| Cookie name `PHPSESSID` | `.php` routes, `X-Powered-By` |
| `Server: nginx` | 404 body style, header ordering |
| React SPA | `__NEXT_DATA__`, `/static/js/` bundles |
| WordPress | `/wp-json/`, `/wp-login.php` |

### Step 3 — Virtual hosts

One IP often serves several applications. Test by changing the `Host` header:

```bash
for vhost in admin internal staging api; do
  printf '%-10s ' "$vhost"
  curl -s -o /dev/null -w '%{http_code} %{size_download}\n' \
    -H "Host: $vhost.target.example" https://target.example/
done
```

A different body size or status for a vhost is a lead. Include the discovery in
scope checks: a vhost may be out of scope even if the IP is in scope.

### Step 4 — Route discovery from the client

Modern applications hide most of their surface in JavaScript. Review bundles:

```bash
curl -s https://target.example/static/js/main.js | grep -oE '"/api/[a-zA-Z0-9/_-]+"' | sort -u
```

Also inspect:

- `robots.txt` and `sitemap.xml` (they list what the owner wants hidden less).
- Source maps (`*.js.map`).
- Service worker files.
- Mobile app bundles, if in scope.

### Step 5 — Authentication surface

Map every way in:

| Mechanism | Where to look |
| --- | --- |
| Form login | `/login`, `/signin` |
| SSO | Redirect to an identity provider; note the `redirect_uri` |
| API tokens | `/api/tokens`, settings pages |
| Basic auth | `WWW-Authenticate` header |
| Invitations | `/invite`, `/accept` |
| Password reset | `/forgot`, `/reset` |

For each, note the session mechanism (cookie, bearer, both) and the roles
available.

### Step 6 — Third-party components

CDNs, chat widgets, payment iframes and analytics are usually out of scope for
exploitation but in scope for analysis: they change the security model.

```bash
curl -s https://target.example/ | grep -oE 'https://[a-z0-9.-]+' | sort -u | head -40
```

Document them. A payment iframe means card data never touches the application; a
chat widget means stored data leaves the boundary.

### Step 7 — Build the map

```text
Host            Stack           Auth        Third party       Notes
app.example     Next.js/Node    OIDC        Stripe, Segment   Main app
api.example     Express         Bearer      AWS               Documented API
admin.example   Django          Session     -                 Vhost, same IP
```

This table drives the rest of the engagement and the report's scope section.

## Master — Advanced edge cases, chaining and defense

Masters read JavaScript bundles, source maps, WebSocket traffic and GraphQL schemas to find hidden API surface. They compare requests as different roles and tenants, notice when a feature uses a different hostname, and inspect error pages that reveal framework debug mode. They track technology versions and map them to known issues carefully, without assuming a version equals a vulnerability. They keep recon continuous: after finding a new hostname or API, they update the inventory and revisit earlier assumptions.

### Defensive view

- Remove version banners, debug pages and unnecessary source maps from production.
- Inventory public hosts, API routes and third-party scripts, and review them regularly.
- Set strict virtual-host routing and avoid exposing staging or admin interfaces on the public internet.

### Common mistakes

- Trusting a single header for the stack.
- Skipping vhost checks because DNS resolved one name.
- Ignoring JavaScript bundles.
- Missing a second authentication mechanism (API tokens alongside SSO).
- Testing a third-party widget as if it were the client's code.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Ports and services | nmap |
| HTTP fingerprint | whatweb, httpx |
| Vhost discovery | curl, ffuf (`-H "Host: FUZZ"`) |
| Bundle review | curl, DevTools |
| Documentation | Markdown table |

### Practice lab

1. Scan a lab host and record service versions.
2. Fingerprint the stack and confirm two signals behaviourally.
3. Test five virtual host names on the same IP.
4. Extract API routes from a JavaScript bundle.
5. Produce the host map table with auth and third-party columns.

### Further reading

- OWASP WSTG — Information gathering and configuration testing.
- Nmap book — service detection and NSE.
- PortSwigger — Web cache and vhost concepts.
