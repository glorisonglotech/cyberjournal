## Know — Foundations and terminology

Burp Suite's real power appears after the initial proxy setup. Repeater turns one captured request into a controlled experiment. Intruder automates repeated payload positions for fuzzing, enumeration and credential tests. Match and replace rules modify traffic on the fly, and extensions add targeted checks. A workflow is the habit of organising these tools so tests are repeatable and evidence is easy to find.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Repeater** | A workspace for editing and resending a single request, with a history of responses. |
| **Intruder** | A request fuzzer with attack types: Sniper, Battering ram, Pitchfork and Cluster bomb. |
| **Payload position** | A marked place in a request where Intruder inserts payloads, such as §id§. |
| **Match and replace** | Automatic request or response edits, useful for headers, cookies or disabling client checks. |
| **Extension** | A BApp plugin that adds functionality, such as Autorize, Param Miner or Logger++. |
| **Burp Collaborator** | An out-of-band interaction service for detecting blind SSRF, DNS lookups and similar issues. |

### From proxy to instrument

Once scope and interception are configured, Burp becomes a testing instrument:
Repeater for hypothesis testing, Intruder for controlled variation, and extensions
for the checks you would otherwise repeat by hand.

Burp Suite is a web application security testing tool. It acts as a proxy between your browser and the target website, allowing you to intercept, inspect, and modify HTTP requests and responses. This makes it an essential tool for manual security testing.

### Learning objectives

By the end of this tutorial you will be able to:

- Organise Repeater tabs and evidence for a long engagement.
- Choose the right Intruder attack type for the question.
- Use match-and-replace to test header-dependent behaviour.
- Select extensions that add value without adding noise.
- Understand the core Burp Suite components and workflows.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- Burp Suite with scope configured.
- A lab target with authentication and at least one parameterised endpoint.

## Understand — How it works under the hood

Repeater works because HTTP is simple: change one byte and observe the effect. Intruder sends many requests with payloads inserted into marked positions. Sniper uses one payload set at one position; Pitchfork pairs payloads; Cluster bomb tries every combination. Response comparison (sort by status, length, words or timing) makes anomalies visible. Match and replace works at the proxy layer, so you can inject a header into every request or alter a response without editing each one. Extensions automate repeated checks but still need human verification.

### How it works, step by step

1. **Send to Repeater.** Capture an interesting request and name the tab with the hypothesis.
2. **Change one variable.** Re-send and compare status, length, timing and body.
3. **Set up Intruder carefully.** Mark payload positions, choose attack type, payloads and throttling.
4. **Filter results.** Sort by length or status and inspect anomalies manually.
5. **Save evidence.** Export the request, response and a short note of what changed.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is Burp Suite?

Burp Suite is an integrated platform for web application security testing. It provides various tools that work together to support the entire testing process, from initial mapping to exploitation.

**Key components:**
- **Proxy:** Intercepts and inspects traffic between browser and server
- **Repeater:** Manually modify and resend requests for testing
- **Intruder:** Automates attacks with customizable payloads
- **Repeater:** Manual request modification and testing
- **Scanner:** Automated vulnerability scanning (Professional edition)
- **Comparer:** Compares two responses to find differences

**How the proxy works:**
1. You configure your browser to use Burp as a proxy
2. Burp sits between your browser and the target website
3. All HTTP/HTTPS traffic flows through Burp
4. You can view, intercept, and modify requests before they reach the server
5. You can view responses before they reach your browser

**Why Burp matters:**
- It gives you visibility into all HTTP traffic
- It allows you to modify requests to test for vulnerabilities
- It automates repetitive tasks
- It is the industry standard for web security testing

### Repeater as a lab notebook

Rules that keep Repeater useful after six hours:

1. **One tab per hypothesis**, renamed: `F-02-idor-invoice`.
2. **Keep a pristine copy** of the original request.
3. **Change one variable per send.**
4. **Annotate the response** with a comment when it changes.
5. **Save the decisive response** to disk.

Right-click → "Send to Repeater" from any proxy history item keeps the original
request intact.

### Intruder attack types

