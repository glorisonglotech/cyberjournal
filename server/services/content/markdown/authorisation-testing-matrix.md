## Know — Foundations and terminology

Authorisation testing checks whether each role can perform exactly the actions it should, no more and no less. A role matrix makes this systematic: rows are roles or accounts, columns are actions or endpoints, and each cell records whether access is allowed by policy and what the server actually did. It turns an unstructured hunt into coverage you can prove.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Role** | A named permission set such as anonymous, customer, support, admin or tenant owner. |
| **Action** | A specific operation such as view invoice, edit profile, refund order or invite user. |
| **Horizontal access** | Access to another user's resources at the same role. |
| **Vertical access** | Access to actions reserved for a higher role. |
| **Tenant boundary** | The separation between different customer organisations in one application. |
| **Negative test** | A request that should be denied; a successful negative test proves the control works. |

### Coverage you can prove

Authorisation bugs hide in the endpoints nobody tested. A role matrix turns "I
looked around" into "these 40 actions were tested with these 4 roles".

Authorisation (also called access control) is about who can do what. When you log into an application, you have certain permissions — you can view your own data but not others', you can edit your profile but not delete users. Testing authorisation systematically is crucial because access control vulnerabilities are among the most common and impactful security issues.

### Learning objectives

By the end of this tutorial you will be able to:

- Build a role-by-action matrix from the application's own model.
- Test horizontal, vertical and tenant boundaries systematically.
- Record results in a form that supports the report.
- Identify where authorisation is enforced and where it is assumed.
- Understand different types of access control vulnerabilities.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- Accounts for every role, including two in different tenants if available.
- Burp Suite with Autorize or a manual process.
- The application's feature list.

## Understand — How it works under the hood

The UI usually hides actions a role cannot use, but the server must enforce every rule. A matrix forces you to test the server directly with each role's session. Cells where policy says deny are the most valuable: they should return 403, 404 or another refusal and must not change data. Cells where policy says allow check that the action is properly scoped to the right objects. Automation helps replay requests across sessions, but a human must judge whether the result is a real violation and what impact it has.

### How it works, step by step

1. **List roles and accounts.** Include anonymous, two users, a manager/support role and admin if available.
2. **List actions.** Extract every endpoint and state change from traffic and documentation.
3. **Build the matrix.** Mark expected allow or deny from policy and business logic.
4. **Test each cell.** Send the request with each role's session and record status, body and side effects.
5. **Investigate mismatches.** Reproduce, assess impact and document with exact requests.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is authorisation testing?

Authorisation testing is checking whether users can only do what they are supposed to do. It is different from authentication (who you are) — authorisation is about what you are allowed to do.

**Types of access control issues:**
- **Horizontal privilege escalation:** A user can access another user's data at the same level (e.g., user A can view user B's invoices).
- **Vertical privilege escalation:** A normal user can access admin functions (e.g., a regular user can delete other users).
- **Tenant isolation failure:** In multi-tenant applications, a user from one organisation can access data from another organisation.

**Why systematic testing matters:**
- Applications have many endpoints and roles. Testing randomly will miss things.
- You need to prove what you tested for the report.
- A matrix helps you track coverage and avoid gaps.
- It makes your testing repeatable and professional.

### Step 1 — Enumerate roles

Sources: the UI, invitation screens, documentation, API responses (`role` fields),
and error messages.

```text
roles: viewer, member, manager, admin, owner
```

If roles are dynamic (custom permissions), test the permission toggles instead:
a role is a bundle of capabilities.

### Step 2 — Enumerate actions

List every state-changing action and every data read:

| Area | Actions |
| --- | --- |
| Users | list, view, invite, edit, deactivate, delete |
| Billing | view invoices, change plan, add card, download receipts |
| Projects | create, view, edit, archive, delete, share |
| Settings | read, update, API keys, webhooks |
| Exports | CSV, PDF, bulk download |

Include actions that exist only in the API (mobile endpoints, internal tools).

### Step 3 — Build the matrix

```text
action                  viewer  member  manager  admin  other-tenant
list users              deny    deny    allow    allow  deny
view user detail        self    self    allow    allow  deny
invite user             deny    deny    allow    allow  deny
change plan             deny    deny    deny     allow  deny
download invoice        own     own     own      all    deny
create API key          deny    self    self     self   deny
```

Fill the "expected" column first, then test.

### Step 4 — Test each cell

For a denied action, use the lowest-privilege token and record the response:

```bash
curl -s -o body.json -w '%{http_code}\n' \
  -H "Authorization: Bearer $VIEWER" \
  https://target.example/api/users
```

For a self-only action, substitute another user's identifier with your token.

For tenant boundaries, substitute the tenant identifier:

```http
GET /api/projects/9912 HTTP/1.1
X-Tenant-Id: other-tenant-uuid
Authorization: Bearer <your-token>
```

### Step 5 — Automate the repetition, not the judgement

Autorize replays every proxied request with a lower-privilege session and flags
responses that look successful.

```text
1. Configure the higher-privilege session as the "original".
2. Configure the lower-privilege session as the "replacement".
3. Browse the application as the higher-privilege user.
4. Review flagged requests: a 200 with body content is a candidate.
```

Autorize produces candidates. Verify each one manually; response-length heuristics
generate false positives.

### Step 6 — Where enforcement usually fails

| Pattern | Failure |
| --- | --- |
| UI hides the button | API still allows the action |
| Check on the collection | Object endpoint unprotected |
| Check in the controller | GraphQL resolver or batch endpoint bypasses |
| Check on the web API | Mobile API uses older middleware |
| Check the user ID | Tenant ID not verified |
| Check at the edge | Internal service trusts its caller |

### Step 7 — Record results

```text
AUTHZ-01  viewer -> GET /api/users             403  pass
AUTHZ-02  viewer -> GET /api/users/42          200  FAIL (PII exposed)
AUTHZ-03  member -> POST /api/invites          403  pass
AUTHZ-04  tenantA -> GET /api/projects/9912    200  FAIL (cross-tenant)
```

Four lines of matrix become four report statements, two of them findings.

## Master — Advanced edge cases, chaining and defense

Mature testers extend the matrix to object ownership, tenants and workflow states. They test bulk and export endpoints, GraphQL fields, HTTP method variations, older API versions and indirect object references. They look for inconsistent enforcement: the UI blocks an action, but the API allows it; one endpoint checks role, another only checks login. They record negative results as evidence of coverage. Fixes use a central policy layer, deny by default and tests that assert authorisation for every role-action pair.

### Defense and remediation

- Centralise authorisation rules and enforce them on every request, including APIs and background jobs.
- Write automated tests for denied role-action pairs and object ownership boundaries.
- Log and alert on repeated forbidden attempts and unusual cross-tenant access patterns.

### Common mistakes

- Testing only UI-reachable endpoints.
- Using one account and inferring role behaviour.
- Missing GraphQL and batch endpoints.
- Forgetting exports and file downloads.
- Automating without verifying; heuristics produce noise.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Request capture | Burp Suite |
| Automated replay | Autorize |
| API testing | Postman, curl |
| Matrix | spreadsheet |

### Practice lab

1. Enumerate roles and actions for a lab application.
2. Build the expected matrix before testing.
3. Test ten cells with two accounts.
4. Run Autorize and verify three flagged requests manually.
5. Write results in the AUTHZ table format.

### Further reading

- OWASP WSTG — Authorisation testing (WSTG-ATHZ).
- OWASP Top 10 — A01 Broken Access Control.
- OWASP API Security Top 10 — BOLA and BFLA.
