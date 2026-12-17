## Know — Foundations and terminology

Scope is the part of a bounty policy or contract that says what you may test and how. It is both a legal boundary and a technical list. Reading it carefully prevents bans, legal problems and wasted work. Asset discovery expands a scope entry into concrete hosts and addresses while keeping proof of why each asset is allowed.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **In scope** | Assets and tests the programme explicitly permits. |
| **Out of scope** | Assets, vulnerability classes or techniques the programme forbids. |
| **Wildcard scope** | Permission covering all subdomains, usually written as *.example.com. |
| **Third-party asset** | A service another company runs, such as a hosted status page or payment portal. |
| **Provenance** | The record of how an asset was discovered and why it belongs in scope. |
| **Rules of engagement** | Practical limits such as no automated scanners, no social engineering or no testing at certain hours. |

### Scope is a legal document with a technical shape

Programmes describe scope in prose, tables and wildcards. Your job is to convert
that text into a machine-checkable list before any request leaves your machine.

Scope is the legal boundary of what you are allowed to test. In bug bounty programs and penetration tests, the scope document defines which assets you can test, which techniques you can use, and what is off-limits. Understanding and respecting scope is critical — testing out of scope can get you banned or even face legal consequences.

### Learning objectives

By the end of this tutorial you will be able to:

- Convert a prose scope into an allow-list you can enforce.
- Distinguish owned, shared and third-party infrastructure.
- Expand a wildcard safely without drifting out of scope.
- Maintain evidence that every tested asset was in scope.
- Understand the legal and ethical importance of scope.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **Networking basics:** Complete "Networking basics for security" to understand DNS and IP addresses.
- **What is cybersecurity:** Complete "What is cybersecurity? A first-principles introduction" to understand ethical security practice.
- A programme with a written policy.
- A spreadsheet or a plain-text scope file.
- Basic DNS understanding: A, CNAME, NS records.

## Understand — How it works under the hood

Policy text mixes human and machine rules. A wildcard covers subdomains, not the parent company's other businesses or a SaaS vendor. Some programmes list specific hosts and exclude others. Ownership can be shared: a host may resolve to a cloud IP used by many customers. The safe method is to build an allow-list first, attach a source to every item, and test each asset against the written rule. Scope also limits behaviour: a permitted host does not permit denial of service, spam or accessing other users' real data.

### How it works, step by step

1. **Extract the scope.** Copy every allowed domain, wildcard, mobile app and excluded asset into a table.
2. **Attach sources.** For each asset, record where it came from and the policy line that permits it.
3. **Verify ownership.** Use DNS, HTTP content and certificates to confirm the asset belongs to the target.
4. **Classify risk.** Mark shared hosting, third parties and sensitive systems for extra caution.
5. **Test only allow-listed assets.** Recheck the table before every active phase.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is scope?

Scope is the set of assets and techniques you are authorised to test. It is typically defined in a program's policy document and includes:

**What is in scope:**
- Domain names and subdomains
- IP addresses
- Specific paths or endpoints
- Allowed testing techniques

**What is out of scope:**
- Third-party services
- Social engineering
- Physical access
- Specific types of attacks (DoS, etc.)

**Why scope matters:**
- **Legal protection:** Testing in scope is authorised. Testing out of scope may be illegal.
- **Program rules:** Violating scope can get you banned from a program.
- **Efficiency:** Focus your time on assets that matter.
- **Professionalism:** Respecting boundaries is part of ethical security practice.

**Types of scope:**
- **Wildcard scope:** `*.example.com` — all subdomains of example.com
- **Specific scope:** `app.example.com` — only that specific host
- **Path scope:** `api.example.com/v1` — only that specific path
- **IP scope:** Specific IP addresses or ranges

### Reading the scope text

Typical wording hides three different permissions:

```text
In scope: *.example.com, api.example.com/v1
Out of scope: staging.example.com, any host resolving to third-party SaaS,
              social engineering, physical access
```

Three questions to answer:

1. **Does the wildcard include subdomains of subdomains?** `*.example.com`
   technically matches `a.b.example.com`, but many programmes mean one level.
2. **Is path scoping real?** `api.example.com/v1` scopes a path, not a host; other
   paths on the same host may be out of scope.
3. **What counts as third-party?** A CNAME to a SaaS provider is the usual
   boundary, even if the hostname is on the programme's domain.

