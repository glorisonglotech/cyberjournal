## Know — Foundations and terminology

The OWASP Top 10 is a list of ten broad web application security risk categories, updated periodically from industry data. It is an awareness and prioritisation tool, not a complete testing standard. Each category describes a root cause such as broken access control, cryptographic failures, injection, insecure design or vulnerable components. Understanding the cause behind each category helps you choose the control that actually removes the risk.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Broken access control** | Users can act outside their intended permissions, often by changing IDs, routes or HTTP methods. |
| **Cryptographic failures** | Sensitive data is exposed because encryption, hashing, randomness or key management is weak or missing. |
| **Injection** | Untrusted data is interpreted as code or a query by SQL, the OS, an expression language or the browser. |
| **Insecure design** | The architecture lacks controls or threat modelling, so no amount of correct coding fixes the flaw. |
| **Security misconfiguration** | Defaults, debug settings, open cloud storage, permissive CORS or missing hardening expose the system. |
| **SSRF** | The server is tricked into requesting an attacker-chosen destination, often internal or cloud metadata. |

### Categories are symptoms

The OWASP Top 10 groups failure modes, not attack techniques. Learning it as a
list of names produces checklists; learning the root cause behind each category
produces fixes.

### Learning objectives

By the end of this tutorial you will be able to:

- Explain each 2021 category by its underlying design mistake.
- Identify the control that removes the class rather than the instance.
- Recognise which categories a given finding belongs to.
- Avoid treating the list as a complete testing standard.
- Give real-world examples of each vulnerability type.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- Basic web development knowledge.
- One lab application to map examples onto.

## Understand — How it works under the hood

Each Top 10 category groups many weaknesses with different mechanics. Access control fails when checks are missing on server routes or object lookups. Cryptographic failures happen when data is stored in plain text, hashed with fast unsalted functions or sent over HTTP. Injection occurs when data crosses into a parser without separation. Vulnerable components fail when known flaws in dependencies are reachable. Logging failures matter because attacks go unseen. The list is a map of where to look, not a test script; a real assessment tests each applicable category in the target's own context.

### How it works, step by step

1. **Map categories to the app.** Decide which categories apply to its features and stack.
2. **Trace each to root causes.** For example, access control means checking every object reference, not only login pages.
3. **Test with target-specific cases.** Use the app's actual parameters, roles and workflows.
4. **Classify findings.** Map each finding to a category and the exact root cause.
5. **Choose controls.** Prefer design and code fixes that remove the class over one-off blocks.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is the OWASP Top 10?

The OWASP Top 10 is a list of the ten most critical web application security risks. It is updated every few years by security professionals based on real-world data. The current version is 2021.

**Important:** This is not a checklist. It is a risk awareness document. It tells you where to focus your testing, not how to test everything.

### How to use this list

Think of the OWASP Top 10 as a map of the most dangerous areas in web security. When you find a vulnerability, you can classify it under one of these categories to help explain the risk to developers and stakeholders.

**Do not:**
- Assume you have tested everything just because you checked all ten categories.
- Use it as a compliance checklist.
- Memorise the names without understanding the problems.

**Do:**
- Use it to structure your reports.
- Use it to prioritise what to fix first.
- Use it to explain risk to non-technical people.

### A01 — Broken access control

#### What it is

Access control is about who can do what. Broken access control means the application does not properly check if a user is allowed to perform an action.

#### Root cause

The server checks identity (who you are) but not entitlement (what you are allowed to do). Authorisation is implemented per-endpoint, inconsistently, often in the UI only.

#### Real-world example

