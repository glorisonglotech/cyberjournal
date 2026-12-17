## Know — Foundations and terminology

A penetration test report is the main deliverable of an engagement. It communicates what was tested, what was found, how serious each finding is, how to reproduce it and how to fix it. It serves two audiences: executives who need risk and priorities, and engineers who need precise technical details. A good report is accurate, clear, reproducible and free of unsupported claims.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Executive summary** | A short, non-technical overview of the engagement, key risks and priorities. |
| **Finding** | A documented vulnerability with title, severity, affected asset, description, evidence, impact, reproduction and remediation. |
| **Scope and approach** | A description of what was tested, when, with which accounts and any limitations. |
| **CVSS** | A severity scoring system; useful for consistency but not a replacement for business impact. |
| **Remediation** | Specific advice that addresses the root cause, with references where useful. |
| **Retest** | A follow-up check after fixes to confirm the issue is resolved. |

### The report is the product

A penetration test is judged by its report. Findings that are not reproducible,
impact that is not explained, and remediation that is not actionable all reduce the
value of the work — regardless of how good the testing was.

The penetration test report is the final deliverable of a security assessment. It is what the client actually pays for — not the testing itself, but the documentation of what was found, what it means, and how to fix it. A well-written report can make the difference between a successful engagement and one where the findings are ignored.

### Learning objectives

By the end of this tutorial you will be able to:

- Structure a professional penetration test report.
- Write findings that engineers can reproduce and fix.
- Communicate risk to non-technical readers.
- Apply CVSS consistently and explain adjustments.
- Understand the importance of clear, actionable reporting.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- Completed testing with captured evidence.
- A report template.
- The engagement scope document.

### Executive summary

Answer three questions in plain language:

1. How exposed is the organisation today?
2. What are the two or three issues that matter most?
3. What should be done first?

Avoid: vulnerability names without context, severity counts without meaning, and
"the application is insecure".

```text
Two issues require action before the next release. An authorisation flaw allows
any signed-in customer to read other customers' invoices, and an outdated library
allows remote code execution on the public API host. Both are remediable within
the current sprint; the remaining findings are configuration hardening.
```

## Understand — How it works under the hood

Reports are read in layers. An executive reads the summary and severity chart; a manager reads findings and remediation plans; an engineer reads reproduction steps and evidence. Structure should support all three. Each finding is an argument: here is the state, here is the action, here is the result, here is why it matters. Severity must match evidence and preconditions. Limitations and negative results build trust because they show what the test did not cover.

### How it works, step by step

1. **Capture as you test.** Write finding notes and evidence immediately after confirmation.
2. **Structure findings.** Use a consistent template with severity, affected asset, description, impact, reproduction and fix.
3. **Assess and rate.** Apply CVSS plus business context; justify the rating.
4. **Write the narrative.** Draft the executive summary, scope, approach, limitations and conclusion.
5. **Quality review.** Check redaction, reproducibility, grammar and consistency before delivery.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is a penetration test report?

A penetration test report is a document that summarizes the security assessment, describes the vulnerabilities found, explains their impact, and provides recommendations for remediation. It is the primary output of a penetration test.

**Why the report matters:**
- It is the only thing the client keeps after the test is done.
- Executives read it to understand risk.
- Engineers use it to fix the issues.
- It may be shared with auditors, regulators, or partners.
- It reflects the quality and professionalism of your work.

**Who reads the report:**
- **Executives:** Want to know the business risk and what to fix first.
- **Engineers:** Want to reproduce the issues and understand how to fix them.
- **Auditors:** Want evidence that testing was done properly.
- **Security teams:** Want technical details and context.

**Report vs. bug bounty report:**
- Penetration test reports are more comprehensive and formal.
- They include scope, methodology, and executive summary.
- They are typically confidential documents for the client only.
- Bug bounty reports are shorter and focused on a single finding.

### Structure

```text
1. Cover                  — client, dates, classification
2. Executive summary      — 1 page, no jargon
3. Scope and approach     — what was tested, what was not
4. Risk summary           — counts by severity, trend
5. Findings               — one section per finding
6. Remediation roadmap    — prioritised actions
7. Appendices             — tooling, coverage matrix, evidence index
```

