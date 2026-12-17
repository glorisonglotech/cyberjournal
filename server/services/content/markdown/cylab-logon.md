> [!NOTE]
> **CyLab Security Academy / picoCTF writeup.** Flags are redacted. Solve the live challenge for the real value. Only test sites you own or have permission to test.

## Know — Foundations and terminology

**logon** is an easy web challenge about a login form that accepts any name and password. After you log in, the page says you are not an admin. The challenge description hints that the factory is "hiding things from all of its users" and asks you to log in as `logon` to see what they have been looking at. The real access decision is stored in a browser cookie: `admin=False`. Change it to `admin=True` and reload.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Cookie** | A small key-value item that a site stores in your browser and receives with later requests. |
| **Session cookie** | A cookie that identifies your logged-in session. |
| **Authorization** | Deciding what an authenticated user is allowed to do. |
| **Client-side trust** | The server believes a value that the browser can edit. |
| **`admin=False`** | A boolean flag stored as text in a cookie. The server treats it as the user's role. |
| **Cookie editor** | A browser extension or DevTools panel that can add or change cookies. |

### Challenge summary

| Field | Value |
| --- | --- |
| Platform | CyLab Security Academy (picoCTF library) |
| Category | Web Exploitation |
| Difficulty | Easy |
| Bug class | Broken access control through a client-controlled cookie |
| Tools | Browser, DevTools, `curl` |
| Flag format | Redacted `picoCTF{...}` or `academy{...}` |

### Why this matters

Authentication and authorization are different checks. Authentication asks "who are you?" Authorization asks "what may you access?" This challenge fails the second check by trusting a role flag that the user controls. In real applications the same mistake appears as `isAdmin=1`, `role=admin`, `plan=pro`, `user_id=42` or `verified=true` values in cookies, local storage or hidden form fields.

## Understand — How it works under the hood

When you submit the login form, the server responds with a `Set-Cookie` header such as:

```http
Set-Cookie: admin=False; Path=/
```

Your browser stores it and sends it back on every request:

```http
Cookie: admin=False
```

The page checks this cookie and decides whether to show the flag. Two things make the bypass work:

1. The cookie is not signed or encrypted. Its value is readable and editable.
2. The server trusts the value without tying it to a server-side session or verifying integrity.

Because the check happens on the server using a value you supply, changing `False` to `True` changes the branch that the server takes. You do not need to guess an admin password.

### Why plain cookies are dangerous for authorization

Cookies are stored on the user's machine. HTTP is text. Anyone can use DevTools or a proxy to change a cookie before the next request. Unless a cookie is protected with a signature such as an HMAC or tied to a server-side session record, its contents are attacker-controlled input.

Real fixes:

- Store the role in a server-side session and read it from there.
- Sign the cookie and verify the signature on every request.
- Use an opaque session ID and look up permissions in the database.

## Practice — Step-by-step walkthrough

> Use only the challenge host and port assigned to you. Instances are temporary.

### 1. Log in with any credentials

Open the challenge page. The hint says the site does not seem to check anyone's password. Enter any username and password, for example `logon` / `test`, and submit. The page logs you in but tells you that you are not an admin.

### 2. Inspect the cookies

Open Developer Tools with `F12` and go to the **Application** tab (Chrome/Edge) or **Storage** tab (Firefox). Expand **Cookies** and select the challenge URL.

You will see a cookie similar to:

```text
Name: admin
Value: False
```

From the terminal, you can also look at the response headers:

```bash
curl -s -i -c /tmp/logon-cookies.txt -X POST \
  -d 'username=logon&password=test' \
  http://<challenge-host>:<port>/ | sed -n '1,40p'
cat /tmp/logon-cookies.txt
```

The `Set-Cookie` line shows `admin=False`.

### 3. Change the cookie to `True`

In DevTools, double-click the value, change `False` to `True` (capital `T` matches the server's expected format), and press Enter. Refresh the page. The flag appears in the response body.

With `curl`, save the cookie jar and rewrite the value:

```bash
curl -s -i -c /tmp/logon-cookies.txt -X POST \
  -d 'username=logon&password=test' \
  http://<challenge-host>:<port>/ > /tmp/logon-response.html

sed -i 's/\tFalse$/\tTrue/' /tmp/logon-cookies.txt

curl -s -b /tmp/logon-cookies.txt http://<challenge-host>:<port>/ | grep -oE '(picoCTF|academy)\{[^}]+\}'
```

If your jar uses a different column layout, inspect it first and change only the `admin` value to `True`.

### 4. Capture the flag

The page now shows the flag, for example `picoCTF{...redacted...}`. Copy the exact value from your instance.

### 5. Explain the finding

- **Endpoint:** login and the authenticated landing page.
- **Controlled value:** `admin` cookie.
- **Root cause:** authorization decision based on an unsigned client-side flag.
- **Fix:** determine admin status on the server from a trusted session record.

## Master — Advanced edge cases, chaining and defense

### Other client-side storage to inspect

Cookies are not the only place an application may keep role state. Check all of these:

| Location | How to inspect | What to look for |
| --- | --- | --- |
| Cookies | DevTools → Application → Cookies | `admin`, `role`, `isAdmin`, `user`, `session` |
| `localStorage` | DevTools → Application → Local Storage | JSON user objects, tokens, flags |
| `sessionStorage` | DevTools → Application → Session Storage | temporary auth state |
| Hidden form fields | Inspect element or page source | `role=user`, `price=100` |
| JWTs | Decode the three dot-separated parts | unsigned `alg:none` or weak HMAC secret |
| Response headers | Network panel | custom headers with role hints |

### Safe cookie edits with curl

Use a cookie jar file instead of manually editing headers. To send a one-off override without changing the jar:

```bash
curl -s -b 'admin=True' http://<challenge-host>:<port>/
```

If the server sets `admin=False` on every request, send your override after the login request, or remove the server-set cookie from the jar.

### Common mistakes

- **Using lowercase `true`.** Some naive checks compare the string `True`; try both capitalisations.
- **Not refreshing.** The old page was rendered before the cookie changed.
- **Editing the cookie in a different path or domain.** Match the challenge host exactly.
- **Re-running login after editing.** The login response may set `admin=False` again.
- **Assuming the flag is only for `admin`.** Try `True`, `true`, `1`, `yes` if the code does string comparison.

### From cookie tampering to real access control bugs

If a role flag is editable, ask what else is in the same trust boundary:

1. Can you set `username=admin` and access that account?
2. Does the server trust a hidden `user_id` parameter?
3. Are session cookies signed? Decode a JWT and inspect `alg`, `role` and expiry.
4. Can you forge a session by guessing a weak cookie value?
5. Does changing `False` to `True` also expose admin-only API endpoints?

### Defense

- Never use a user-controlled cookie as proof of a role. Store permissions in a server-side session or a signed token that the server verifies.
- If you use signed cookies, sign with a strong secret, verify on every request and expire them.
- Use framework session middleware with a random session ID and server-side storage.
- Log and alert on role changes.
- Add tests that tamper with every cookie and hidden field, and assert that the server rejects the request.
