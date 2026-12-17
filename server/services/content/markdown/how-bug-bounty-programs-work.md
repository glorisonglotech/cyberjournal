## Know — Foundations and terminology

A bug bounty programme is more than a payment page. It is a pipeline: you submit a report, a triage team checks scope and reproducibility, an engineer confirms the issue, the programme assigns severity, and finance pays according to policy. Knowing this pipeline explains why clear reports get faster decisions and why a valid bug can still be marked duplicate or informational.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Triage team** | The people who first review incoming reports, often a security team or a managed provider. |
| **Severity** | The rating that maps a finding to a reward band, often using CVSS plus business context. |
| **Duplicate** | A finding already reported or already known internally. |
| **Informational** | A valid observation with no clear security impact, usually unpaid. |
| **Reputation** | A score on the platform that can unlock private programmes and higher trust. |
| **Safe harbour** | Language promising good-faith researchers will not be pursued for following the policy. |

### The part nobody explains

A bug bounty programme is a queue with a business model attached. Understanding
the queue explains most of the frustration beginners experience: why a valid bug
is marked duplicate, why severity feels arbitrary, and why a detailed report can
sit untouched for a week.

Bug bounty programs are initiatives where organisations pay security researchers (also called bug hunters or ethical hackers) for finding and reporting security vulnerabilities in their software. It is a way for companies to leverage the global security community to find issues that their internal teams might miss.

### Learning objectives

By the end of this tutorial you will be able to:

- Describe the lifecycle of a report from submission to payout.
- Read a programme's policy and predict how it will be triaged.
- Estimate severity the way a triager does, not the way a scanner does.
- Handle duplicates, disagreements and scope questions professionally.
- Understand the business model behind bug bounty programs.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **What is cybersecurity:** Complete "What is cybersecurity? A first-principles introduction" to understand ethical security practice.
- A platform account.
- One or two disclosed reports read end to end.
- Familiarity with CVSS base metrics.

## Understand — How it works under the hood

Programmes balance three goals: find real risk, keep customers safe and control cost. Triage therefore checks scope first, then reproducibility, then impact. A report with exact requests, a clear title and a short video often reaches an engineer faster than a long narrative. Severity is a business calculation: the same IDOR might be low on a public profile and critical on a private invoice. Duplicates are a timing and uniqueness problem, not a judgment on your skill. Understanding these incentives lets you write reports that reduce uncertainty for the reviewer.

### How it works, step by step

1. **Submit.** The report enters the platform with a title, summary, steps, impact and evidence.
2. **Triage review.** Staff check scope, validity, duplicate status and missing information.
3. **Engineering validation.** The vendor reproduces the issue and may ask questions.
4. **Severity and reward.** The programme applies its policy, rating scale and bounty table.
5. **Fix and disclosure.** The vendor patches, retests and agrees a disclosure timeline with you.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is a bug bounty program?

A bug bounty program is a formal arrangement where organisations offer monetary rewards to individuals who discover and report security vulnerabilities. Think of it as a crowdsourced security audit.

**How it works:**
1. A company launches a program, defining what is in scope (what you can test) and the rewards for different severity levels.
2. Security researchers test the company's applications within the defined scope.
3. When a researcher finds a vulnerability, they submit a report through the platform.
4. The company's security team reviews the report (triage).
5. If valid, the company fixes the vulnerability and pays the researcher.
6. The researcher may be credited publicly (depending on disclosure terms).

**Why companies run bug bounties:**
- Internal teams cannot find everything — fresh eyes help.
- It is often cheaper than hiring more full-time security staff.
- It demonstrates a commitment to security to customers.
- It helps find vulnerabilities before malicious actors do.

**Why researchers participate:**
- Monetary rewards for findings.
- Learning and skill development.
- Building reputation in the security community.
- Access to real-world targets to practice on.

### The report lifecycle

```text
submit -> triage -> validation -> severity -> duplicate check -> bounty -> disclosure
             |            |            |
             +-- needs info +-- not reproducible
```

Each stage has a different reader:

| Stage | Reader | What they need |
| --- | --- | --- |
| Triage | Programme coordinator | Clear steps, clear scope |
| Validation | Security engineer | A request they can replay |
| Severity | Programme owner | Business impact, not payload |
| Duplicate check | Internal tracker | The specific endpoint and parameter |