### Scope and approach

State clearly:

- Hosts, paths and accounts tested.
- Techniques permitted and used.
- What was excluded and why.
- Testing window and any interruptions.
- Limitations: no load testing, no source review, no mobile build available.

Limitations protect both parties. They also explain why a later finding is not a
missed one.

### Finding template

```markdown
## F-02 — Horizontal privilege escalation on invoice downloads

**Severity:** High (CVSS 7.1)
**Affected asset:** https://app.example.com/api/v1/invoices/{id}/download
**Status:** Open

### Description
The endpoint authorises the request by session but does not verify that the
invoice belongs to the caller, allowing any authenticated user to download another
customer's invoice.

### Impact
An attacker with a free account can enumerate invoice identifiers and retrieve
billing addresses, line items and the last four digits of payment cards for all
customers.

### Reproduction
1. Sign in as customer A and download invoice 4821.
2. Capture the request.
3. Sign in as customer B and replay it.
4. Observe a 200 response containing customer A's invoice.

### Evidence
- `evidence/F-02-request.txt`
- `evidence/F-02-response.json`
- `evidence/F-02-screenshot.png`

### Remediation
Scope the query by owner: `WHERE id = ? AND customer_id = ?`, return 404 for
non-owned objects, and add an authorisation test to the endpoint's suite.

### References
- OWASP Top 10 A01
- WSTG-ATHZ-02
```

### Severity and CVSS

| Step | Guidance |
| --- | --- |
| Base score | Score the technical impact |
| Context | Adjust for data sensitivity and exposure |
| Explanation | One sentence per metric that matters |
| Consistency | Same class, same reasoning across findings |

Do not inflate. A report where everything is critical is a report nobody reads
carefully.

### Remediation roadmap

Group actions by effort and risk:

| Priority | Action | Effort | Findings |
| --- | --- | --- | --- |
| 1 | Add ownership checks to invoice endpoints | Low | F-02 |
| 1 | Patch the vulnerable library | Low | F-05 |
| 2 | Restrict CORS to known origins | Low | F-07 |
| 3 | Introduce a coverage gate in CI | Medium | F-09 |

Engineers can act on this table. "Fix all findings" cannot be scheduled.

### Writing style

- Past tense for what was observed, imperative for what to do.
- One idea per paragraph.
- No marketing language.
- Define acronyms on first use.
- Keep sentences under 25 words where possible.

### Quality review

Before delivery:

1. Reproduce every finding from the report alone.
2. Check that every screenshot is redacted.
3. Verify severity consistency.
4. Confirm scope statements match the signed document.
5. Have a second person read the executive summary.

## Master — Advanced edge cases, chaining and defense

Experienced consultants write for action. They group related findings, avoid padding the report with low-value noise and explain chains clearly. They include positive observations and coverage gaps. They tailor remediation to the client's stack and priorities, distinguishing quick mitigations from long-term fixes. They present findings to both technical and non-technical stakeholders, answer questions and support retesting. They keep a master copy and delivered redacted version, because real client evidence must be handled carefully.

### Report quality rules

- Use a consistent finding template and redact real customer data.
- Tie every severity rating to impact and preconditions, not to a scanner score alone.
- Include scope, limitations and negative results so readers know what was not tested.

### Common mistakes

- Reporting scanner output without manual verification.
- Missing reproduction steps.
- Severity inflation.
- No limitations section.
- Evidence that includes real customer data.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Writing | Markdown, Word template |
| Severity | CVSS calculator |
| Evidence | Burp exports, redaction tool |
| Diagrams | draw.io |

### Practice lab

1. Write two findings using the template.
2. Score each with CVSS and justify one adjustment.
3. Write a one-page executive summary for a mixed audience.
4. Build a three-priority remediation roadmap.
5. Have a peer reproduce one finding from your write-up alone.

### Further reading

- PTES — reporting guidance.
- OWASP WSTG — reporting.
- FIRST — CVSS v3.1 specification.
