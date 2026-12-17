> [!NOTE]
> **CyLab Security Academy / picoCTF writeup.** Flags are redacted. Solve the live challenge for the real value. Only test applications you own or have permission to test.

## Know — Foundations and terminology

**Forbidden Paths** is a web challenge about reading a file outside the directory the application intends to serve. The site lets you enter a filename and displays its content. It blocks **absolute paths** such as `/flag.txt`, but it does not stop **relative path traversal**. The site files live in `/usr/share/nginx/html/`, and the flag is at `/flag.txt`. You climb out with `../../../../flag.txt`.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Path traversal** | Using `../` to move to a parent directory and read files outside the intended folder. |
| **Directory traversal** | Another name for path traversal. |
| **Absolute path** | A path that starts at the filesystem root, such as `/flag.txt`. |
| **Relative path** | A path resolved from the current directory. `../` means "one folder up". |
| **`realpath` / canonicalisation** | Converting a path into its final, simplified absolute form so it can be checked. |
| **Allowlist** | A list of permitted values or filenames. The safe way to limit file reads. |
| **`read.php`** | The handler that receives the filename and returns the file content. |

### Challenge summary

| Field | Value |
| --- | --- |
| Platform | CyLab Security Academy (picoCTF library) |
| Category | Web Exploitation |
| Difficulty | Medium |
| Bug class | Local file read through path traversal and an absolute-path filter bypass |
| Tools | Browser, Burp Suite, `curl` |
| Payload | `../../../../flag.txt` |
| Flag format | Redacted `picoCTF{...}` or `academy{...}` |

### Why this matters

File-read features appear in download endpoints, themes, logs, template previews, profile pictures and document viewers. A filter that removes only `/` at the start of a path is easy to bypass. Attackers can read configuration files, source code, SSH keys, cloud metadata and secrets. In real tests, a single file read can become full compromise when the file contains credentials.

## Understand — How it works under the hood

The page has a form that posts a filename to `read.php`:

```http
POST /read.php HTTP/1.1
Content-Type: application/x-www-form-urlencoded

filename=hello.txt
```

The vulnerable server code probably does something like this:

```php
$base = "/usr/share/nginx/html/";
$filename = $_POST['filename'];

if (str_starts_with($filename, "/")) {
    die("Absolute paths are not allowed");
}

echo file_get_contents($base . $filename);
```

If the input is `hello.txt`, the server reads:

```text
/usr/share/nginx/html/hello.txt
```

If the input is `../../../../flag.txt`, the server reads:

```text
/usr/share/nginx/html/../../../../flag.txt
```

The operating system resolves `..` while opening the path:

| Step | Path |
| --- | --- |
| Start | `/usr/share/nginx/html/` |
| `../` | `/usr/share/nginx/` |
| `../../` | `/usr/share/` |
| `../../../` | `/usr/` |
| `../../../../` | `/` |
| Add filename | `/flag.txt` |

The filter only checks whether the string **starts with** `/`. Our payload starts with `.`, so the check passes. The kernel resolves the path and returns `/flag.txt`.

### Why blacklist filtering fails

A filter on absolute paths only blocks one syntax. It does not normalise the path before the check. Even blacklists that remove `../` can fail when the application:

- Removes `../` once, so `....//` becomes `../` after removal.
- Accepts URL-encoded dots or slashes and decodes them after filtering.
- Allows symlinks in the web root that point outside it.
- Uses `realpath()` after the check instead of before it.

The robust fix is **canonicalise first, then verify the path is inside an allowed directory**, or better, use an allowlist of known files.

## Practice — Step-by-step walkthrough

> Work only against the temporary CyLab instance assigned to you.

### 1. Open the site and test a normal file

Browse to the challenge URL. You see a form that asks for a filename. Enter the name of a file that the site provides, or try `index.html` if the UI mentions one. The page shows the file content when the name is valid.

Open DevTools → **Network**, submit the form again and inspect the POST request. You should see:

```text
Request URL: http://<challenge-host>:<port>/read.php
Form data: filename=hello.txt
```

The exact parameter name may differ per instance. Confirm it before scripting.

### 2. Confirm that absolute paths are blocked

