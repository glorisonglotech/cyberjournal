> [!NOTE]
> **CyLab Security Academy / picoCTF writeup.** Flags are redacted. Solve the live challenge for the real value. Only test applications you own or have permission to test.

## Know — Foundations and terminology

**Cookie Monster Secret Recipe** is an easy web challenge from picoCTF 2025 that now sits in the CyLab Security Academy library. Cookie Monster runs a login page and claims he does not need a password, only cookies. After any login attempt, the site sets a cookie called `secret_recipe`. Its value is a URL-encoded Base64 string. Decode it and you get the flag.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Cookie** | A small piece of data a site stores in your browser and sends back with later requests. |
| **DevTools** | Browser tools for inspecting HTML, cookies, storage and network traffic. |
| **Base64** | An encoding that turns binary or text into letters and numbers. It is not encryption. |
| **URL encoding** | Replacing special characters with percent escapes. `%3D` is `=`. |
| **`secret_recipe`** | The cookie name used by this challenge. |
| **`atob()`** | A JavaScript function that decodes Base64 inside the browser console. |
| **`base64 -d`** | A Linux command that decodes Base64 from a file or pipe. |

### Challenge summary

| Field | Value |
| --- | --- |
| Platform | CyLab Security Academy (picoCTF 2025 library) |
| Category | Web Exploitation |
| Difficulty | Easy |
| Main skill | Inspecting cookies and decoding Base64 |
| Tools | Browser DevTools, `curl`, `base64` |
| Cookie name | `secret_recipe` |
| Flag format | Redacted `picoCTF{...}` or `academy{...}` |

### Why this matters

Sensitive data sometimes leaks through cookies, local storage or client-visible tokens. Encoding is not protection. Base64 is reversible with one command, and anyone with browser access can read cookies for the current site. Developers sometimes hide debug values, session data or flags in cookies and assume nobody will look. This challenge trains the habit of checking cookies during the first pass of web enumeration.

## Understand — How it works under the hood

The landing page has a simple HTML form with username and password fields. Whatever credentials you enter, the response says something like "I don't need a password, I just need cookies". The server sets a cookie in the response:

```http
Set-Cookie: secret_recipe=cGljb0NURnt...%3D%3D; Path=/
```

Two transformations are visible:

1. **Base64 encoding.** The decoded bytes are readable text, usually the flag itself.
2. **URL encoding.** Base64 uses `=`, `/` and `+`. In cookie headers, `=` may appear as `%3D`. `decodeURIComponent()` reverses that first.

The site likely checks nothing and simply sets the cookie on a login attempt. The browser does not display cookies on the page, so you must use DevTools or an HTTP client to see the header. Once you decode the string, there is no key or brute force needed. This is an encoding issue, not cryptography.

### Encoding vs encryption

| Encoding | Purpose | Reversible without a key? |
| --- | --- | --- |
| Base64 | Represent bytes as text | Yes |
| URL encoding | Make characters safe in URLs or cookies | Yes |
| Hex | Represent bytes with `0-9a-f` | Yes |
| Encryption | Protect confidentiality | Only with the right key |
| Hashing | Verify integrity | No, not reversible |

When you see a long string ending in `=` or `==`, try Base64 first.

## Practice — Step-by-step walkthrough

> Use only the temporary CyLab challenge instance assigned to you.

### 1. Trigger the cookie

Open the challenge URL. It shows a login form. Enter any username and password, for example `admin` / `admin`, and submit. The page rejects the login but the response sets the cookie. Some instances set the cookie only after a login attempt, so always submit first.

### 2. Read the cookie in DevTools

Press `F12`. In Chrome or Edge, open **Application → Storage → Cookies** and select the challenge host. In Firefox, open **Storage → Cookies**. Find `secret_recipe`.

You will see a long string such as:

```text
cGljb0NURntjMDBrMWVfbTBuc3Rlcl9sMHZlc19jMDBraWVzXzd...%3D%3D
```

Copy the full value. It may contain `%3D` at the end. That is URL-encoded `=`.

### 3. Decode it

From the browser console:

```javascript
atob(decodeURIComponent(document.cookie.split('=')[1]))
```

Or from the terminal, saving the response headers:

