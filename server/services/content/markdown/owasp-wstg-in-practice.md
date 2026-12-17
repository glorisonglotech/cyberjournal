## Know — Foundations and terminology

The OWASP Web Security Testing Guide (WSTG) is a catalogue of test cases grouped into categories such as information gathering, configuration, authentication, session management, input validation, error handling, cryptography, business logic and client-side testing. Each test has an identifier such as WSTG-ATHN-01. In practice, the guide is a coverage checklist that sits under your own test plan; it does not decide what matters most for a given application.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **WSTG** | OWASP Web Security Testing Guide, a structured library of web security test cases. |
| **Test ID** | A stable code such as WSTG-INPV-05 that identifies one test case. |
| **Coverage matrix** | A spreadsheet or table showing which tests were run on which areas. |
| **Applicability** | Whether a test is relevant to the technology and design in scope. |
| **Negative result** | A documented test that found nothing, useful to prove coverage. |
| **Traceability** | The link from a report finding back to the test that found it and the evidence. |

### A checklist is not a strategy

The OWASP Web Security Testing Guide is a catalogue of test cases with stable
identifiers. Its value is coverage: you can point at `WSTG-ATHZ-02` and say what
you tested, what you found, and what you did not.

The OWASP Web Security Testing Guide (WSTG) is a comprehensive document that describes how to test web applications for security vulnerabilities. It provides a standardised approach to testing with stable identifiers for each test case.

### Learning objectives

By the end of this tutorial you will be able to:

- Navigate the WSTG structure and identifiers.
- Turn test cases into a coverage matrix for an engagement.
- Record negative results so coverage is defensible.
- Map findings back to WSTG categories in a report.
- Understand how to use the WSTG effectively in your testing.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- The WSTG document (web or PDF).
- A spreadsheet.
- A target and scope.

## Understand — How it works under the hood

A checklist on its own produces shallow testing because beginners tick boxes without understanding context. The WSTG works best as a second layer: your methodology decides the order, and WSTG identifiers make coverage explicit. For each category, you decide which tests apply to the stack and business flow, record why a test is skipped and attach evidence to those performed. This makes gaps visible and helps reviewers trust the result.

### How it works, step by step

1. **Select applicable categories.** Choose tests based on the application type, features and scope.
2. **Map to assets.** List endpoints, roles and workflows that each test applies to.
3. **Test and record.** Run the test, note the result, evidence and timestamp.
4. **Review gaps.** Find untested areas and prioritise them by risk.
5. **Report with references.** Link each finding to affected area and relevant WSTG test.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is the OWASP WSTG?

The OWASP Web Security Testing Guide is an open-source guide for testing web applications. It provides:
- Standardised test cases with unique identifiers
- Step-by-step testing procedures
- Coverage of all major web vulnerability categories
- A common language for security testing

**Why use the WSTG:**
- **Standardisation:** It gives you a framework that other professionals recognise.
- **Coverage:** It helps ensure you do not miss important test areas.
- **Reporting:** You can reference specific test codes in your reports.
- **Learning:** It is a great way to learn systematic testing.

**How it differs from OWASP Top 10:**
- OWASP Top 10 is a risk awareness document — the top 10 most critical risks.
- WSTG is a testing guide — how to actually test for those risks and more.
- Use Top 10 for explaining risk to stakeholders.
- Use WSTG for planning and documenting your testing.

### Structure

The guide is organised by category:

| Code | Category |
| --- | --- |
| INFO | Information gathering |
| CONF | Configuration and deployment |
| IDNT | Identity management |
| ATHN | Authentication |
| ATHZ | Authorisation |
| SESS | Session management |
| INPV | Input validation |
| ERRH | Error handling |
| CRYP | Cryptography |
| BUSL | Business logic |
| CLNT | Client-side testing |
| APIT | API testing |

Each test has a code, an objective, and how-to-test guidance. Use the objective,
not the steps: the steps assume a generic application.

### Building a coverage matrix

```text
WSTG ID       Test                                  Applicable  Status   Finding
INFO-01       Conduct search engine discovery        yes         done     -
INFO-05       Review webpage content                 yes         done     F-03
CONF-01       Test network infrastructure            partial     done     -
ATHN-01       Test credentials over encrypted chan.  yes         done     -
ATHN-04       Test for bypassing authentication      yes         done     F-01
ATHZ-01       Test directory traversal               yes         done     -
ATHZ-02       Test bypassing authorization schema    yes         done     F-02
SESS-02       Test cookie attributes                 yes         done     -
INPV-05       Test for SQL injection                 yes         done     -
CLNT-01       Test DOM-based XSS                     yes         done     -
BUSL-01       Test business logic data validation    partial     done     -
```

Three columns carry the weight: **Applicable**, **Status**, **Finding**. A test
that does not apply should say why in a notes column.

### Prioritising within the matrix

Not every test deserves equal time. Weight by:

1. **Attack surface** — endpoints exposed without authentication.
2. **Data sensitivity** — anything with PII, payments or credentials.
3. **Historical risk** — access control and authentication fail most often.
4. **Change velocity** — recently shipped features are less tested.

A realistic pass covers INFO, CONF, ATHN, ATHZ, SESS, INPV and BUSL thoroughly and
samples CRYP, ERRH and CLNT based on exposure.

### Recording negative results

A report that says "no authorisation issues found" is weaker than:

> WSTG-ATHZ-02 tested across 14 endpoints with three roles; horizontal access
> enforced with 403/404 responses on all object endpoints; no vertical escalation
> observed from the `member` role.

The second version is verifiable and shows method.

### Using the guide during testing

- Open the relevant test page when you start a category.
- Rewrite each objective as a hypothesis on your target.
- Record the exact request that answered it.
- Note the WSTG code beside the finding for the report.

Do not follow the guide's example payloads literally. They are demonstrations,
not a test plan for your application.

### Mapping findings for the report

```text
F-02 — Horizontal privilege escalation on invoices
WSTG: ATHZ-02, ATHZ-04
OWASP Top 10: A01 Broken Access Control
CVSS: AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N (7.1 High)
```

The mapping helps the client's remediation tracking and gives your report a
structure reviewers recognise.

## Master — Advanced edge cases, chaining and defense

Experienced testers tailor the WSTG to the engagement and automate only the stable parts. They know the guide evolves; they check version and category changes. They use the matrix to communicate with clients: which areas were covered, which were not applicable, which were blocked by time or access. They combine it with business-logic and threat-modelling work that no checklist fully captures, and they keep negative results because they answer the client's question, "Did you test X?"

### Making the checklist useful

- Adapt test selection to the actual application; skip tests with a recorded reason.
- Attach concrete evidence or a clear negative result to each tested item.
- Use the matrix to plan daily work and to show coverage in the final report.

### Common mistakes

- Treating the checklist as complete coverage when half the tests were skipped.
- Applying tests that do not fit the technology (LDAP tests on a JWT-only API).
- Reporting the WSTG code instead of the impact.
- Skipping authenticated testing because credentials were not provided.
- Not recording negative results.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Test catalogue | OWASP WSTG |
| Coverage tracking | spreadsheet |
| Request capture | Burp Suite |
| Severity mapping | CVSS, OWASP Top 10 |

### Practice lab

1. Build a matrix of 15 WSTG tests relevant to a lab application.
2. Mark applicability and justify exclusions.
3. Execute five tests and record requests for each.
4. Write one positive and one negative result in report language.
5. Map the positive finding to WSTG, Top 10 and CVSS.

### Further reading

- OWASP Web Security Testing Guide.
- OWASP Top 10 (2021).
- OWASP ASVS — verification requirements.