Try `/flag.txt` first. The page returns an error such as "Absolute paths are not allowed". This tells you the filter exists and that it checks the start of the string.

### 3. Send a relative traversal

Enter:

```text
../../../../flag.txt
```

Submit the form. The response body contains the flag. The filesystem started in `/usr/share/nginx/html/` and four parent steps reached `/`.

### 4. Repeat the request with `curl`

```bash
curl -s -X POST http://<challenge-host>:<port>/read.php \
  --data-urlencode 'filename=../../../../flag.txt' \
  | grep -oE '(picoCTF|academy)\{[^}]+\}'
```

Use `--data-urlencode` so that any special characters in a payload are encoded correctly. If the parameter is named `file` rather than `filename`, check the form and rename it.

### 5. Verify the directory depth

If four `../` steps do not work, count the directories from the clue. `/usr/share/nginx/html/` has four components below `/`:

```bash
# You can test intermediate files with the same endpoint:
# ../../../../etc/hostname
# ../../../../etc/nginx/nginx.conf
```

Do not waste requests adding more `../` than needed. Extra `../` at `/` stay at `/` on Linux, but some filters or platforms behave differently.

### 6. Record the finding

- **Endpoint:** `POST /read.php`
- **Parameter:** `filename`
- **Payload:** `../../../../flag.txt`
- **Impact:** arbitrary local file read.
- **Root cause:** filename joined to a base directory without canonicalisation and containment checks.

## Master — Advanced edge cases, chaining and defense

### Filter bypass variants to test in a lab

Try these in order when the direct payload is rejected:

| Filter behaviour | Payload idea | Reason |
| --- | --- | --- |
| Blocks leading `/` only | `../../../../flag.txt` | Use a relative path. |
| Strips `../` once | `....//....//....//....//flag.txt` | After removing one `../`, the doubled form becomes `../`. |
| URL-decodes after filtering | `%2e%2e%2f` or `..%2f` | Encoding may be decoded later. |
| Blocks only `../` literal | `..%2f`, `..%5c` | Alternate encoding / Windows separator. |
| Requires `.txt` suffix | `../../../../flag.txt` with null byte on old PHP | Legacy null-byte truncation; usually fixed today. |
| Restricts to a base folder with prefix check | `/usr/share/nginx/html/../../../../flag.txt` | A string prefix check can still allow traversal. |
| Resolves symlinks | Create or find a symlink inside the web root | The link target can sit outside the allowed directory. |

Modern systems reject null bytes and many frameworks normalise paths automatically. Always test in an authorised lab, not on production.

### What else to read after finding traversal

Once you have local file read, look for:

1. **Application source:** `index.php`, `read.php`, `config.php`. Source shows hidden parameters and filters.
2. **Environment or config files:** `.env`, `/etc/passwd`, Nginx or Apache config, framework config.
3. **Credentials:** database configs, SSH keys, cloud instance metadata on cloud hosts.
4. **Deployment files:** `.git/HEAD`, backups, logs.
5. **Logger poisoning:** if a log file is writable and included by a PHP handler, file read can sometimes become code execution.

Do not read unrelated user data. In a professional test, prove impact with the minimum file that demonstrates the issue.

### Common mistakes

- **Using three `../` sequences.** `/usr/share/nginx/html` is four directories deep.
- **Using backslashes.** Linux paths use `/`.
- **Forgetting URL encoding in a proxy or curl.** `--data-urlencode` avoids mistakes.
- **Sending the path in the URL instead of the POST body.** Match the request that the form makes.
- **Assuming the flag is `flag.txt` in the web root.** The description says `/flag.txt`.
- **Only checking the UI.** The UI may clean input while the endpoint accepts raw values.

### Defense

- Resolve the requested path with `realpath()` (or the equivalent in your language) and verify that the result starts with the real base directory **plus a separator**.
- Prefer an allowlist of file identifiers mapped to fixed paths. Never accept a raw filesystem path from a user.
- Reject null bytes, backslashes and unexpected characters in filenames.
- Serve user-visible files from object storage or a database instead of the local filesystem.
- Run the web service as a low-privilege user and keep secrets outside directories it can read.
- Add tests with traversal payloads, encoded variants and symlinks to the application test suite.