```bash
curl -s -i -c /tmp/cookie-monster.jar -X POST \
  -d 'username=admin&password=admin' \
  http://<challenge-host>:<port>/ > /tmp/cookie-monster-response.txt

grep -i 'secret_recipe' /tmp/cookie-monster.jar /tmp/cookie-monster-response.txt

# Extract the value, URL-decode it, then Base64-decode it:
value=$(grep -i 'secret_recipe' /tmp/cookie-monster.jar | awk '{print $7}')
python3 - "$value" <<'PY'
import sys, urllib.parse, base64
value = urllib.parse.unquote(sys.argv[1])
print(base64.b64decode(value + "=" * (-len(value) % 4)).decode())
PY
```

The output is the flag:

```text
picoCTF{...redacted...}
```

On CyLab Academy the prefix may be `academy{...}`. Always copy the exact string.

### 4. Cross-check with a tool

In a browser extension or CyberChef, paste the cookie value and use **URL Decode → From Base64**. If the result looks like `picoCTF{...}`, you are done. If the Base64 string uses URL-safe characters (`-` and `_` instead of `+` and `/`), replace them before decoding or use the URL-safe Base64 mode.

### 5. Record the finding

- **Source:** `secret_recipe` cookie set after a login attempt.
- **Leak type:** Base64-encoded secret in a client-visible cookie.
- **Impact:** secret disclosure to any visitor.
- **Fix:** never store secrets in client-side cookies. Store only a random session ID and keep sensitive data server-side.

## Master — Advanced edge cases, chaining and defense

### Decode cookies quickly across many tools

Browser console one-liner that lists all cookies and tries to decode Base64:

```javascript
document.cookie.split("; ").forEach((pair) => {
  const [name, raw] = pair.split("=");
  let out = "";
  try {
    out = " | base64: " + atob(decodeURIComponent(raw));
  } catch (e) {
    out = " | not base64";
  }
  console.log(name + " = " + decodeURIComponent(raw) + out);
});
```

Python helper for a value from the terminal:

```python
import base64, urllib.parse
raw = input("Cookie value: ").strip()
data = urllib.parse.unquote(raw)
data += "=" * (-len(data) % 4)
print(base64.urlsafe_b64decode(data).decode("utf-8", "replace"))
```

### Other places to look after cookies

1. **HTTP response headers.** `Set-Cookie` appears when the site stores anything.
2. **Local storage and session storage.** Search for `flag`, `secret`, `token`, `admin`.
3. **JavaScript source.** Look for functions that set cookies or decode strings.
4. **JWT cookies.** Decode the payload; it is Base64URL. Check for weak signing.
5. **Comments and hidden fields.** Client-side data is never truly hidden.

### When Base64 is not enough

- **Double encoding:** decode once, then try again. A value that still ends in `=` or looks like Base64 may need a second pass.
- **Compressed data:** look for `H4sI` at the start. That is gzip in Base64. Decode, then gunzip.
- **Hex:** a string of only `0-9a-f` of even length may be hex. Decode with `xxd -r -p`.
- **JWT:** three Base64URL parts separated by dots. Decode the header and payload, but do not assume you can forge the signature without checking `alg`.
- **Encrypted cookies:** if the value looks random and has no structure, it may be signed or encrypted by the framework. Look for key leaks or framework-specific attacks instead of decoding.

### Common mistakes

- **Inspecting cookies before submitting the form.** The cookie may only exist after the first login attempt.
- **Running `atob()` without URL decoding.** `%3D` is not a valid Base64 character in the browser decoder.
- **Truncating the copied value.** A missing `=` or character makes decoding fail or produces garbage.
- **Confusing encoding with encryption.** Base64 offers no secrecy.
- **Trying to crack the cookie.** No cracking is needed.

### Defense

- Never put flags, credentials, API keys or private user data in cookies, local storage, URLs or client-visible JavaScript.
- Use cookie flags: `Secure`, `HttpOnly`, `SameSite=Lax` or `Strict`.
- Store only an opaque session ID in cookies and keep session data on the server.
- Treat any client-side data as public. Assume users will decode it.
- Scan source and API responses for accidental secret patterns in CI.
