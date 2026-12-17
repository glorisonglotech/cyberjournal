## Know — Foundations and terminology

OWASP ZAP is a free, open-source web application scanner and interception proxy. It can crawl a site, run passive and active checks, and report alerts. Automated scanning is useful for coverage, but every alert is a lead, not a confirmed finding. The tester must understand the request, reproduce the issue and exclude false positives before reporting.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Spider/Crawl** | Automatic discovery of links and routes by following pages and scripts. |
| **Passive scan** | Analysis of traffic ZAP already sees without sending attack payloads; safe for most targets. |
| **Active scan** | Sends test payloads to find issues; intrusive and must be explicitly allowed. |
| **Alert** | ZAP's message about a potential issue, with confidence and risk ratings. |
| **Context** | A ZAP configuration that defines scope, authentication and session handling. |
| **Baseline scan** | A passive-only scan that checks common headers and configuration. |

### What ZAP is actually for

OWASP ZAP (Zed Attack Proxy) is an intercepting proxy with a scanner bolted on.
The scanner is the least interesting part: it produces noise. The proxy,
repeater and fuzzer are what you use daily, and they are free.

This tutorial gets you from a fresh install to a baseline scan you can defend
in a report — and, more importantly, to knowing which alerts are real.

### Learning objectives

- Launch ZAP and route a browser through it.
- Run a baseline scan against an authorised lab target.
- Triage alerts into true positives, false positives and noise.
- Confirm a finding manually before reporting it.
- Export evidence that a triager can reproduce.

### Prerequisites

- OWASP ZAP (weekly or stable release) installed.
- A lab target you are allowed to test: PortSwigger Web Security Academy,
  OWASP Juice Shop in Docker, or a TryHackMe room.
- A browser you can point at a proxy.

## Understand — How it works under the hood

ZAP sits between your browser and the target like any proxy. As you browse, it parses responses and runs passive rules: missing headers, cookie flags, information leaks. Active scanning sends payloads to parameters and compares responses. Alerts have a risk (High, Medium, Low, Informational) and confidence (Certain, Firm, Tentative). A missing header may be a real hardening gap but low impact; a Tentative SQL injection alert needs manual confirmation. Without authentication, the scanner sees only public pages and misses most of the app.

### How it works, step by step

1. **Configure scope.** Add in-scope hosts, set a context and authenticate if allowed.
2. **Browse and spider.** Manually walk key flows, then run a light crawl to fill gaps.
3. **Run passive baseline.** Review alerts before any active scanning.
4. **Manual confirmation.** Replay each meaningful alert in Repeater or curl and verify exploitability.
5. **Report.** Export only confirmed issues with evidence, root cause and remediation.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Step 1 — Start ZAP and choose a mode

Launch ZAP. You will see four modes:

| Mode | What it does | When to use it |
| --- | --- | --- |
| Standard | Full proxy plus automated features | Daily testing |
| Desktop | Everything, more windows | Long sessions |
| Daemon | Headless, API-driven | CI pipelines |
| Bare | Proxy only | Learning the proxy |

Choose **Standard** for now. ZAP will ask whether to use the bundled browser
or your own. Use your own browser so your extensions and habits stay intact.

### Step 2 — Point the browser at ZAP

ZAP listens on `127.0.0.1:8080` by default. Configure your browser's proxy to
use it, or install the FoxyProxy extension and switch it on for the lab domain
only.

Verify the proxy works:

```bash
curl -x http://127.0.0.1:8080 -s -o /dev/null -w '%{http_code}\n' http://target.local/
```

If you get a `200` or `302`, traffic is flowing. If you get a connection error,
check that ZAP's proxy is actually listening (the big "ZAP is running" banner
in the bottom-right corner).

> [!WARNING]
> Never leave the proxy on for your normal browsing. ZAP will happily intercept
> your banking session and store it in the history. Use a dedicated browser
> profile or FoxyProxy per-domain rules.

### Step 3 — Spider before you scan

A scanner is only as good as the URLs it knows about. Before scanning, crawl
the application:

1. Open **Sites** in the left panel.
2. Right-click the target → **Attack → Spider**.
3. Leave the defaults; click **Start**.

The spider follows links and forms. For JavaScript-heavy apps, enable the
Ajax spider as well (it drives a real browser). When it finishes, the Sites
tree shows every path it found — this is your map.

### Step 4 — Run the baseline scan

Right-click the target → **Attack → Active Scan**. Accept the defaults for a
first pass. ZAP will send thousands of requests; on a lab this is fine, on a
production target it is not.

While it runs, watch the **Alerts** panel. Alerts are grouped by risk:
High, Medium, Low, Informational.

### Step 5 — Triage alerts like a human

Most alerts are false positives or informational. For each High/Medium alert:

1. Click it and read the **Description** and **Solution**.
2. Find the affected URL in the **Evidence** tab.
3. Reproduce it manually: open the URL in the browser, or send the request in
   ZAP's **Requester**.
4. Decide: real, false positive, or needs more context.

A real alert has three properties:

- You can reproduce it on demand.
- You can explain the impact in one sentence.
- You can point at the exact request that triggers it.

If you cannot do all three, it is not reportable yet.

### Step 6 — Confirm manually

Take one alert and confirm it by hand. Example: a reflected XSS alert.

1. Copy the payload from the alert evidence.
2. Send the request in Requester with the payload in the parameter.
3. Check the response: does the payload appear unencoded in the body?
4. Open the URL in the browser: does it execute?

If the scanner says XSS but the browser does not execute it, the alert is a
false positive (usually because of encoding or a CSP). Note that in your
report instead of claiming it.

### Step 7 — Export the report

**Report → Generate HTML Report**. The report includes every alert, including
the false positives. Before sharing:

- Delete or annotate the false positives.
- Add a short executive summary at the top.
- Attach screenshots of the confirmed findings.

## Master — Advanced edge cases, chaining and defense

Professionals integrate ZAP into CI for baseline checks against a test environment, but they keep active scans off production unless explicitly permitted. They tune scan policies, exclude logout and destructive endpoints, and use authentication scripts for complex logins. They combine ZAP with manual testing for access control and business logic, which scanners cannot judge. They also automate via the ZAP API or command line, parse JSON reports and track which alerts are accepted risks versus bugs.

### Safe scanning rules

- Run active scans only against test environments or with explicit written permission.
- Exclude logout, delete and payment endpoints from automated scanning.
- Verify every alert by hand before reporting it; keep scanner output as a lead list, not a report.

### Common mistakes

- Scanning without spidering first, so the scanner misses half the app.
- Reporting every alert without manual confirmation.
- Leaving the proxy on for personal browsing.
- Treating the scanner as the test instead of the start of it.
- Ignoring Informational alerts that reveal version numbers or paths.

### Practice lab

1. Install ZAP and route a browser through it; verify with `curl -x`.
2. Spider OWASP Juice Shop running in Docker.
3. Run a baseline active scan and let it finish.
4. Pick the three highest-risk alerts and confirm or reject each one manually.
5. Export an HTML report, remove the false positives, and write a one-paragraph
   summary of what you found.

### Further reading

- OWASP ZAP documentation — https://www.zaproxy.org/docs/
- OWASP WSTG — https://owasp.org/www-project-web-security-testing-guide/
- PortSwigger Web Security Academy — free labs that pair well with ZAP.
