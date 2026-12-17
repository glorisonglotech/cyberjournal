> [!NOTE]
> **CyLab Security Academy / picoCTF writeup.** Flags are redacted. Solve the live challenge for the real value. Only test sites you own or have permission to test.

## Know — Foundations and terminology

**Power Cookie** is an easy web challenge with a single button: **Continue as guest**. The page sets a cookie named `isAdmin` to `0` and sends you to `check.php`. The server trusts that cookie. Change it to `1` and the same page gives you the flag.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Cookie** | A key-value item stored by the browser and sent with requests to the same site. |
| **`isAdmin`** | A common cookie or field name that marks whether the user has admin rights. |
| **Boolean flag** | A value that is either true or false. Here it is stored as `0` or `1`. |
| **`check.php`** | The page that decides whether to show the flag, based on the cookie. |
| **Privilege escalation** | Gaining more access than the application intended to give you. |
| **Horizontal vs vertical escalation** | Horizontal means reaching another user's data. Vertical means reaching a higher role, such as admin. |

### Challenge summary

| Field | Value |
| --- | --- |
| Platform | CyLab Security Academy (picoCTF library) |
| Category | Web Exploitation |
| Difficulty | Easy |
| Bug class | Client-side role cookie tampering |
| Tools | Browser DevTools, `curl` |
| Flag format | Redacted `picoCTF{...}` or `academy{...}` |

### Why this matters

Applications often store simple state in cookies: theme, language, consent, cart, and sometimes role. A cookie that says `isAdmin=0` is just text until the server validates it. If the server trusts the value, any user can become an admin by editing one character. The challenge is a small model of a common broken access control bug.

## Understand — How it works under the hood

The page's JavaScript contains a function like this:

```javascript
function continueAsGuest() {
  document.cookie = "isAdmin=0";
  window.location.href = "/check.php";
}
```

When you click the button, the browser stores `isAdmin=0` and requests `/check.php`. The browser sends:

```http
GET /check.php HTTP/1.1
Cookie: isAdmin=0
```

The PHP page reads `$_COOKIE['isAdmin']` and compares it with a truthy admin value. Something like:

```php
if ($_COOKIE['isAdmin'] == 1) {
    echo "picoCTF{...redacted...}";
} else {
    header("Location: /guest.php");
}
```

There is no server-side session. The role is a plain cookie, so the client controls it. Changing `0` to `1` makes the comparison true.

### Why the page still needs a cookie

Stateless HTTP has no memory between requests. Cookies give the server a way to recognise the browser across requests. That is normal and useful. The flaw is not using a cookie. The flaw is using a cookie to carry an **authorization decision** without protection.

## Practice — Step-by-step walkthrough

> Use only your assigned challenge host and port. Instances are temporary.

### 1. Open the challenge and click the guest button

Browse to the challenge URL. Click **Continue as guest**. The browser moves to `check.php` and shows an error or message saying you are not an admin.

### 2. Inspect the cookie

Open DevTools with `F12`, then go to **Application → Cookies** (Chrome/Edge) or **Storage → Cookies** (Firefox). Select the challenge host. You will see:

```text
isAdmin = 0
```

In the **Network** tab, click the `check.php` request and inspect the request headers. You should see `Cookie: isAdmin=0`.

### 3. Change the value to `1`

Edit the cookie value from `0` to `1`. Reload the page. The server now treats you as an admin and returns the flag.

From the terminal, you can skip the button entirely:

```bash
curl -s -H 'Cookie: isAdmin=1' http://<challenge-host>:<port>/check.php | grep -oE '(picoCTF|academy)\{[^}]+\}'
```

Example output:

```html
<html>
<body>
<p>picoCTF{...redacted...}</p>
</body>
</html>
```

If the page checks for the literal string `true` rather than `1`, try that value too:

```bash
curl -s -H 'Cookie: isAdmin=true' http://<challenge-host>:<port>/check.php
```

### 4. Verify the failure case

Send `isAdmin=0` and confirm that the flag does not appear:

```bash
curl -s -i -H 'Cookie: isAdmin=0' http://<challenge-host>:<port>/check.php | sed -n '1,20p'
```

The difference between the two responses proves that the cookie is the only access check.

### 5. Record the finding

- **Protected page:** `/check.php`.
- **Trusted input:** `isAdmin` cookie.
- **Bypass:** set the cookie to `1` before the request.
- **Root cause:** authorization based on an unsigned, user-controlled value.
- **Fix:** store admin state in a server-side session after a proper login and read it from there.

## Master — Advanced edge cases, chaining and defense

### Reusable cookie test checklist

When you find a role-like cookie, test these values in a lab:

| Cookie | Values to try | Why |
| --- | --- | --- |
| `isAdmin` | `0`, `1`, `true`, `True`, `yes`, `admin` | Weak string or integer comparison |
| `role` | `user`, `admin`, `administrator` | Direct role trust |
| `user` | `admin`, a known username | Identity spoofing |
| `id` / `uid` | nearby numbers | Horizontal privilege escalation |
| `verified` | `1`, `true` | Skipping verification steps |
| `plan` | `free`, `pro`, `enterprise` | Paywall bypass |

Use Burp Suite Repeater or an intercepting proxy to edit the cookie in one request and resend it.

### Other places the same bug hides

- **JWT claims.** Decode the payload with `base64url`. If the signature is not verified, change `"admin": false` to `true`.
- **Local storage.** Some single-page apps store the whole user object in `localStorage` and read the role from it.
- **Hidden form fields.** A field like `<input type="hidden" name="role" value="user">` is under your control.
- **Query parameters.** Links such as `?admin=0` may be trusted directly.
- **Response headers.** A custom header like `X-Admin: false` can be changed in a proxy.

### From `isAdmin` to full account takeover

If the app trusts `isAdmin=1`, check what admin pages become reachable:

1. Fetch `/admin.php`, `/dashboard.php` and `/users.php`.
2. Look for user lists, export features and configuration forms.
3. Test whether admin actions require a valid session or only the cookie.
4. Check whether the cookie is reflected into logs or other users' pages.

### Common mistakes

- **Editing a different cookie named `admin`.** The challenge uses `isAdmin`.
- **Sending the old cookie along with the new one.** Make sure only one `isAdmin` value is present.
- **Wrong path or domain.** The cookie must be sent to `/check.php`.
- **Assuming the flag is on the home page.** It appears on `check.php` after the change.
- **Trying to change the JavaScript source.** Editing the page in DevTools only affects your browser; edit the cookie value that the server receives.

### Defense

- Do not store authorization state in a cookie that the client can freely change.
- Use an opaque session ID in a cookie and keep role and identity on the server.
- If you must put state in a cookie, sign it and verify the signature on every request.
- Use server-side authorization middleware for every protected route.
- Write tests that send forged cookies and confirm that access is denied.