When in doubt, ask. A written answer from the programme is the best evidence you
will ever have.

### Build an enforceable allow-list

```text
# scope.txt — one exact host per line, comments allowed
app.example.com
api.example.com
*.eu.example.com   # one level only, per programme confirmation
```

Then filter every discovered host against it:

```bash
grep -E '^(app|api)\.example\.com$|^[a-z0-9-]+\.eu\.example\.com$' hosts.txt > in-scope.txt
```

The important habit: **discovered is not in scope**. Enumeration produces
candidates; scope decides which ones you may touch.

### Verify ownership before testing

A CNAME is the fastest ownership check.

```bash
for host in $(cat in-scope.txt); do
  cname=$(dig +short CNAME "$host" | head -1)
  [ -n "$cname" ] && printf '%s -> %s\n' "$host" "$cname"
done
```

Common CNAME targets that usually mean "not yours to test":

| Target | Meaning |
| --- | --- |
| `*.zendesk.com` | Vendor support portal |
| `*.myshopify.com` | Hosted storefront |
| `*.herokuapp.com` | Customer application on shared PaaS |
| `*.cloudfront.net` | CDN distribution |

A hostname on the programme's domain can still be a vendor's system. Ask before
testing.

### Asset categories worth enumerating

| Category | Examples | Why it matters |
| --- | --- | --- |
| Primary web | `app`, `www` | Main authentication and business logic |
| APIs | `api`, `gateway`, `graphql` | Object-level authorisation |
| Admin | `admin`, `internal`, `dashboard` | Higher privilege, often weaker controls |
| Static | `cdn`, `assets`, `media` | Upload paths, source maps |
| Deprecated | `old`, `legacy`, `v1` | Unpatched code with current data |
| Mobile backends | `m`, `mobile-api` | Version drift from the web app |

### Expanding a wildcard safely

Permutation and brute force are the usual expansion methods, but scope discipline
matters more than technique:

1. Generate candidates from the base list.
2. Resolve them without HTTP requests (DNS is lower impact).
3. Filter against the scope pattern.
4. Only then probe with HTTP.

```bash
# Resolve candidates, keep only in-scope answers
puredns resolve candidates.txt -r resolvers.txt -w resolved.txt
grep -E '(^|\.)example\.com$' resolved.txt > resolved-in-scope.txt
```

If a resolved host is not covered by the scope text, drop it. Do not "test it
gently" — that is still testing.

### Keep provenance

For every asset in your inventory, store:

- Where you found it (CT log, passive DNS, permutation, manual).
- When you found it.
- Which scope clause covers it.
- Whether you have tested it and what you tested.

This is what turns an incident question ("why did you request that host?") into a
one-line answer.

## Master — Advanced edge cases, chaining and defense

Professionals treat scope as code. They keep a scopes.txt or YAML allow-list and pass it to tools so out-of-scope hosts are filtered automatically. They re-read the policy when changes are announced, because scope can shrink. They separate discovery from testing so no accidental scan touches a forbidden asset. They document decisions in the report, especially when ownership is ambiguous, and ask the programme before testing something borderline. That discipline protects both the researcher and the company.

### Researcher safety rules

- Never test an asset that is not clearly in scope; ask first when unsure.
- Use an allow-list file in every scanner and logger to avoid accidents.
- Stop immediately if you encounter another customer's or employee's real data.

### Common mistakes

- Treating `*.example.com` as permission for every hosting provider under it.
- Forgetting that a path-scoped asset limits which paths you may test.
- Testing a staging host because it was "obviously the same company".
- Losing the scope file between sessions and guessing later.
- Testing through a third-party proxy or CDN cache without checking the policy.

### Toolbox

| Task | Tool |
| --- | --- |
| DNS ownership checks | dig, whois |
| Hosting attribution | Shodan, Censys, ipinfo |
| Scope filtering | grep, awk, small scripts |
| Inventory | spreadsheet or Markdown table |

### Practice lab

1. Take a real programme's scope text and convert it to `scope.txt`.
2. Enumerate hosts, then filter them against your allow-list.
3. Identify every host whose CNAME points at a third party and mark it out of scope.
4. Write the scope clause that justifies each remaining asset.
5. Explain, in two sentences, why one excluded host is excluded.

### Further reading

- HackerOne — programme policy and scope guidance.
- OWASP WSTG — Information gathering.
- RFC 1034 — domain name concepts (for wildcard behaviour).
