> [!NOTE]
> **CyLab Security Academy / picoCTF writeup.** Flags are redacted. Solve the live challenge for the real value. Never test a system you do not own or have permission to test.

## Know — Foundations and terminology

**Insp3ct0r** is an easy web exploitation challenge. A page gives you a clue that the code "may need inspection". The flag is split into three parts and hidden in the three files the browser downloads to render the page: the HTML document, a CSS stylesheet, and a JavaScript file. You do not need an exploit. You need to read what the server already sent you.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **View source** | Show the raw HTML that the server sent, before the browser renders it. |
| **Developer tools** | The browser panel that shows HTML, CSS, JavaScript, network requests and storage. |
| **HTML comment** | Text inside `<!-- ... -->`. The browser hides it from the page, but it stays in the source. |
| **Stylesheet** | A `.css` file that controls colours, spacing and layout. |
| **Client-side code** | HTML, CSS and JavaScript that runs in your browser. Anyone can read it. |
| **Source map** | An optional file that maps minified code back to readable source. It is also delivered to the client. |

### Challenge summary

| Field | Value |
| --- | --- |
| Platform | CyLab Security Academy (picoCTF library) |
| Category | Web Exploitation |
| Difficulty | Easy |
| Main skill | Reading client-side source |
| Tools | Browser, `curl`, `grep` |
| Flag format | `picoCTF{...}` in picoCTF events, `academy{...}` on some Academy instances |

### Why this matters

A web application cannot keep a secret in code that it sends to the user. HTML, CSS and JavaScript are public. Secrets sometimes leak through comments, inline scripts, hidden form fields, debug messages, API keys or old backups referenced in the source. Inspecting the page is always the first step of web enumeration.

## Understand — How it works under the hood

When you open a web page, your browser sends an HTTP request and the server replies with HTML. The browser parses that HTML and then asks for linked resources: stylesheets, scripts, images and fonts. **All of those files reach your computer.** The browser hides comments and formatting, but they are still present in the response body.

The challenge splits one string across three places:

1. A comment in the landing-page HTML gives one third of the flag.
2. A comment in the linked CSS file gives the second third.
3. A comment in the linked JavaScript file gives the last third.

Each file is served from a predictable path that the HTML itself reveals. The challenge tests whether you can follow references between files instead of only looking at the rendered page.

### What "inspection" finds in real applications

- **HTML comments** left by developers: notes, TODO items, old endpoints, temporary credentials.
- **JavaScript bundles** containing API base URLs, public keys, internal feature flags and sometimes hard-coded tokens.
- **Inline JSON** such as `window.__INITIAL_STATE__` that exposes more data than the page renders.
- **Hidden inputs** that carry prices, role flags or user IDs and are trusted by the server.
- **Source maps** that expose original source files and comments.
- **Backup files** such as `app.js.bak` or `.git/` left in the web root.

The security lesson is simple: **client-side controls are not access controls.** If the server trusts a value that came from the browser, the user can change it.

## Practice — Step-by-step walkthrough

> Work only against the authorised CyLab challenge instance. The URLs below use placeholders because each instance gets a temporary host and port.

### 1. Open the page and view the source

Open the challenge URL in a browser and press `Ctrl+U` (or right-click and choose **View Page Source**). You can also fetch it from the terminal:

```bash
curl -s http://<challenge-host>:<port>/ | tee insp3ct0r-index.html
grep -n -i -E '<!--|flag|part|1/3|2/3|3/3' insp3ct0r-index.html
```

Look for a comment that contains the first piece of the flag and a hint about where the next piece lives. A typical comment looks like this:

```html
<!-- Html is neat. Anyways have 1/3 of the flag: picoCTF{...redacted... -->
```

The exact wording changes each event, but the structure is the same: a short clue followed by one third of the flag.

### 2. Find the linked CSS and JavaScript files

List the assets that the page loads:

```bash
grep -oE '(href|src)="[^"]+"' insp3ct0r-index.html
```

You will see entries similar to:

```html
<link rel="stylesheet" href="mycss.css">
<script src="myjs.js"></script>
```

