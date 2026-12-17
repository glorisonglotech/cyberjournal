## Know — Foundations and terminology

Cross-site request forgery (CSRF) tricks a logged-in user's browser into sending a state-changing request to a site where the user is authenticated. The attacker cannot read the response; the harm comes from the action itself, such as changing an email, password or transfer. Modern browser defaults such as SameSite cookies reduce the classic attack, but they do not remove every path, especially weak token validation, GET state changes, login CSRF and method or content-type confusion.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **State-changing request** | A request that changes data or account state, such as POST /email/change. |
| **CSRF token** | A random, unpredictable value tied to the user session that the server checks on state-changing requests. |
| **SameSite cookie** | A cookie attribute (Strict, Lax or None) that controls whether the browser sends the cookie on cross-site requests. |
| **Login CSRF** | Forcing a victim to log in as the attacker so later actions happen in the attacker's account. |
| **Simple request** | A cross-origin request that avoids a CORS preflight, often using form content types. |
| **Method override** | A hidden field such as _method=POST that lets a form send a different HTTP method. |

### CSRF did not disappear

Cross-site request forgery exploited browsers that sent credentials
automatically. `SameSite=Lax` removed the easiest cases. It did not remove
missing token validation, method confusion, or endpoints that rely on
cross-site navigation.

Cross-site request forgery (CSRF) is an attack that forces a user to execute unwanted actions on a web application where they are authenticated. The attack works by tricking the victim's browser into sending a request to a target site, using the victim's authenticated session cookies.

### Learning objectives

By the end of this tutorial you will be able to:

- Determine whether a state-changing request is protected by a token, an origin check, or only a cookie.
- Test SameSite behaviour empirically rather than assuming it.
- Identify state-changing GET requests and method overrides.
- Build a proof of concept that a triager can reproduce.
- Understand what CSRF is and how it works.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- **Cookie and session security:** Complete "Cookie and session security" to understand cookies and SameSite.
- Two accounts plus a local HTTP server for hosting a PoC page.
- Burp Suite.
- An understanding of cookie `SameSite` values.

## Understand — How it works under the hood

Browsers attach cookies for a domain automatically when a request goes to that domain. In a classic CSRF attack, a malicious page submits a hidden form to the target. The browser includes the victim's session cookie, so the server believes the victim chose to act. Defences break this chain in different places. A random token that the attacker cannot guess proves the request came from the site's form. SameSite=Lax stops cookies on most cross-site POSTs but allows top-level GET navigation. Origin and Referer checks compare the source with the expected site, but may fail behind proxies. No single control covers every flow.

### How it works, step by step

1. **Find state changes.** List every action that modifies account, data or permissions.
2. **Inspect the request.** Note method, content type, cookies and any CSRF token.
3. **Check token validation.** Remove, blank, duplicate or replace the token with another user's token.
4. **Check browser controls.** Test whether the cookie is SameSite, and whether the server checks Origin or Referer.
5. **Build a safe proof.** In a lab, craft an HTML page that submits the request and show the state change.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is CSRF?

Cross-site request forgery (CSRF) is a vulnerability that allows an attacker to trick a user into performing an action on a website where they are already authenticated. The attack exploits the fact that browsers automatically include cookies with requests to the same domain.

**How CSRF works:**
1. A user logs into a vulnerable website (e.g., `bank.example.com`)
2. The website sets a session cookie in the user's browser
3. The user visits a malicious website (e.g., `evil.example.com`)
4. The malicious website contains a hidden form or script that sends a request to `bank.example.com`
5. The browser automatically includes the session cookie with the request
6. The vulnerable website processes the request, thinking it came from the authenticated user

**Why CSRF matters:**
- **Unauthorised actions:** Attackers can perform actions without the user's consent
- **No authentication bypass needed:** The attack uses the victim's valid session
- **Silent attacks:** The user may not notice anything is happening
- **Common impact:** Password changes, money transfers, data deletion

**How CSRF is prevented:**
- **CSRF tokens:** Unpredictable tokens that must be included with state-changing requests
- **SameSite cookies:** Cookies that are only sent with same-site requests
- **Origin checks:** Verifying the request came from an allowed origin
- **Custom headers:** Requiring custom headers that cannot be set cross-site

### What makes a request forgeable

Three conditions must hold:

1. The request changes state.
2. The server authenticates it using ambient credentials (a cookie).
3. The server cannot distinguish a genuine request from a forged one.

The third condition is where testing happens.

### Step 1 — Find state changes

Capture every request that creates, updates, deletes or transfers:

```text
POST /settings/email       change contact address
POST /account/password     change password
POST /api/keys             create API key
GET  /account/delete       delete account (yes, really)
```

A `GET` that changes state is already a strong finding: the browser will send it
from an `<img>` tag with no interaction.

### Step 2 — Inspect the defences

Look for a token in the body, a custom header, or an origin check.