Write for the busiest reader first. If the first screen of your report does not
state the endpoint, the impact and the reproduction, you have made triage harder.

### Severity is a business calculation

CVSS gives you a number. Programmes adjust it with context you may not see:
whether the affected tenant is a paying customer, whether the data is regulated,
whether exploitation requires an account, and whether the bug is already known
internally.

A useful approximation:

| Finding | Typical rating | Why |
| --- | --- | --- |
| IDOR on your own invoice only | Low | No cross-user impact |
| IDOR exposing other users' PII | High | Confidentiality across tenants |
| Stored XSS in an admin-only panel | Medium | Requires privileged victim |
| Stored XSS in a public comment | High | Any visitor is a victim |
| SSRF with cloud metadata read | Critical | Credential exposure |
| Missing rate limit on login | Informational | Only matters with weak passwords |

> [!IMPORTANT]
> Never inflate severity to negotiate. A triager who downgrades one report reads
> the next one more sceptically.

### Reading a policy properly

Policies differ in ways that change your testing:

- **Safe harbour wording.** Some programmes grant legal protection only for
  listed techniques.
- **Automated scanning rules.** Many allow it with rate limits; some forbid it.
- **Data handling.** Most forbid accessing real user data beyond the minimum
  needed to prove impact. Screenshot one record, not a table.
- **Out-of-scope classes.** Self-XSS, missing security headers, and clickjacking
  on non-sensitive pages are commonly excluded.
- **Disclosure terms.** Some allow public write-ups after a fixed period; others
  require permission.

If a policy is ambiguous, ask in the programme's public channel or via the
submission form before testing. A question costs a day; a ban costs the programme.

### Duplicates

Duplicates are not a judgement on your skill. They are a signal that the
endpoint is well-tested. Two practical responses:

1. **Differentiate.** If your report shows a distinct impact path (for example,
   the same IDOR but reachable unauthenticated), say so explicitly in the first
   paragraph.
2. **Move upstream.** If an endpoint is saturated, test the features around it:
   exports, integrations, admin tooling, mobile APIs, and older API versions.

### When triage disagrees

Respond with evidence, not argument:

- Restate the impact in one sentence.
- Provide the exact request and response that demonstrates it.
- Ask a specific question: "Is the `tenant_id` parameter considered
  user-controlled in this endpoint?"
- Accept a scope ruling once it is given. Escalation is for process failures,
  not for disagreements about severity.

### Payment mechanics

Most programmes pay on a schedule after validation, not at submission. Factors
that delay payment: missing tax information, unresolved duplicate disputes, and
reports that need a fix deployed before closure.

Keep your payout profile complete before you need it. A validated critical that
cannot be paid is a support ticket.

## Master — Advanced edge cases, chaining and defense

Top researchers learn the policy's edge cases: which assets are in scope, how chain severity is scored, what counts as a duplicate and how disputes are handled. They build a reusable report template and a private evidence folder. They keep communication factual when a triager disagrees and support their case with policy text and a minimal reproduction. They also understand programme maturity: VDPs pay no money but build reputation, while mature programmes may use custom severity matrices. The goal is a long-term relationship, not winning one argument.

### How to work well with programmes

- Read the full policy, including exclusions and safe harbour, before testing.
- Make every report reproducible without needing your account or machine.
- Keep one finding per report and answer triage questions promptly.

### Common mistakes

- Submitting a scanner output with no manual confirmation.
- Describing impact you did not observe.
- Testing an asset that resolves to a third party.
- Arguing severity in the report body instead of stating impact once.
- Forgetting that a "won't fix" is still useful information about the programme.

### Practice lab

1. Choose a programme with disclosed reports.
2. Read five reports and classify each by the severity table above.
3. Compare your classification with the actual awarded severity.
4. Rewrite the weakest report's summary so the endpoint, impact and reproduction
   appear in the first three lines.

### Further reading

- HackerOne — programme policy templates and disclosure guidelines.
- Bugcrowd — Vulnerability Rating Taxonomy (VRT), a useful second opinion on severity.
- FIRST — CVSS v3.1 specification.
- OWASP — Vulnerability disclosure cheat sheet.
