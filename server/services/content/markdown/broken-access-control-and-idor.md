## Know — Foundations and terminology

Access control decides whether an authenticated user may read, change or delete a specific object or perform an action. Broken access control is the most common serious web finding. Insecure direct object reference (IDOR) is one form: a user changes an identifier such as /invoice/1042 to /invoice/1043 and receives someone else's record. Horizontal flaws cross between users of the same role; vertical flaws let a lower role perform a higher-role action.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Horizontal privilege escalation** | Accessing another user's data at the same privilege level. |
| **Vertical privilege escalation** | Performing an action reserved for a higher role or admin. |
| **Object identifier** | A value naming a record, such as a numeric ID, UUID, filename or email. |
| **Tenant** | A customer organisation in a multi-tenant application; access must not cross tenant boundaries. |
| **Indirect reference** | An ID that points to another object, such as a user ID inside an order or export job. |
| **Impact proof** | Evidence showing exactly whose data or action you reached and why that violates policy. |

### The most common paid finding

Every object in a web application has an owner. Broken access control means the
server checked whether you were logged in, but not whether the object was yours.

### Learning objectives

- Distinguish horizontal, vertical and tenant-level authorisation failures.
- Find object references in URLs, bodies, headers and GraphQL variables.
- Prove cross-user impact with two accounts and no assumptions.
- Recommend a fix that enforces ownership at the data layer.

### Prerequisites

- Two accounts on the target, ideally in different tenants.
- Burp Suite with Repeater.
- A notes file mapping endpoints to objects.

## Understand — How it works under the hood

A request usually contains three things: who you are, what you want to do, and which object you are doing it to. Authentication checks the first. Authorisation must check that this subject may perform this action on this object. Many handlers load an object by ID and return it without comparing its owner to the session. Others check the role for the page but not for the API behind it. Because IDs often appear in URLs, hidden fields, JSON bodies and GraphQL queries, every place an identifier appears is a test point.

### How it works, step by step

1. **Create two accounts.** Use separate users or tenants and keep both sessions available.
2. **Map object references.** Record every ID, filename and account field in requests.
3. **Swap references.** Replace account A's identifier with account B's and compare responses.
4. **Test vertical and indirect paths.** Call admin routes as a low role and change nested or batch references.
5. **Prove minimal impact.** Show the data type or a redacted record; never touch more than needed.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Three failure shapes

| Shape | Example | Impact |
| --- | --- | --- |
| Horizontal | User A reads invoice 4822 belonging to user B | Data exposure |
| Vertical | Normal user calls an admin endpoint | Privilege escalation |
| Tenant | Tenant A reads tenant B's records via a shared API | Cross-tenant breach |

The third is the most severe and the least tested, because testers rarely sign
up twice.

### Where object references hide

- Path segments: `/api/invoices/4821`
- Query parameters: `?user_id=812`
- JSON bodies: `{"account_id": "812"}`
- Headers: `X-Tenant-Id: 42`
- GraphQL variables and node IDs
- Mobile API payloads that the web client never sends

If an identifier appears anywhere in the request, it is user input.

### The two-account method

1. Create user A and user B. Give each one object of every type (project, invoice,
   file, message).
2. Capture A's request for its object.
3. Replace A's session with B's session, keeping the object ID.
4. Record the response.

```http
GET /api/invoices/4821 HTTP/1.1
Host: app.example.com
Authorization: Bearer <token-of-B>
```

If that returns A's invoice, you have a horizontal IDOR. The proof is the JSON
body containing A's data while using B's token.

> [!IMPORTANT]
> Proving IDOR requires the response, not just a 200 status. A generic error page
> with status 200 is not evidence.

### Vertical checks

Map roles first:

```text
role      can_view_users  can_edit_users  can_export
user      no              no              no
manager   yes             no              yes
admin     yes             yes             yes
```

Then call every privileged endpoint with the lowest role token. Do not rely on
the UI hiding buttons; the API is the boundary.

```bash
curl -s -o out.json -w '%{http_code}\n' \
  -H "Authorization: Bearer $LOW_PRIV_TOKEN" \
  https://target.example/api/admin/users
```

A `200` with data is the finding. A `403` is the expected result and still worth
recording, because the next endpoint may not match.

### Tenant isolation

Test with two organisations if the product supports them:

1. Create org A and org B.
2. As A's owner, note the org identifier in every request.
3. Replace it with B's identifier.
4. Also test removing the identifier entirely (some APIs default to the caller's
   tenant, others default to a global scope).

Header-based tenancy is often weaker than path-based tenancy because middleware
may resolve it inconsistently across services.

### Indirect references

Numeric IDs are obvious. Indirect references are not:

- UUIDs: still testable, but you need a legitimate one to swap.
- Hashed IDs: check whether the hash is predictable or unsalted.
- Sequential slugs: `invoice-2026-0001` reveals structure.
- GraphQL global IDs: base64 of `Type:123`, trivially decodable.

```bash
echo 'VXNlcjoxMjM=' | base64 -d   # User:123
```

### Proving impact without harm

Use your own two accounts. Stop at the minimum evidence: the returned record's
identifier and one or two fields that prove ownership, not the full dataset.

```text
GET /api/documents/9931 (token: user B)
200 {"id":9931,"owner":"user_a","title":"Q3 planning","content":"..."}
```

That is enough. Do not page through other users' data.

## Master — Advanced edge cases, chaining and defense

Masters test every access path, not just the first request. Try removing fields, duplicating parameters, using alternate methods, changing content types, and calling older API versions. Check export, search, batch, WebSocket and GraphQL endpoints that may use a different authorisation path. For multi-tenant apps, test organisation headers and invitation flows. Good fixes centralise policy checks, scope database queries by the authenticated owner and deny by default. Never rely on hidden IDs, UI hiding or client-side checks.

### Defense and remediation

- Check ownership and role on the server for every object action, using scoped queries such as findOne({id, ownerId}).
- Deny by default and centralise access rules so new endpoints inherit them.
- Avoid exposing sequential IDs where practical, but treat unguessable IDs only as an extra layer, not a control.

### The fix

Authorisation must be enforced server-side, at the query level:

```js
// Vulnerable: trusts the identifier from the client
const doc = await Document.findById(req.params.id);

// Fixed: scopes the query to the authenticated principal
const doc = await Document.findOne({ _id: req.params.id, owner: req.user.id });
```

For tenant data, scope by tenant from the session, never from the request body:

```js
const tenantId = req.user.tenantId;
const rows = await Record.find({ tenantId });
```

### Common mistakes

- Testing with a single account and calling an endpoint "secure".
- Reporting a 200 without showing the data.
- Missing the mobile API, which often has older authorisation code.
- Forgetting file downloads: `/api/files/123/download` may bypass the JSON check.
- Assuming UUIDs are unguessable, so untested.

### Toolbox

| Task | Tool |
| --- | --- |
| Request swapping | Burp Repeater |
| Automated authorisation sweeps | Autorize |
| API testing | Postman, curl |
| Role mapping | spreadsheet |

### Practice lab

1. Create two accounts and one object per account on a lab app.
2. Swap the session token while keeping the object ID; record the result.
3. Repeat for a nested object (`/projects/1/tasks/2`).
4. Call three admin endpoints with a normal user token.
5. Write the finding with the request, the response and the fix.

### Further reading

- OWASP WSTG — Authorisation testing (WSTG-ATHZ).
- OWASP Top 10 — A01 Broken Access Control.
- PortSwigger Academy — Access control labs.