```http
POST /settings/email HTTP/1.1
Host: app.example.com
Cookie: session=abc123
Content-Type: application/x-www-form-urlencoded

email=new@example.com&csrf_token=8f14e45fceea
```

Remove the token and resend:

- If the request succeeds, token validation is missing.
- If it fails, test whether the token is bound to the session:
  use your token with another account's cookie.
- Test token reuse: the same token twice.

Also try changing the value to a predictable one (`1`, `null`, an empty string).
Weak implementations compare format rather than value.

### Step 3 — Test SameSite behaviour

`SameSite=Lax` allows top-level GET navigations but blocks cross-site POSTs.
`SameSite=None` allows everything, and is required for cross-site deployments.

Practical test: host a page on a different origin and submit a form.

```html
<!-- served from http://localhost:8000/poc.html -->
<form action="https://app.example/settings/email" method="POST">
  <input name="email" value="attacker@example.com" />
</form>
<script>document.forms[0].submit();</script>
```

If the action succeeds, cookies were sent cross-site. Check the cookie flags in
the response first: `SameSite=None` without `Secure` is ignored by modern
browsers, which can mask the issue.

> [!NOTE]
> A CSRF PoC must be hosted on a different site, not a different path on the same
> site. Same-site includes subdomains, so `evil.example.com` against
> `app.example.com` is not a valid cross-site test.

### Step 4 — Method and content-type confusion

Servers often validate tokens for `application/json` but not for form encoding,
or vice versa:

```http
POST /api/settings HTTP/1.1
Content-Type: text/plain

{"email":"attacker@example.com"}
```

If the framework parses the body regardless of `Content-Type`, a cross-site
`fetch` with `text/plain` may succeed without a preflight.

Also test method overrides:

```http
POST /api/users/1 HTTP/1.1
X-HTTP-Method-Override: DELETE
```

### Step 5 — Login CSRF

A login form that accepts a cross-site POST lets an attacker sign the victim into
the attacker's account. Consequences: the victim's activity is recorded in the
attacker's account, and the victim may upload sensitive data there.

Test by submitting the login form from another origin and observing whether the
session cookie changes.

### Step 6 — The proof

A defensible PoC shows:

1. The HTML page (short, complete).
2. The request it triggers, with cookies.
3. The resulting state change, visible in the victim's account.

Record a short screen capture if the flow involves multiple steps. Do not use a
real user's account or data.

## Master — Advanced edge cases, chaining and defense

Advanced testers look beyond the classic form: JSON endpoints that accept text/plain, method override parameters, GET requests with side effects, and token checks that verify only that a token exists rather than that it belongs to the session. They test login CSRF and OAuth state parameters, where a missing state value allows account confusion. They consider CORS misconfigurations that let an attacker read responses, which is not CSRF but can amplify it. Strong fixes combine synchroniser tokens tied to the session, Strict or Lax cookies, Origin checks, and no state changes on GET.

### Defense and remediation

- Use per-session, unpredictable CSRF tokens and verify them on every state-changing request.
- Set session cookies SameSite=Lax or Strict, and never allow state changes via GET.
- Check Origin and Referer as defence in depth; reject unexpected content types on JSON endpoints.

### The fix

- Validate a per-session, unpredictable token on every state-changing request.
- Reject requests whose `Origin` or `Referer` is not allow-listed (defence in depth).
- Set `SameSite=Lax` or `Strict` on session cookies where possible.
- Never accept state changes over `GET`.
- Do not rely on custom headers alone; they help, but token validation is the control.

```js
// Express example: double-submit or session-bound token
app.use((req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const sent = req.get("x-csrf-token") || req.body?._csrf;
  if (!sent || sent !== req.session.csrfToken) {
    return res.status(403).json({ message: "Invalid CSRF token." });
  }
  next();
});
```

### Common mistakes

- Testing from the same site and concluding CSRF is impossible.
- Ignoring `SameSite=None` cookies set for cross-site deployments.
- Missing token binding checks (token valid but not tied to the session).
- Forgetting JSON endpoints, which are forgeable when `Content-Type` is loose.
- Reporting a CSRF with no state change (a search form is not a finding).

### Toolbox

| Purpose | Tool |
| --- | --- |
| Request capture | Burp Suite |
| PoC hosting | `python3 -m http.server` |
| Token analysis | Burp Comparer |
| Cookie inspection | DevTools Application tab |

### Practice lab

1. Find a state-changing request on a lab app and identify its CSRF defence.
2. Remove the token and resend; record the result.
3. Reuse your token with a second account's session.
4. Host a cross-origin form and test whether the action succeeds.
5. Test a JSON endpoint with `Content-Type: text/plain`.

### Further reading

- OWASP — CSRF Prevention Cheat Sheet.
- PortSwigger Academy — CSRF labs.
- MDN — SameSite cookies explained.