Imagine an online banking application. When you log in as user `alice`, you can view your account at `/account/12345`. If you change the URL to `/account/67890` (another user's account) and the server shows you that data, that is broken access control.

**Typical bug:** `GET /api/invoices/4821` returns another user's invoice.

#### Why this happens

Developers often:
- Check permissions in the frontend (JavaScript) instead of the backend.
- Add checks to some endpoints but forget others.
- Assume that if a user is logged in, they can access everything.
- Use simple checks like "is user an admin?" without checking if they own the specific resource.

#### How to test it

1. **Horizontal privilege escalation:** Log in as one user, try to access another user's data by changing IDs in URLs or parameters.
2. **Vertical privilege escalation:** Log in as a normal user, try to access admin functions.
3. **Parameter tampering:** Change parameters like `user_id`, `account_id` or `role` in requests.

#### The fix

**Class-level fix:** Enforce ownership in the data query, centralise policy checks, deny by default, test authorisation in CI.

**Example:** Instead of checking "is this user an admin?", check "does this user own the specific resource they are trying to access?"

### A02 — Cryptographic failures

#### What it is

Cryptographic failures happen when sensitive data is not properly protected. This includes passwords, credit card numbers, personal information and secrets.

#### Root cause

Data protected with the wrong primitive, or not at all.

#### Real-world examples

**Example 1:** A website stores passwords as MD5 hashes. MD5 is broken and can be cracked quickly. An attacker who steals the database can recover many passwords.

**Example 2:** An application transmits credit card numbers over HTTP instead of HTTPS. Anyone on the network can intercept them.

**Example 3:** API keys are hardcoded in the frontend JavaScript. Anyone who views the source can steal them.

#### Why this happens

Developers often:
- Use old, broken algorithms (MD5, SHA1) because they are easy to implement.
- Disable HTTPS in development and forget to enable it in production.
- Store secrets in configuration files that get committed to version control.
- Assume encryption is too complex and skip it.

#### How to test it

1. **Check for HTTPS:** Use a tool like `testssl.sh` or simply check if the site uses HTTPS everywhere.
2. **Inspect cookies:** Look for the `Secure` and `HttpOnly` flags on cookies.
3. **Review source code:** Search for hardcoded API keys, passwords or secrets.
4. **Test password reset:** If reset tokens are predictable or sent in plain text, that is a problem.

#### The fix

**Class-level fix:** Vetted libraries, Argon2id or bcrypt for passwords, TLS everywhere, envelope encryption for sensitive fields, key rotation.

**Example:** Use bcrypt with a high work factor for passwords. Never implement your own crypto — use established libraries.

### A03 — Injection

#### What it is

Injection happens when user input is treated as code instead of data. The most common type is SQL injection, but it can also happen with command injection, LDAP injection and others.

#### Root cause

Data and code share a channel. The application does not separate what the user sends from what the program executes.

#### Real-world example

Imagine a login form that queries the database like this:

```sql
SELECT * FROM users WHERE username = '$username' AND password = '$password'
```

If you enter `' OR '1'='1` as the username, the query becomes:

```sql
SELECT * FROM users WHERE username = '' OR '1'='1' AND password = ''
```

This is always true, so you can log in without a password.

#### Why this happens

Developers often:
- Build SQL queries by concatenating strings instead of using parameterised queries.
- Pass user input directly to system commands.
- Use template engines that evaluate user input.
- Trust input from "internal" sources without validation.

#### How to test it

1. **SQL injection:** Try single quotes, double quotes and special characters in input fields. Look for database errors.
2. **Command injection:** Try commands like `; ls`, `| whoami`, `&& id` in parameters that might be passed to a shell.
3. **Template injection:** Try template syntax like `{{7*7}}` or `${7*7}` to see if the server evaluates it.

#### The fix

**Class-level fix:** Parameterised queries, safe APIs, allow-listed interpreters, output encoding for the destination context.

**Example:** Use parameterised queries instead of string concatenation. The database treats user input as data, never as code.

### A04 — Insecure design

#### What it is

Insecure design means the application was built without thinking about security from the start. This is different from implementation bugs — the design itself is flawed.

#### Root cause

The threat model was never written, so the control was never specified.

#### Real-world examples

**Example 1:** A password reset feature sends a 4-digit numeric token via email. An attacker can brute-force all 10,000 combinations in minutes.

**Example 2:** A coupon code has no limit on how many times it can be used. One user shares it and everyone gets unlimited discounts.

**Example 3:** The application trusts the price sent from the frontend. A user can change `price=100` to `price=1` in the request.

#### Why this happens

Developers often:
- Focus on making features work without considering abuse cases.
- Assume users will follow the intended workflow.
- Do not think about what happens when something goes wrong.
- Skip threat modelling because it feels like extra work.

#### How to test it

1. **Abuse case testing:** Ask "what if a user does this the wrong way?" for every feature.
2. **Business logic testing:** Try to bypass limits, reuse one-time tokens, or manipulate business rules.
3. **State manipulation:** Try to skip steps in a workflow or go backwards.

#### The fix

**Class-level fix:** Threat modelling per feature, abuse-case tests, secure design patterns, business-rule validation server-side.

**Example:** Before building a feature, write down how it could be abused. Then design controls to prevent that.

### A05 — Security misconfiguration

#### What it is

Security misconfiguration happens when the application or its infrastructure is not set up securely. This is one of the most common issues because defaults are often insecure.

#### Root cause

Defaults shipped to production.

#### Real-world examples

**Example 1:** Debug mode is left enabled in production, showing detailed error messages with stack traces.

**Example 2:** Directory listing is enabled, so anyone can see all files in a folder.

**Example 3:** Default credentials are not changed — admin/admin still works.

**Example 4:** CORS is set to allow requests from any origin (`*`).

#### Why this happens

Developers often:
- Copy configuration from development to production without changing it.
- Use default settings because they work.
- Forget to disable debug features.
- Do not review server configurations regularly.

#### How to test it

1. **Check for debug pages:** Try paths like `/debug`, `/admin`, `/console`.
2. **Test directory listing:** Access folders without an index file.
3. **Review headers:** Look for missing security headers or overly permissive CORS.
4. **Check default credentials:** Try common username/password combinations.

#### The fix

**Class-level fix:** Hardened baselines, infrastructure as code, automated config checks, remove unused features, separate environments.

**Example:** Use a configuration template with secure defaults. Never deploy development configs to production.

### A06 — Vulnerable and outdated components

#### What it is

This category covers using software libraries or frameworks that have known vulnerabilities. It also includes using components that are no longer maintained.

#### Root cause

Dependency inventory does not exist, so patching is reactive.

#### Real-world examples

**Example 1:** An old version of a logging library (like Log4j) has a critical vulnerability. The application uses it and is vulnerable.

**Example 2:** A CMS plugin has not been updated in years and has known security issues.

**Example 3:** The application uses a JavaScript library that was abandoned by its maintainers.

#### Why this happens

Developers often:
- Do not track which libraries they use.
- Assume "if it works, it is safe."
- Fear that updating dependencies will break something.
- Do not have a process for reviewing and updating dependencies.

#### How to test it

1. **Use dependency scanners:** Tools like `npm audit`, `snyk` or `OWASP Dependency-Check` can find known vulnerabilities.
2. **Check versions:** Look at package.json, requirements.txt or similar files.
3. **Review update history:** See how often dependencies are updated.

#### The fix

**Class-level fix:** Software bill of materials, automated dependency updates, patch SLAs by severity, remove unused packages.

**Example:** Set up automated tools that alert you when a dependency has a known vulnerability. Have a process to patch critical issues quickly.

### A07 — Identification and authentication failures

#### What it is

This category covers problems with how users log in, prove who they are, and maintain their session. It includes weak passwords, session issues and authentication bypasses.

#### Root cause

Authentication implemented as a form rather than a protocol.

#### Real-world examples

**Example 1:** The login form tells you "user not found" vs "wrong password." This lets you enumerate which usernames exist.

**Example 2:** There is no rate limit on the login form, so an attacker can brute-force passwords.

**Example 3:** Session IDs do not change after login (session fixation). An attacker can set a session ID before you log in and then hijack your session.

**Example 4:** Password reset tokens are predictable or sent in plain text.

#### Why this happens

Developers often:
- Use helpful error messages that leak information.
- Do not implement rate limiting.
- Do not understand session security.
- Build custom authentication instead of using proven libraries.

#### How to test it

1. **User enumeration:** Try different usernames and compare error messages.
2. **Rate limiting:** Try many login attempts and see if you get blocked.
3. **Session fixation:** Log in, check if the session ID changes.
4. **Password reset:** Request a reset and see if the token is guessable.

#### The fix

**Class-level fix:** Vetted identity provider or library, rate limiting, secure reset tokens, session rotation, MFA enforced server-side.

**Example:** Use a proven authentication library like Auth0, Firebase Auth or Passport.js. Do not build your own.

### A08 — Software and data integrity failures

#### What it is

This category covers problems with how the application verifies that software and data have not been tampered with. It includes unsigned updates, insecure deserialisation and supply chain issues.

#### Root cause

The system trusts artefacts it did not verify.

#### Real-world examples

**Example 1:** The application auto-updates without verifying the signature of the update. An attacker could serve a malicious update.

**Example 2:** The application deserialises untrusted data, leading to remote code execution.

**Example 3:** The CI/CD pipeline pulls dependencies from untrusted sources without verification.

#### Why this happens

Developers often:
- Assume updates from official sources are safe.
- Use deserialisation for convenience without understanding the risks.
- Do not verify the integrity of third-party code.

#### How to test it

1. **Check update mechanisms:** See if updates are signed and verified.
2. **Test deserialisation:** Try sending malicious serialised data to endpoints that accept it.
3. **Review CI/CD:** Check how dependencies are fetched and whether they are verified.

#### The fix

**Class-level fix:** Signatures and checksums, trusted registries, dependency pinning, code review on build configuration.

**Example:** Always verify digital signatures before applying updates. Use package locks to ensure you get the exact versions you tested.

### A09 — Security logging and monitoring failures

#### What it is

This category covers failures to log security events and detect attacks. If you do not log, you cannot know when you are being attacked.

#### Root cause

Attacks are invisible, so detection and response never happen.

#### Real-world examples

**Example 1:** Failed login attempts are not logged. An attacker can brute-force passwords without anyone noticing.

**Example 2:** Privilege escalation events are not logged. A user who gains admin access goes undetected.

**Example 3:** Logs exist but have no context — they do not show which user performed an action.

#### Why this happens

Developers often:
- Focus on features and ignore logging.
- Do not think about what needs to be monitored.
- Log too much noise, making it hard to find real issues.
- Do not set up alerts for suspicious activity.

#### How to test it

1. **Trigger events:** Perform actions that should be logged (login, privilege changes, data access).
2. **Check logs:** See if these events are recorded with useful context.
3. **Test alerts:** Simulate an attack and see if anyone is notified.

#### The fix

**Class-level fix:** Structured logs with correlation IDs, detection rules for high-value events, retention, tested alerting.

**Example:** Log every authentication attempt with the username, IP address, timestamp and result. Set up alerts for multiple failed logins from the same IP.

### A10 — Server-side request forgery

#### What it is

SSRF happens when an attacker can force the server to make requests to arbitrary destinations. This can be used to access internal services, steal data or scan internal networks.

#### Root cause

The server fetches a user-supplied destination without validation.

#### Real-world example

An application lets you import an image from a URL. You provide `http://169.254.169.254/latest/meta-data/iam/security-credentials/` — the AWS metadata endpoint. The server fetches it and returns the AWS credentials, giving you access to the cloud account.

#### Why this happens

Developers often:
- Allow users to specify URLs without validation.
- Do not restrict which destinations the server can access.
- Do not consider that the server has access to internal networks.

#### How to test it

1. **Try internal IPs:** Provide URLs like `http://127.0.0.1`, `http://localhost`, `http://169.254.169.254` (AWS metadata).
2. **Try alternative protocols:** See if you can use `file://`, `ftp://` or `gopher://`.
3. **Test DNS rebinding:** Use a domain that resolves to different IPs over time.

#### The fix

**Class-level fix:** Allow-lists, egress controls, no automatic redirects, metadata service hardening.

**Example:** Instead of accepting any URL, accept only a list of allowed domains. Use a network firewall to restrict what the server can access.

## Master — Advanced edge cases, chaining and defense

Masters use the Top 10 to communicate, not to limit scope. They test beyond it with WSTG, API Top 10, business logic and threat modelling. They recognise that categories overlap: an SSRF is also an access-control failure; an XSS is an injection into the browser. They interpret a new release carefully because categories change. For remediation, they propose layered controls: secure design, framework safe APIs, central authorisation, dependency management, monitoring and response. They do not treat a WAF score as proof that a category is fixed.

### Turning categories into controls

- Fix root causes in design and code: central authorisation, parameterised queries, safe output encoding.
- Harden defaults, dependencies, secrets, headers and cloud configuration as part of every release.
- Log security events, test alerts and practise incident response so attacks are detected.

### Using the list correctly

| Use it for | Do not use it for |
| --- | --- |
| Structuring a report | Proving coverage |
| Prioritising remediation | Replacing the WSTG |
| Explaining risk to stakeholders | Scoring a specific finding |
| Training developers | Compliance certification |

The Top 10 is awareness material. The WSTG is a test catalogue; ASVS is a
requirements standard. Use all three for different purposes.

### Common mistakes

- Memorising names without the root cause.
- Reporting a finding under several categories to inflate it.
- Assuming a category is covered because a scanner checks it.
- Ignoring A04 and A09 because they are hard to automate.
- Treating the Top 10 as a certification checklist.

### Practice lab

1. For each category, write one example from a lab application.
2. For three categories, write the class-level fix in one sentence.
3. Classify five findings into categories and justify each.
4. Identify which categories a scanner can and cannot detect.
5. Choose the two categories most relevant to a small SaaS product and explain why.

### Further reading

- OWASP Top 10 — 2021 edition.
- OWASP ASVS — application security verification standard.
- OWASP Cheat Sheet Series — per-control implementation guidance.
