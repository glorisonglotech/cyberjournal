## Know — Foundations and terminology

HTTP is stateless, so web applications use cookies and sessions to remember users between requests. A cookie is a small value stored by the browser; a session is server-side state identified by a session ID or token. Most session vulnerabilities are configuration and lifecycle bugs: missing flags, session fixation, IDs that never rotate, logout that does not revoke anything and cookies shared too widely.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Cookie attribute** | Flags such as Secure, HttpOnly, SameSite, Domain, Path, Max-Age and Expires that control a cookie's behaviour. |
| **HttpOnly** | Prevents JavaScript from reading the cookie, reducing the impact of XSS. |
| **Secure** | Sends the cookie only over HTTPS. |
| **SameSite** | Controls cross-site sending: Strict, Lax or None. |
| **Session fixation** | Making a victim use a session ID chosen by the attacker. |
| **Session rotation** | Issuing a new session ID at login or privilege change to prevent fixation and replay. |

### Sessions are configuration plus lifecycle

A session identifier is only as strong as its attributes, its rotation points and
the server's willingness to invalidate it. Most session bugs are configuration
bugs, and configuration is testable without exploitation.

When you log into a website, the server needs to remember who you are across different requests. This is done through sessions and cookies. Understanding how sessions work is critical because session vulnerabilities can allow attackers to hijack user accounts.

### Learning objectives

By the end of this tutorial you will be able to:

- Audit cookie attributes and scope.
- Test rotation on login, privilege change and logout.
- Identify fixation and cross-subdomain risks.
- Recommend a session design that survives review.
- Understand how cookies and sessions work together.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- Burp Suite and browser DevTools.
- Two accounts.
- A target with cookie-based authentication.

## Understand — How it works under the hood

After login, the server creates session state and sends a Set-Cookie header. The browser stores the cookie and attaches it to matching requests. Domain and Path decide which requests receive it; Secure limits it to HTTPS; HttpOnly hides it from scripts; SameSite limits cross-site sends. If the ID does not change at login, an attacker who planted a known ID before authentication can use it afterwards. If logout only deletes the client cookie, a stolen copy remains valid. Long-lived or never-expiring sessions turn one leak into permanent access.

### How it works, step by step

1. **Inventory cookies.** Record name, value format, flags, domain, path and expiry after login.
2. **Test scope.** Check whether sibling subdomains or paths receive the cookie and whether that matters.
3. **Test rotation and fixation.** Compare IDs before login, after login and after privilege changes.
4. **Test logout and revocation.** Replay a copied cookie after logout, password change and MFA change.
5. **Test cross-site behaviour.** Check SameSite, CORS and CSRF protections together.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What are cookies and sessions?

**Sessions:** A session is a way for the server to remember information about you across multiple requests. When you log in, the server creates a session for you and stores it (usually in memory or a database).

**Cookies:** Cookies are small pieces of data that the server sends to your browser. Your browser stores them and sends them back with every request to that server. The most common use of cookies is to store a session identifier.

**How it works:**
1. You log in with your username and password.
2. The server verifies your credentials and creates a session.
3. The server sends back a cookie containing a session identifier (like `session=abc123`).
4. Your browser stores this cookie.
5. On every subsequent request, your browser sends the cookie back.
6. The server looks up the session using the identifier and knows who you are.

**Why this matters for security:**
- If an attacker steals your session cookie, they can impersonate you without needing your password.
- Misconfigured cookies can be stolen easily or sent to the wrong places.
- Session management bugs can allow attackers to hijack or fixate sessions.

### Step 1 — Inventory cookies

```bash
curl -sI https://target.example/login | grep -i '^set-cookie'
```

For each cookie record:

| Property | Expected |
| --- | --- |
| `HttpOnly` | Present on session cookies |
| `Secure` | Present in production |
| `SameSite` | `Lax` or `Strict` unless cross-site is required |
| `Domain` | Host-only unless subdomains need it |
| `Path` | `/` for session cookies |
| `Max-Age` | Reasonable lifetime |
| Name | Not revealing framework defaults unnecessarily |

### Step 2 — Scope and duplication