| Type | Question it answers |
| --- | --- |
| Sniper | One payload set, one position at a time |
| Battering ram | Same payload in all positions |
| Pitchfork | Parallel lists, one value each |
| Cluster bomb | Every combination of lists |

Examples:

- **Sniper:** enumerate numeric IDs to find a valid one.
- **Pitchfork:** pair a list of usernames with their known passwords.
- **Cluster bomb:** test every combination of `role` and `plan` values.

Intruder in Community edition is throttled. For volume work, export the request
and use ffuf, then replay interesting results in Repeater.

### Payload processing

Useful for access-control and parser tests:

| Processor | Use |
| --- | --- |
| Add prefix/suffix | Wrap a path segment |
| Hash | Test predictable tokens |
| URL-encode | Test encoded routing |
| Skip if | Filter known responses |

```text
Payload: 100..200
Processing: add prefix "/api/users/"
```

### Match and replace

Proxy → Options → Match and replace. Practical rules:

| Rule | Purpose |
| --- | --- |
| `X-Forwarded-For: .*` → `127.0.0.1` | Trusted IP checks |
| `User-Agent: .*` → mobile UA | Mobile-only routes |
| `Content-Type: .*` → `application/json` | Parser differences |
| Response `Content-Security-Policy: .*` → empty | XSS impact testing |

Disable rules after use. A forgotten rule contaminates evidence.

### Extensions worth installing

| Extension | Purpose |
| --- | --- |
| Autorize | Automated authorisation checks across sessions |
| Param Miner | Hidden parameter discovery |
| Logger++ | Searchable request log |
| Turbo Intruder | High-speed, scriptable requests |
| JWT Editor | Token inspection and mutation |

Install few, understand each. An extension you cannot explain is a source of false
positives.

### Organising an engagement

```text
engagement/
├── notes.md
├── requests/          # saved raw requests
├── responses/         # decisive responses
├── findings/          # F-01-*.md
└── scope.txt
```

Export requests with right-click → "Copy to file". Keep the session's cookies out
of committed notes.

### Comparing responses

Burp Comparer highlights differences between two responses. Use it to:

- Confirm a boolean condition changed.
- Spot a hidden field in one role's response.
- Detect a size difference after a header change.

For large bodies, diff in the terminal:

```bash
diff <(jq -S . a.json) <(jq -S . b.json)
```

## Master — Advanced edge cases, chaining and defense

Advanced testers automate repetition without losing judgement. They use Turbo Intruder for high-concurrency race tests, not Intruder's default sequential mode. They use Param Miner to discover unlinked parameters, Autorize to replay requests with low-privilege cookies and Logger++ to search traffic. They configure match and replace to add headers or replace tokens across a session, and they disable it afterwards to avoid contaminating later work. They also know when curl or a Python script is clearer and faster than Burp.

### Workflow hygiene

- Throttle Intruder and never use it for high-volume attacks without written permission.
- Name every Repeater tab and save raw requests so evidence is reproducible.
- Remove all match-and-replace rules, extensions and injected headers when the test ends.

### Common mistakes

- Twenty unnamed Repeater tabs and no idea which one had the finding.
- Using Cluster bomb when Sniper answers the question.
- Leaving match-and-replace rules enabled.
- Trusting Intruder's throttled timing for rate-limit conclusions.
- Installing extensions that generate findings you cannot verify.

### Toolbox

| Need | Tool |
| --- | --- |
| Hypothesis testing | Repeater |
| Controlled variation | Intruder |
| Header behaviour | Match and replace |
| Comparison | Comparer |
| Authorisation sweeps | Autorize |

### Practice lab

1. Rename and annotate three Repeater tabs during a test.
2. Use Sniper to enumerate ten IDs and identify a valid one.
3. Configure a match-and-replace rule, test a trusted-IP check, then disable it.
4. Use Comparer on two role responses to find a hidden field.
5. Export the decisive request for a finding.

### Further reading

- PortSwigger — Burp Suite documentation.
- PortSwigger Academy — Burp Intruder and Repeater labs.
- turbo-intruder documentation.
