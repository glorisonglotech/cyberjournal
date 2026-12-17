> [!NOTE]
> **CyLab Security Academy / picoCTF writeup.** Flags are redacted. Solve the live challenge for the real value. Only test sites you own or have permission to test.

## Know — Foundations and terminology

**where are the robots** is an easy web challenge about a file that websites use to talk to search engines and bots: `robots.txt`. The challenge asks you to find a page that is not linked from the main menu. The clue is in the challenge name. The file at `/robots.txt` lists paths that crawlers should not visit, which makes it a good place to look for hidden content.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **`robots.txt`** | A plain-text file at the root of a site that tells crawlers which paths they may visit. |
| **Crawler / bot** | A program that follows links and indexes pages, such as a search engine crawler. |
| **`Disallow`** | A `robots.txt` rule that asks compliant crawlers not to fetch a path. |
| **`Allow`** | A rule that permits crawling a path, often to override a broader `Disallow`. |
| **`Sitemap`** | A line that points to an XML list of pages. |
| **Security by obscurity** | Relying on a hidden path as protection. It fails once someone reads the list. |

### Challenge summary

| Field | Value |
| --- | --- |
| Platform | CyLab Security Academy (picoCTF library) |
| Category | Web Exploitation |
| Difficulty | Easy |
| Main skill | Finding and reading `robots.txt` |
| Tools | Browser, `curl` |
| Flag location | A hidden HTML page listed in `robots.txt` |

### Why this matters

`robots.txt` is public by design. It is not an access-control file. When administrators list `/admin`, `/backup` or `/secret-page` there, they tell everyone where to look. Real-world assessments often start with `/robots.txt`, `/sitemap.xml` and `/security.txt` because they are cheap to check and sometimes reveal staging panels, private folders or unreleased routes.

## Understand — How it works under the hood

A web server serves `/robots.txt` as a static file from the web root. Browsers do not display it automatically, so you have to request it directly. A typical file looks like this:

```text
User-agent: *
Disallow: /cc0f...html
```

- `User-agent: *` means the rules apply to every crawler.
- `Disallow:` names a path the crawler should skip.
- The crawler is **asked** to obey. Attackers and curious users can still request the path.

In this challenge, the disallowed path points to an HTML document. That document is not linked from the home page, but the server will return it to anyone who asks. The flag sits inside the HTML body, usually in a short paragraph.

### Why sites use it

- To keep search engines from indexing duplicate content, internal search results or staging pages.
- To point crawlers at a sitemap.
- To block specific bots from crawling heavy or private sections.

### Why it leaks

- It lists the exact paths that the owner considers sensitive.
- It cannot enforce access control.
- It is accessible without authentication unless the server explicitly protects it.

## Practice — Step-by-step walkthrough

> Use only your assigned challenge host and port. Temporary CyLab instances often expire after a short time.

### 1. Open the challenge site

Browse to the URL in the challenge description. The landing page may be almost empty or contain only a simple message. Check the HTML source anyway:

```bash
curl -s http://<challenge-host>:<port>/ | sed -n '1,80p'
```

There is often no visible link to the hidden page, which is the point of the challenge.

### 2. Request `robots.txt`

Add `/robots.txt` to the root URL:

```bash
curl -s http://<challenge-host>:<port>/robots.txt
```

Example output:

```text
User-agent: *
Disallow: /cc0f...html
```

The exact filename is random per instance, but it ends in `.html`. Copy the path exactly, including case and punctuation.

### 3. Fetch the hidden page

Replace the disallowed path in the URL:

```bash
curl -s http://<challenge-host>:<port>/<disallowed-path>.html
```

The response contains an HTML page. Search it for the flag:

```bash
curl -s http://<challenge-host>:<port>/<disallowed-path>.html | grep -oE '(picoCTF|academy)\{[^}]+\}'
```

The real flag appears on the page. The value here is redacted as `picoCTF{...redacted...}` or `academy{...redacted...}` depending on the platform instance.

### 4. Confirm in the browser

Open the same URL in a browser if you want to see the rendered page. View source if the flag is hidden in an attribute or comment.

### 5. Record the finding

- **Exposed path:** `/robots.txt` reveals `<hidden-page>.html`.
- **Impact:** hidden content is public.
- **Root cause:** relying on a crawler rule for confidentiality.
- **Fix:** remove sensitive paths from `robots.txt`; require authentication and authorisation on the page itself.

## Master — Advanced edge cases, chaining and defense

### Other files worth checking at the root

```bash
for path in robots.txt sitemap.xml security.txt humans.txt .well-known/security.txt favicon.ico manifest.json; do
  code=$(curl -s -o "/tmp/$(echo "$path" | tr '/' '_')" -w '%{http_code}' "http://<challenge-host>:<port>/$path")
  echo "$code /$path"
done
```

Look at any `200` response.

### Read `robots.txt` properly

- Multiple `User-agent` blocks can set different rules for different bots.
- `Disallow: /` blocks the whole site for compliant crawlers, but not for you.
- A blank `Disallow:` means nothing is blocked.
- Some sites put comments after `#`. Treat comments as potential hints.
- `Allow` rules can reveal paths that a broader `Disallow` tries to hide.
- `Sitemap:` lines point to page inventories that are often worth fetching.

### Combine with content discovery

`robots.txt` paths give you valid starting points. Use them to:

1. Fetch the page and inspect links, scripts and forms.
2. Run directory enumeration with a small wordlist under the revealed directory.
3. Check `OPTIONS` or `HEAD` for other methods.
4. Look for backup extensions such as `.bak`, `.old`, `.zip` on the discovered filename.
5. Search the page source for API endpoints and then test them directly.

### Common mistakes

- **Going to `/robots` instead of `/robots.txt`.** The filename needs `.txt`.
- **Typing the hidden path into a search engine.** Request it from the challenge host.
- **Assuming the path is forbidden to you.** `Disallow` is a request to crawlers, not an access rule.
- **Missing the exact filename.** The path in `robots.txt` is usually randomised; copy it.
- **Stopping after one file.** Check sitemap and well-known security files too.

### Defense

- Do not list confidential or admin paths in `robots.txt`. Use authentication instead.
- Apply real authorization checks to every hidden route. Hiding a link is not protection.
- Avoid descriptive names for unreleased or internal pages.
- Review `robots.txt`, `sitemap.xml` and debug routes before every release.
- Log and alert on requests to robots-disallowed paths from unusual clients if that fits your threat model.
