## Know — Foundations and terminology

A web penetration test is a time-boxed, authorised assessment of a web application. A methodology is the repeatable order of work: understand scope and rules, map the application, test for flaws by category, prove impact safely, and report clearly. The order exists so you do not miss whole areas or get stuck chasing one bug while the engagement clock runs.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Engagement** | The contracted test, including scope, dates, contacts and emergency stop procedure. |
| **Reconnaissance** | Passive and active information gathering before and during testing. |
| **Threat model** | A structured view of assets, actors, trust boundaries and likely attack paths. |
| **Coverage matrix** | A table mapping test categories to endpoints and results, including tests with no finding. |
| **Time boxing** | Allocating fixed time to an area so one rabbit hole cannot consume the whole test. |
| **Evidence** | Redacted requests, responses, logs and notes that prove a finding. |

### A method survives time pressure

Pentests fail in predictable ways: scope creep, untested areas, and findings that
cannot be reproduced in the report. A written method prevents all three.

A penetration test (or pentest) is a simulated attack on a computer system, network or application to find security weaknesses that an attacker could exploit. Having a structured methodology is crucial because it ensures you test systematically, don't miss important areas, and can reproduce your findings.

### Learning objectives

By the end of this tutorial you will be able to:

- Run an engagement through defined phases.
- Allocate time by risk instead of by curiosity.
- Keep evidence that supports the report.
- Know when to stop testing and start writing.
- Understand the professional standards for penetration testing.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- **Networking basics:** Complete "Networking basics for security" to understand IP addresses, ports and DNS.
- **Terminal basics:** Complete "Terminal basics for beginners" to be comfortable with the command line.
- Signed authorisation and a scope document.
- Burp Suite, nmap and a notes system.
- A report template.

## Understand — How it works under the hood

Professional testing balances breadth and depth. Breadth finds the easy, high-impact issues across the whole surface. Depth explores subtle business logic and chained flaws in the most valuable areas. A repeatable method reduces omissions: you always record scope, inventory assets, authenticate with each role, test access control, input handling, session logic, configuration and infrastructure. Testing happens in layers because findings interact: an information leak maps hidden endpoints, an IDOR exposes tokens, a token flaw enables admin access.

### How it works, step by step

1. **Scope and rules.** Confirm targets, accounts, forbidden techniques, windows and contacts.
2. **Recon and mapping.** Build an endpoint and role inventory and understand the business workflows.
3. **Broad testing.** Cover access control, authentication, injection, logic, files, APIs and configuration.
4. **Deep testing.** Spend remaining time on high-value chains and edge cases.
5. **Report and clean up.** Remove test artefacts, redact evidence, rate findings and explain fixes.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is a penetration test?

A penetration test is an authorised simulated attack on a computer system, performed to evaluate the security of the system. The test involves identifying vulnerabilities and attempting to exploit them to determine the potential impact.

**Key difference from hacking:**
- **Hacking:** Unauthorised access to systems — illegal and unethical.
- **Penetration testing:** Authorised testing with written permission — legal and ethical.

**Why methodology matters:**
- Without a method, you might spend all your time on one interesting area and miss others.
- You need to document what you tested so the client knows what was covered.
- Findings must be reproducible — the client needs to verify them.
- Time is limited — you need to allocate it effectively.

**Types of penetration tests:**
- **Black box:** No prior knowledge of the system. Tests from an external attacker's perspective.
- **White box:** Full knowledge of the system (source code, documentation). Tests from an insider's perspective.
- **Grey box:** Partial knowledge (some credentials, some documentation). Most common for web applications.

### Phase 0 — Scoping

Before any packet:

| Question | Why |
| --- | --- |
| Which hosts and paths? | Legal boundary |
| Which techniques are allowed? | Some clients forbid DoS or social engineering |
| Which accounts are provided? | Role coverage |
| Is production or staging? | Data handling |
| Who is the emergency contact? | Stop conditions |
| What are the testing windows? | Avoid peak traffic |

Write the answers down. "The client said it was fine" is not evidence.

### Phase 1 — Reconnaissance

Deliverable: an asset inventory with technology and authentication notes.