A cookie on `.example.com` is sent to every subdomain, including ones that host
user content or third-party apps. That turns any subdomain XSS into session theft.

Duplicate names on different paths are also a problem: the application may read
one while the browser sends both.

```http
Cookie: session=user; session=admin
```

Test by setting a same-named cookie with a conflicting path and observing which one
the server honours.

### Step 3 — Rotation

| Event | Expected |
| --- | --- |
| Login | New session identifier |
| Privilege change | New identifier |
| Password change | All other sessions invalidated |
| Logout | Identifier invalid server-side |
| Long idle | Expiry enforced server-side |

Test logout properly:

```bash
# Save the cookie before logout, then replay after
curl -s -o /dev/null -w '%{http_code}\n' \
  -H "Cookie: session=$SAVED" https://target.example/api/me
```

A `200` after logout means the server does not invalidate sessions. That matters
most on shared devices and after credential compromise.

### Step 4 — Fixation

Fixation occurs when an attacker can choose the session identifier and the server
accepts it after authentication.

Test:

1. Obtain a session cookie without logging in.
2. Log in using that same cookie value in the request.
3. Check whether the cookie value changes.

If it does not change, an attacker who can plant a cookie (via a subdomain, a
physical device, or a URL parameter that sets cookies) can ride the session.

### Step 5 — Cross-site behaviour

```http
Set-Cookie: session=abc; SameSite=None; Secure
```

`None` is required for cross-origin frontends but re-enables CSRF exposure unless
tokens and origin checks exist. Verify empirically:

- Does a cross-site POST include the cookie?
- Is there a CSRF token on state-changing endpoints?
- Does the server check `Origin`?

### Step 6 — Lifetime and storage

- Long-lived sessions increase the window for stolen cookies.
- Tokens in `localStorage` are reachable by XSS; cookies with `HttpOnly` are not.
- Session identifiers in URLs leak through logs and `Referer`.
- Remember-me tokens should be separate, rotating and revocable.

### Step 7 — The recommendation

```text
- Session cookie: HttpOnly; Secure; SameSite=Lax; Path=/; host-only domain.
- Rotate the identifier on login and privilege change.
- Store sessions server-side with an absolute and idle timeout.
- Invalidate on logout and password change.
- Add CSRF tokens to all state-changing requests.
- Never accept session identifiers from query parameters.
```

## Master — Advanced edge cases, chaining and defense

Advanced testers examine cookie parsing quirks: duplicate cookie names, prefix rules such as __Host- and __Secure-, domain scoping to a parent domain controlled by another team, and session IDs in URLs. They test whether changing a password revokes other sessions and whether "remember me" tokens are separate, rotatable and stored hashed. They assess session entropy and predictability where allowed. Strong fixes store only random high-entropy session IDs in cookies, set Secure, HttpOnly and SameSite, rotate at authentication, expire idle sessions, revoke server-side on logout and store remember-me tokens hashed with rotation.

### Defense and remediation

- Set Secure, HttpOnly and SameSite=Lax or Strict on session cookies, with a narrow Domain and Path.
- Rotate session IDs at login and privilege change; expire idle sessions and revoke server-side on logout.
- Invalidate all sessions after password or MFA changes and store tokens hashed.

### Common mistakes

- Checking flags on one cookie and assuming all are equal.
- Testing logout by clearing cookies in the browser.
- Missing subdomain scope because the main app looks correct.
- Ignoring `SameSite=None` on API-driven frontends.
- Assuming a long `Max-Age` is a finding without a theft path.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Cookie inspection | DevTools, curl |
| Request replay | Burp Suite |
| Cross-site tests | local HTML page |
| Session comparison | Burp Comparer |

### Practice lab

1. Inventory every cookie set by a lab login.
2. Compare the identifier before and after login.
3. Replay a saved cookie after logout.
4. Test whether a session cookie is sent to a subdomain.
5. Write the cookie configuration you would recommend.

### Further reading

- OWASP WSTG — Session management testing (WSTG-SESS).
- OWASP — Session Management Cheat Sheet.
- MDN — Set-Cookie and SameSite documentation.