If the reference is relative, resolve it against the page URL. For example, `http://<challenge-host>:<port>/mycss.css`.

### 3. Read the stylesheet and the script

```bash
curl -s http://<challenge-host>:<port>/mycss.css | tee insp3ct0r-style.css
curl -s http://<challenge-host>:<port>/myjs.js  | tee insp3ct0r-script.js
grep -n -i -E '<!--|/\*|flag|2/3|3/3' insp3ct0r-style.css insp3ct0r-script.js
```

CSS comments use `/* ... */`. JavaScript uses both `// ...` and `/* ... */`. Expect one comment in each file with the remaining thirds.

### 4. Put the pieces together

The order matters: read the comments for `1/3`, `2/3` and `3/3`, then concatenate the flag bodies **inside** a single opening and closing brace. Do not repeat the `picoCTF{` prefix or the closing `}`.

```text
1/3: picoCTF{first_part
2/3: _second_part
3/3: _third_part}
combined: picoCTF{first_part_second_part_third_part}
```

On an Academy instance the prefix may be `academy{...}`. Always submit the exact value shown by the challenge.

### 5. Document the finding

A useful writeup note for this challenge:

- **Endpoint:** landing page, linked CSS and linked JavaScript.
- **Data exposed:** three flag fragments in source comments.
- **Root cause:** sensitive data shipped to every visitor.
- **Fix:** remove secrets from client-side comments and build artifacts; keep them server-side.

## Master — Advanced edge cases, chaining and defense

### Faster source review with one loop

Instead of fetching each file by hand, extract every script and stylesheet reference and fetch them:

```bash
base="http://<challenge-host>:<port>/"
curl -s "$base" -o page.html
grep -oE '(href|src)="[^"]+\.(css|js)[^"]*"' page.html \
  | cut -d'"' -f2 \
  | while read -r asset; do
      echo "=== $asset ==="
      curl -s "${base}${asset}" | head -80
    done
```

### What else to check in the browser

1. **DevTools → Sources.** Use `Ctrl+Shift+F` to search all downloaded files for `flag`, `secret`, `token`, `api`, `admin`, `TODO`.
2. **DevTools → Network.** Reload with the panel open. Look at every request and response, including 304s and redirects.
3. **Minified or bundled JavaScript.** Use the pretty-print button, then search for endpoints and keys.
4. **Inline data.** Look for `data-*` attributes, JSON script tags and `window.` assignments.
5. **Common files.** Try `/robots.txt`, `/sitemap.xml`, `/manifest.json`, `/app.js`, `/main.js`, `/style.css`, `/.env`, `/.git/HEAD`.

### Common mistakes

- **Looking only at rendered text.** Comments, attributes and hidden elements do not appear on screen.
- **Reading the wrong file.** A page can load several scripts. Check every one, not only the first.
- **Wrong flag order.** Assemble `1/3`, `2/3`, `3/3` in order.
- **Extra braces.** Keep one opening and one closing brace.
- **Expecting an exploit.** Most easy web challenges reward observation before tooling.

### From easy source review to real bugs

Chained impact depends on what leaks:

| Leak | Possible next step |
| --- | --- |
| API key in JavaScript | Test its scope and permissions against the API. |
| Hidden admin route | Check whether it enforces authorisation on the server. |
| Debug endpoint | Test for information disclosure or command execution. |
| User ID or role in a form field | Try changing it and watch for IDOR or privilege escalation. |
| Source map with internal paths | Map hidden endpoints and parameters. |
| Comment mentioning a vendor library | Identify the version and check known vulnerabilities. |

### Defense

- Never put secrets, passwords, flags or private keys in HTML, CSS, JavaScript, comments, source maps or mobile app bundles.
- Treat every client-supplied value as hostile. Enforce roles, prices and ownership on the server.
- Remove source maps and source comments from production builds where they are not needed.
- Add a build check that scans client bundles for high-entropy strings and known secret patterns.
- Set up a release checklist so debug pages and backup files do not ship to production.