- Passive discovery (certificates, DNS, public code).
- Active probing (status, titles, tech stack).
- Authentication surface mapping.

Time: 10–15% of the engagement.

### Phase 2 — Mapping

Deliverable: a route map and a role matrix.

- Browse every feature with the proxy on.
- Record API calls and versions.
- Identify all roles and their intended capabilities.
- Note third-party integrations.

Time: 15%.

### Phase 3 — Testing

Work through classes in a fixed order so coverage is provable:

1. Authentication and session management.
2. Access control (horizontal, vertical, tenant).
3. Injection (SQL, command, template, LDAP).
4. Client-side (XSS, CSRF, postMessage, CORS).
5. Server-side request handling (SSRF, uploads, deserialisation).
6. Business logic and race conditions.
7. Configuration and information disclosure.

For each class: test the highest-value endpoints first, record negative results,
and stop when the marginal return drops.

Time: 45–55%.

### Phase 4 — Exploitation and impact

For each confirmed finding, answer:

- What can an attacker do?
- Which precondition is required?
- How many users or records are affected?
- What is the business consequence?

Stop at proof. Do not pivot through production systems, do not modify data beyond
your own accounts, and do not establish persistence.

Time: 10%.

### Phase 5 — Reporting

Write while testing, not after. Each finding note should contain the request,
response, impact and fix as soon as it is confirmed.

Time: 15–20%, including review.

### Phase 6 — Retest

After remediation, verify the specific finding and one adjacent variation. A patch
that blocks one payload is not a fix.

### Time boxing

A practical allocation for a five-day application test:

| Day | Focus |
| --- | --- |
| 1 | Scoping, recon, mapping, authentication |
| 2 | Access control and session management |
| 3 | Injection and server-side classes |
| 4 | Client-side, business logic, configuration |
| 5 | Confirmation, report writing, review |

Adjust for application size, not for how interesting a single bug is.

### Coverage tracking

Use a matrix:

| Area | Tested | Findings | Notes |
| --- | --- | --- | --- |
| Login | yes | 1 | enumeration via reset |
| Admin panel | yes | 0 | role checks enforced |
| File upload | partial | 0 | blocked at edge |

Negative results are part of the report. They tell the client what was covered.

### Evidence discipline

- Timestamp every note.
- Save raw requests, not screenshots of them.
- Redact secrets as you go, not at the end.
- Keep a chain-of-custody note for any data viewed.
- Use one naming convention: `F-01-idor-invoices.md`.

## Master — Advanced edge cases, chaining and defense

Senior testers adapt the plan to risk. A fintech API gets deep authorisation and race-condition work; a marketing site gets configuration and supply-chain review. They keep a running timeline of tests and time boxes, and they stop when marginal value drops. They write findings as they go rather than from memory at the end. They communicate critical issues immediately through the agreed channel. Their report separates what was tested, what was found, what could not be tested and what remains unknown.

### Professional conduct

- Follow the engagement rules and stop immediately if you risk real data or availability.
- Keep a timestamped log of actions and evidence so findings are defensible.
- Report critical findings early and remove all test accounts, shells and files at the end.

### Common mistakes

- Testing without written scope.
- Spending day one on the first interesting endpoint.
- Forgetting authenticated areas because the login was slow.
- Reporting without reproduction steps.
- Retesting only the exact payload from the report.

### Toolbox

| Phase | Tools |
| --- | --- |
| Recon | subfinder, httpx, whatweb, nmap |
| Mapping | Burp Suite, browser DevTools |
| Testing | Burp Suite, ffuf, sqlmap, custom scripts |
| Evidence | Markdown, curl, screen recorder |
| Reporting | report template, CVSS calculator |

### Practice lab

1. Write a scope document for a lab application.
2. Run phases 1–2 and produce an inventory and role matrix.
3. Test one class per phase-3 category and record results.
4. Write two findings in the report template.
5. Perform a peer review of the coverage matrix.

### Further reading

- OWASP WSTG — testing framework.
- PTES — penetration testing execution standard.
- OWASP ASVS — verification requirements for remediation advice.
