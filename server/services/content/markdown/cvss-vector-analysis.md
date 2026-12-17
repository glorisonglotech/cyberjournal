## Know — Foundations and terminology

CVSS is a formula for describing the technical severity of a vulnerability. A vector string such as CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H encodes the metrics used to calculate a base score. Teams argue about scores because they plug in different assumptions. Reading the vector shows exactly which assumptions produced the number, and environmental metrics show how the score changes for a particular organisation.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Base metrics** | Intrinsic qualities: attack vector, complexity, privileges, user interaction, scope, and confidentiality, integrity and availability impact. |
| **Temporal metrics** | Qualities that change over time, such as exploit code maturity, remediation level and report confidence. |
| **Environmental metrics** | Organisation-specific factors such as modified attack vector, business criticality and existing controls. |
| **Attack vector (AV)** | Network, adjacent, local or physical: how far away the attacker must be. |
| **Scope (S)** | Whether the vulnerable component and impacted component are the same security authority. |
| **CVSS score** | A 0.0 to 10.0 number derived from the selected metrics; it is severity, not business risk. |

### Sample content notice

> [!NOTE]
> This is **sample editorial content** shipped with Glorison Cyber Journal to demonstrate the news and analysis format. It is not reporting on a real incident, and it references no specific CVE record. The scoring discussion is accurate and follows the FIRST CVSS v3.1 specification.

### Summary

Two teams score the same vulnerability 9.8 and 6.5, then spend a meeting arguing about who is wrong. Usually neither is: they are scoring different systems, and only one of them is reading the vector string.

The base score is a property of the vulnerability. The **environmental** score is a property of your exposure. Prioritisation needs the second one.

## Understand — How it works under the hood

The base score combines exploitability and impact, but the meaning comes from individual metrics. AV:N means reachable over a network and usually raises severity. AC:H for a race condition lowers it. PR:L or PR:H means the attacker first needs an account. UI:R means a victim must click or open something. Scope changes whether the attacker can affect other components beyond the vulnerable one. Environmental metrics then let the consumer override these values: if the vulnerable server is isolated, MAV changes from network to local. Two teams can get different scores because one assumes no authentication is needed while the other knows a valid account is required.

### How it works, step by step

1. **Read the vector left to right.** Translate each abbreviation into a plain assumption.
2. **Recreate the base score.** Use a calculator and compare your result with the published number.
3. **Test the assumptions.** Check whether the attacker needs an account, a click, a local position or a race win.
4. **Apply environment.** Change only metrics supported by the deployed configuration and existing controls.
5. **Communicate both.** Report the base vector and the environmental narrative; do not hide uncertainty inside a score.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Where the argument comes from

A CVSS v3.1 vector looks like this:

```text
CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H
```

Each metric is a decision, and each decision moves the score:

| Metric | Value | Meaning |
| --- | --- | --- |
| AV | N | Reachable over the network |
| AC | L | No special conditions to exploit |
| PR | N | No privileges required |
| UI | N | No user interaction |
| S | U | Impact stays within the vulnerable component |
| C / I / A | H / H / H | Total loss of confidentiality, integrity, availability |

That combination is 9.8 — the maximum for a network-facing unauthenticated issue. It is also the *default* score assigned to a lot of published CVEs, whether or not the vulnerable component is reachable.

### The metric teams disagree about

`PR` (privileges required) causes most of the real-world divergence. An issue that is critical system-wide may require an authenticated account, which changes `PR:N` to `PR:L` and pulls a 9.8 down to 8.8.

`AC` is the next one. `AC:H` exists for attacks with a race condition, a non-default configuration, or a dependency on timing. A high base score with `AC:H` is a real vulnerability with an unreliable exploit — different operational urgency.

```text
CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H   → 8.1
CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H   → 7.8
```

Same impact metrics, very different exposure.

### Environmental metrics are the ones you control

The environmental group lets you re-score the vulnerability **for your deployment**:

```text
CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H/E:P/RL:O/RC:C/CR:H/IR:H/AR:M
```

| Metric | Value | Why |
| --- | --- | --- |
| E (Exploit code maturity) | P — proof of concept | No weaponised exploit observed |
| RL (Remediation level) | O — official fix | Vendor patch available |
| RC (Report confidence) | C — confirmed | Reproducible |
| CR / IR / AR | H / H / M | Availability matters less than data integrity here |

Environmental scoring is where a 9.8 becomes a 7.4 for an internal-only service behind SSO — or stays a 9.8 because the service is internet-facing and holds regulated data. Both answers are defensible; the vector documents which assumption produced it.

> [!TIP]
> Record the vector and the reasoning next to the ticket. "High, because CVSS says so" is not a prioritisation decision anyone can audit later.

### What the score does not measure

- **Business context.** A 9.8 in a decommissioned staging environment outranks nothing.
- **Exploit availability.** Check CISA KEV or equivalent before trusting a base score alone.
- **Compensating controls.** WAF rules, network segmentation and monitoring change practical risk without changing the vector.
- **Asset criticality.** CVSS has no concept of "this database is the company".

A workable prioritisation combines four inputs:

1. Base score (severity of the flaw)
2. Known exploitation in the wild (KEV, vendor advisories)
3. Reachability from an untrusted network
4. Asset criticality and data classification

### Practical triage order

| Priority | Condition |
| --- | --- |
| Now | Internet-facing, known exploited, no compensating control |
| This sprint | Internet-facing, high base score, exploit code public |
| Planned | Internal, authenticated, high impact |
| Monitor | Requires local access or non-default configuration |

## Master — Advanced edge cases, chaining and defense

Strong analysts use CVSS as a common language, then add business context. They write a short rationale for each contentious metric and separate severity from priority: an internet-facing authentication bypass with public exploit code may outrank a higher-scoring bug that needs physical access. They know CVSS v4.0 adds exploitability and subsequent-system metrics and can produce different numbers, so they state the version. They also know what CVSS does not measure: data sensitivity, regulatory impact, detection likelihood, exploit availability over time and the cost of a fix. A score never replaces a clear impact statement.

### How to use the score in triage

- Score the actual deployed configuration and state every assumption that affects the result.
- Combine CVSS with asset criticality, exposure and known exploitation when setting repair priority.
- Revisit temporal and environmental metrics as patches, mitigations and exploit code appear.

### Common beginner mistakes

- Treating the base score as business risk without asset context.
- Changing a metric to get the number you expected instead of defending the assumption with evidence.
- Comparing CVSS v3.1 and v4.0 scores directly as if they use the same formula.

### Lessons Learned

- Read the **vector**, not the number. The number is a summary; the vector is the argument.
- Base score is a starting point; environmental score is the decision.
- Document assumptions at the time of triage — they are the audit trail.
- A prioritisation model that never says "later" is not a model.

### References

- FIRST — Common Vulnerability Scoring System v3.1: Specification Document
- FIRST — CVSS v3.1 User Guide, environmental metric guidance
- CISA — Known Exploited Vulnerabilities catalog
