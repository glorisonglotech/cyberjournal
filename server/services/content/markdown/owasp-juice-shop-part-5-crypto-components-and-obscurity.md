> [!NOTE]
> The final part. Part 4 covered access control, misconfiguration and XSS. This part covers insecure deserialization, vulnerable components, obscurity, redirects, anti-automation, cryptography, observability and miscellaneous challenges, then the companion guide's Parts III–V and its appendix on using hints responsibly.

![Three trust chains: order-lines evaluated as JavaScript, a JWT header choosing the algorithm, and a dependency manifest leading to a vulnerable package](/diagrams/juice-shop-components-and-crypto.svg "Figure 10 — Deserialization, token verification and dependency provenance are the same question: what did the application trust without verifying?")

## Know — Foundations and terminology

The final part covers insecure deserialization, vulnerable components, security through obscurity, unvalidated redirects, broken anti-automation, cryptographic issues and observability failures. These challenges are closer to real-world bugs: a dependency with a known flaw, a secret hidden in source code, a weak random value, a redirect that trusts user input or logs that leak too much.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Insecure deserialization** | Untrusted serialized data is reconstructed into objects, sometimes enabling code execution or type confusion. |
| **Vulnerable component** | A dependency or library version with a known vulnerability, such as an outdated package or client-side library. |
| **Security through obscurity** | Relying on hidden paths, keys or formats instead of real controls; weak because secrets leak. |
| **Open redirect** | A redirect endpoint that sends users to an attacker-chosen URL, useful in phishing and OAuth token theft. |
| **Broken anti-automation** | Weak rate limits or CAPTCHAs that allow high-volume abuse such as coupon or review flooding. |
| **Cryptographic failure** | Weak or misused cryptography, such as hard-coded keys, weak randomness, bad padding or outdated hashing. |

### Insecure deserialization

Serialization turns an object into bytes; deserialization turns bytes back into an object. The danger is that some formats can describe more than data. YAML can describe types and function calls. JavaScript object notation passed to `eval`-like code can describe behaviour. If the parser is given user input and it is allowed to construct arbitrary objects, the data becomes code.

The Juice Shop sink is the order-lines field: `orderLinesData` is parsed as JavaScript in vulnerable builds.

#### Blocked RCE DoS · ★★★★★

**Beginner concept.** A payload that would loop forever is blocked by a timeout. The challenge is to prove the code-execution primitive without taking the instance down.

**Recon and observation.** Open `/api-docs`, find the order creation endpoint, authorise with your token and send a normal order. The body includes `orderLinesData`. Read the server behaviour when it receives a non-JSON string.

**Step by step.**

1. Log in and copy your bearer token.
2. Send an order with an infinite loop in `orderLinesData`:

```json
{"orderLinesData":"(function dos() { while(true); })()"}
```

3. The server responds after roughly two seconds because the harness interrupts the loop. The challenge completes even though the request times out.
4. Send it once. A loop is not a load test.

**Root cause and fix.** User input is evaluated as code. Never deserialize executable formats from untrusted input; use a data-only schema, validate the type, and run any parser in a sandbox with CPU and memory limits.

#### Memory Bomb · ★★★★★

**Beginner concept.** A tiny document can expand into an enormous object. YAML anchors and aliases, or deeply nested structures, turn a few kilobytes into gigabytes of memory.

**Recon and observation.** The complaint form accepts a file and parses it server-side. A YAML parser that supports anchors is the target. The guide's solution uploads a crafted YAML file through the complaint dialog.

**Step by step.**

1. Create a YAML alias bomb: a base string, then anchors that reference the previous level repeatedly, producing exponential expansion.
2. Keep the file small; the expansion happens in the parser, not on disk.
3. Upload it through `/#/complain` and watch the request time out.
4. The challenge completes on the timeout. Do not upload a bomb large enough to exhaust the host.

**Root cause and fix.** The parser expands aliases without limits. Disable anchors where they are not needed, cap document size, nesting depth and alias expansion, and run parsing in a memory-limited worker.

#### Successful RCE DoS · ★★★★★★

**Beginner concept.** The same deserialization sink can execute a real command. The hardened build blocks the obvious dangerous functions, so the challenge is finding a call that is both allowed and demonstrably executes.

**Recon and observation.** Reuse the order creation request. The payload must be a string that evaluates to a function call. Test with `sleep` first; a two-second delay proves execution without breaking anything.

**Step by step.**

1. Send a payload that sleeps or writes a marker, for example a `child_process.execSync('sleep 2')` style expression, through `orderLinesData`.
2. Measure the response time; a consistent delay proves code execution.
3. If the harness blocks the module, try another reachable global. The guide's solution documents the current bypass.
4. Keep the command to `id`, `whoami` or a sleep. No reverse shells.

**Root cause and fix.** `eval`-style deserialization of user input. Remove the feature, or replace it with a strict parser and an allow-listed schema. A blocklist of function names is not a sandbox.

## Understand — How it works under the hood

Serialization turns objects into bytes or text so they can be stored or sent. If the receiver accepts data from users and reconstructs arbitrary types, an attacker may trigger dangerous behaviour. Components fail when a known-vulnerable version remains reachable through the app. Obscurity fails because JavaScript, source maps, client binaries and public repositories reveal hidden endpoints and keys. Open redirects matter when combined with OAuth or login flows that trust redirect targets. Weak randomness or hard-coded keys make tokens or encrypted values predictable. Observability leaks happen when logs or debugging endpoints expose secrets or personal data.

### How it works, step by step

1. **Inventory code and components.** Inspect JavaScript bundles, package versions, API responses and source maps.
2. **Test serialized inputs.** Identify formats such as JSON, XML, cookies or Base64 blobs and check whether the server accepts modified objects.
3. **Review redirects and secrets.** Follow redirect parameters and search client code for hidden paths and keys.
4. **Test crypto and randomness.** Collect tokens and reset values, check entropy, expiry and whether they are tied to the user.
5. **Review observability.** Test for verbose logs, exposed monitoring endpoints and access to other users' activity.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Vulnerable Components

A dependency is part of your attack surface. The challenges here ask you to identify a specific component and version, then report it. The evidence usually lives in `package.json.bak`, the client bundle, response headers or a public advisory.

#### Arbitrary File Write · ★★★★★★

**Beginner concept.** A file-handling endpoint uses a path built from user input. If `..` is not neutralised, the write escapes the intended directory and can overwrite an application file.

**Recon and observation.** Identify endpoints that write files: uploads, data export, complaint attachments, legal-information edits. The legal information page is served from a file under `ftp/`. Capture the request that writes or updates it.

**Step by step.**

1. Find the write primitive. The guide's route uses a vulnerable component that writes a file whose name or content you control.
2. Set the target path with traversal segments so it resolves to the legal information file.
3. Write a harmless marker, then reload the legal page to confirm the overwrite.
4. Restore the file by resetting the container; do not leave a broken app for other learners.

**Root cause and fix.** Path traversal in a write sink. Canonicalise the path, resolve it against a fixed base directory, reject `..` after decoding, use randomised names, and run the writer with least privilege.

#### Forged Signed JWT · ★★★★★★

**Beginner concept.** RSA-signed tokens use a private key to sign and a public key to verify. If the verifier accepts `HS256`, it may use the public key as an HMAC secret — and the public key is public. That is key confusion.

**Recon and observation.** Find the exposed key directory. Directory listing at `/encryptionkeys` reveals `jwt.pub`. Decode your token header: it says `RS256`. The target identity is `rsa_lord@juice-sh.op`.

**Step by step.**

1. Download the public key:

```bash
curl -s http://127.0.0.1:3000/encryptionkeys/jwt.pub -o jwt.pub
```

2. Change the token header algorithm to `HS256` and the payload email to `rsa_lord@juice-sh.op`. Base64url-encode both parts.
3. Sign `header.payload` with the public key as the HMAC secret:

```bash
cat jwt.pub | xxd -p | tr -d '\n' > key.hex
printf '%s' "$HEADER.$PAYLOAD" \
  | openssl dgst -sha256 -mac HMAC -macopt hexkey:$(cat key.hex) \
  | sed 's/^.* //' > sig.hex
cat sig.hex | xxd -r -p | base64 | tr '+/' '-_' | tr -d '=\n' > sig.b64
```

4. Assemble `header.payload.signature` and send it as `Authorization: Bearer`.
5. Burp's JWT Attacker extension automates the same key-confusion attack if you prefer a GUI.

**Root cause and fix.** The verifier trusts the header's `alg` and uses the wrong key type. Pin the algorithm, verify with the correct key and key type, validate `iss` and `aud`, and never expose signing keys in a web directory.

#### Frontend Typosquatting · ★★★★★

**Beginner concept.** A typosquatted package has a name one character away from a popular one. It runs install scripts and ships code to the browser. The challenge asks you to name the imposter.

**Recon and observation.** Read `package.json.bak`, the client bundle and the lockfile for package names. Compare suspicious names against the real packages on npm: spelling, scope, hyphens and version history.

**Step by step.**

1. Extract the dependency list from the forgotten backup.
2. Search npm for each unfamiliar name and compare the repository, maintainers and download counts.
3. Identify the package whose name imitates a legitimate frontend library.
4. Submit the exact package name through the complaint form.

**Root cause and fix.** Dependencies are installed by name without provenance checks. Use a lockfile, verify signatures and maintainers, enable automated dependency review, and block install scripts where possible.

#### Legacy Typosquatting · ★★★★★

**Beginner concept.** The same attack against an older dependency. Legacy packages are less maintained and less scrutinised, which makes the imitation easier to miss.

**Recon and observation.** The backup manifest contains the legacy dependency tree. Look for names that are nearly identical to well-known packages but differ by a hyphen, a plural or a digit.

**Step by step.**

1. Read the legacy dependency list.
2. Compare candidate names with the official packages and their publish dates.
3. Report the exact imposter name via the complaint form.
4. The companion guide names the package for the current release; use it to confirm your identification.

**Root cause and fix.** No software bill of materials and no provenance checks. Generate an SBOM, pin and review transitive dependencies, and remove abandoned packages.

#### Local File Read · ★★★★★

**Beginner concept.** A filename or path is built from user input, so `../` can walk out of the intended directory and read a file the process can access.

**Recon and observation.** The data-erasure flow sends `email` and `securityAnswer` to an endpoint that uses them to locate a record or a file. Capture the request and the response.

**Step by step.**

1. Log in and open *Privacy and Security → Request Data Erasure*.
2. Submit a normal request and inspect the JSON body.
3. Replace the file-derived field with a traversal path targeting `/etc/passwd` (or `C:\Windows\system.ini`), keeping the request valid.
4. Read the response or the error message for the file contents. Do not read further files.

**Root cause and fix.** Path traversal in a read sink. Resolve against a fixed base, canonicalise, reject traversal, and never return file contents in an error.

#### Supply Chain Attack · ★★★★★

**Beginner concept.** A dependency or its maintainer was compromised, so a legitimate name now ships malicious code. The challenge asks you to identify the compromised component.

**Recon and observation.** Start from `package.json.bak` and the lockfile. Check advisories and incident reports for each dependency around the pinned version. Look for packages with a sudden maintainer change or a suspicious release.

**Step by step.**

1. Build the dependency inventory from the backup.
2. Search the package names against public incident databases and GitHub advisories.
3. Identify the component the guide expects for your release.
4. Report it through the complaint form with the package name and version.

**Root cause and fix.** No provenance, no review of updates, no lockfile integrity. Pin versions with hashes, review changelogs and maintainers, use a private registry proxy, and monitor advisories.

#### Unsigned JWT · ★★★★

**Beginner concept.** The JWT header can declare `alg: none`, meaning no signature. A verifier that trusts the header accepts a token anyone can forge.

**Recon and observation.** Log in and decode your token. The header is `{"alg":"HS256","typ":"JWT"}`. The target identity is `jwtn3d@juice-sh.op`.

**Step by step.**

1. Decode the header and payload (base64url, not standard base64).
2. Change `alg` to `none` and `email` to `jwtn3d@juice-sh.op`.
3. Re-encode both parts and append a trailing dot for the empty signature:

```text
base64url(header).base64url(payload).
```

4. Send it as `Authorization: Bearer <token>` and call an authenticated endpoint.

**Root cause and fix.** The verifier accepts the algorithm from the token or skips verification for `none`. Allow-list the algorithm server-side, require a signature, and reject tokens without one.

#### Vulnerable Infrastructure · ★★★★★

**Beginner concept.** The vulnerability is in the platform or middleware, not the application code: an old reverse proxy, a JWT middleware with a known bypass, a container base image with a critical CVE.

**Recon and observation.** Read response headers (`Server`, `X-Powered-By`), the API documentation, `package.json.bak` and any deployment files in `/ftp`. Map versions to advisories.

**Step by step.**

1. Collect version banners and dependency versions.
2. Search the OWASP Dependency-Check/NVD data or GitHub advisories for the component.
3. Identify the infrastructure component the challenge expects, with its version.
4. Submit the finding through the complaint form.

**Root cause and fix.** No inventory, no patch SLA, no hardening baseline. Maintain an SBOM, scan images and dependencies, pin and patch, and remove version banners.

#### Vulnerable Library · ★★★★★

**Beginner concept.** A library with a known CVE is used exactly as the vulnerable version. The proof is a version match plus an advisory.

**Recon and observation.** `package.json.bak` pins `sanitize-html` at `1.4.2`. The advisory GHSA-3j7m-hmh3-9jmp describes the non-recursive sanitisation bypass; it was fixed in `1.4.3`.

**Step by step.**

1. Read the pinned version from the backup.
2. Look up the advisory and confirm the affected range.
3. Submit a complaint containing `sanitize-html` and `1.4.2`.
4. The same finding powers the *Server-side XSS Protection* challenge in Part 4.

**Root cause and fix.** A known-vulnerable dependency is shipped without scanning. Update to a fixed version, add dependency scanning to CI, and keep a patch SLA by severity.

### Security through Obscurity

Obscurity is not a control, but it is a useful signal. A hidden route, an unlinked page or a steganographic file is unreviewed surface. The challenges in this category reward reading the client and looking at the assets.

#### Blockchain Hype · ★★★

**Beginner concept.** A token-sale page exists before its public announcement. The route is in the bundle even though the navigation does not link it.

**Recon and observation.** Search `main.js` for `token`, `sale`, `blockchain` and `wallet`. Follow the route definition.

**Step by step.**

1. Find the token-sale route in the bundle.
2. Navigate to it directly, typically `/#/token-sale`.
3. Read the pre-announcement content; the challenge completes on access.
4. Do not interact with real contracts or wallets.

**Root cause and fix.** Unreleased features are shipped in production bundles. Build environments separately, remove unreleased routes, and treat the client bundle as public.

#### Privacy Policy Inspection · ★★★★

**Beginner concept.** The challenge asks you to prove you read the privacy policy, not to skim it. The proof is a detail that only a reader would find.

**Recon and observation.** Open the privacy policy from the footer. Read it fully, including the sections that look like boilerplate. Follow any link that is styled as text rather than a button.

**Step by step.**

1. Navigate to the privacy policy page.
2. Read the sections on data sharing and retention.
3. Follow the one unusual link or hidden route referenced in the text. The guide documents the exact target for your release.
4. The challenge completes when you reach it, not when you scroll to the bottom.

**Root cause and fix.** This is a teaching challenge, not a vulnerability. The real lesson: privacy text is an attack surface for social engineering and a source of hidden endpoints; review links and claims like code.

#### Steganography · ★★★★

**Beginner concept.** Data can be hidden inside an image's pixels. The photo wall contains one PNG among JPEGs; the hidden file is another image.

**Recon and observation.** Browse the customer feedback carousel and compare file types. `5.png` stands out. Online decoders may fail because the payload uses a specific channel or bit depth.

**Step by step.**

1. Download `5.png` from the photo wall assets.
2. Open it in OpenStego (or `zsteg` on Linux) and extract the hidden data.
3. The extracted image shows the character. Submit the name — `Pickle Rick` — through the complaint form.
4. Do not upload the extracted file anywhere public.

**Root cause and fix.** Uploaded files are served without re-encoding. Strip metadata, re-encode images to a canonical format, and scan uploads. Steganography is also a data-loss channel: employees can hide exports in images.

### Unvalidated Redirects

An open redirect turns your trusted domain into a launchpad for phishing and OAuth token theft. The defence is an allow-list of relative paths or exact hosts — not a substring check.

#### Allowlist Bypass · ★★★★

**Beginner concept.** The redirect endpoint validates the `to` parameter against a list of allowed hosts. A path traversal or a URL parser discrepancy can make the check see one host while the browser navigates to another.

**Recon and observation.** Find the redirect route in `main.js` and try a benign allowed URL. Then try `https://example.com`. Read the rejection and infer the matching rule.

**Step by step.**

1. Confirm the endpoint:

```http
GET /redirect?to=https://owasp.org HTTP/1.1
Host: 127.0.0.1:3000
```

2. Bypass the allow-list with a traversal that stays on the trusted host during validation and escapes on navigation. The guide's working shape chains `..%2F` segments into a second `redirect?to=` parameter.
3. Follow the response's `Location` header; a redirect to your target is the proof.
4. Never use a live phishing page; a harmless example domain is enough.

**Root cause and fix.** String matching instead of exact URL parsing. Parse the URL, allow-list exact schemes and hosts, reject credentials and fragments, and prefer relative paths or an id mapped server-side.

#### Outdated Allowlist · ★★

**Beginner concept.** A deprecated redirect target is still on the allow-list after the campaign ended. The stale entry is the vulnerability.

**Recon and observation.** Search `main.js` for `redirect` and `allowlist`. The old campaign URL and its host are often in the bundle.

**Step by step.**

1. Extract the deprecated allowed URL from the bundle.
2. Call `/redirect?to=<that url>` and follow the redirect.
3. The challenge completes when the redirect is followed.
4. Record why the entry is stale: the campaign ended, the domain changed hands, or the host now serves attacker content.

**Root cause and fix.** Allow-lists are never pruned. Review redirect targets on a schedule, remove expired campaigns, and treat a domain takeover as a live risk.

### Broken Anti-Automation

Anti-automation controls — CAPTCHAs, rate limits, per-user uniqueness — are meant to make bulk actions expensive. They fail when the challenge is client-side, when the limit is per-request rather than per-identity, or when the answer is computable.

#### CAPTCHA Bypass · ★★★

**Beginner concept.** The CAPTCHA is a maths question rendered into the page. The answer is computed in JavaScript, so a script can read the question, compute the answer and submit feedback in a loop.

**Recon and observation.** Submit one feedback and inspect the request. The page contains `<code id="captcha">` with a sum, and the form posts `feedbackCaptcha`. There is no server-side rate limit on the feedback endpoint in the vulnerable build.

**Step by step.**

1. Open the contact page and inspect the DOM around the CAPTCHA.
2. In the browser console, read the question, evaluate it and fill the field:

```js
const q = document.querySelector("#captcha").textContent;
const answer = Function(`return (${q.replace(/[^0-9+*\\-\\/ ]/g, "")})`)();
document.querySelector('[name="feedbackCaptcha"]').value = answer;
```

3. Submit repeatedly. Ten submissions within twenty seconds solves the challenge.
4. Use a short loop and stop; this is a proof, not a load test.

**Root cause and fix.** The CAPTCHA is generated and validated client-side, with no per-account limit. Validate server-side, bind the challenge to a session and a single use, rate-limit by identity and IP, and monitor feedback volume.

#### Extra Language · ★★★★★

**Beginner concept.** A translation file that never made it into production is still deployed. The language code is obscure, but the assets directory is enumerable.

**Recon and observation.** Inspect the language selector and the `main.js` i18n configuration. Look under `/assets/i18n/` for locale files, including ones not offered in the UI.

**Step by step.**

1. List or guess locale files under `/assets/i18n/`.
2. Request the Klingon locale, `tlh_AA.json`, which is the guide's "never made it into production" file.
3. The challenge completes on download. Read it for hidden strings and route names.
4. If the filename differs in your build, read the i18n config in `main.js`.

**Root cause and fix.** Build artefacts include unused translations. Ship only the locales in use, review assets for internal strings, and treat translation files as code.

#### Multiple Likes · ★★★★★★

**Beginner concept.** A like is a write with no uniqueness constraint. If the endpoint does not check whether the user already liked the review, replaying the request increments the count.

**Recon and observation.** Like a review and capture the request. Note the review id and the method. Reload the product page and observe the count.

**Step by step.**

1. Capture one like request.
2. Replay it at least three times as the same user, either in Repeater or with `curl`.
3. The count increases past one, proving the missing uniqueness check.
4. Stop at three; the challenge does not need a flood.

**Root cause and fix.** No unique constraint on `(reviewId, userId)` and no idempotency. Add a database constraint, make the operation idempotent, and rate-limit writes.

#### Reset Morty's Password · ★★★★★★

**Beginner concept.** The security answer is obfuscated leetspeak of a known word. A constrained brute-force script can enumerate the mutations; rate limiting is the only thing that would make it expensive.

**Recon and observation.** Request a reset for `morty@juice-sh.op`; the question asks for his favourite cartoon character. Morty's dog is named Snuffles, also called Snowball. The answer uses leetspeak substitutions.

**Step by step.**

1. Build a word list of `snuffles` and `snowball` mutations using upper/lower case and digit substitutions (`o`→`0`, `i`→`1`, `l`→`1`, `a`→`4`, `s`→`5`).
2. Send reset attempts with the `answer` parameter. The guide's script and the challenge's accepted answer (`5N0wb41L`) confirm the pattern.
3. Stop as soon as the reset succeeds; do not continue the loop.
4. Record the request rate and the absence of a lockout as the finding.

**Root cause and fix.** No rate limit on security-answer attempts and a low-entropy answer space. Rate-limit per account and IP, add exponential backoff, and replace knowledge-based recovery.

### Cryptographic Issues

Cryptography fails in two directions: the wrong primitive (MD5, unsalted hashes, custom encodings) and the wrong use (a signature that is not verified, a token that never expires). This category is about recognising both.

#### Forged Coupon · ★★★★★★

**Beginner concept.** Coupon codes are generated with Z85 encoding, not a signature. If you know the format and the discount is encoded in the last characters, you can mint your own 80%+ coupon.

**Recon and observation.** Read the forgotten sales backup from Part 3. The codes share a suffix pattern; the last characters encode the discount. `package.json.bak` lists `z85` as a dependency.

**Step by step.**

1. Study the pattern in `coupons_2013.adoc.bak`.
2. Install a Z85 tool (`npm i -g z85-cli` or use a library) and encode a coupon payload with an 80%+ discount.
3. Apply the code at checkout and confirm the discount.
4. Do not publish a working code for a public deployment.

**Root cause and fix.** A custom encoding is used where a signature or server-side lookup is required. Issue coupons from a signed, single-use store; validate them server-side; never encode entitlement in a client-readable string.

#### Imaginary Challenge · ★★★★

**Beginner concept.** A challenge definition exists in the code but is not reachable through the normal score board. Code analysis is the intended route.

**Recon and observation.** Read `data/static/challenges.yml` in the source, or search the client bundle for challenge names. Look for a definition without a UI path or with a disabled flag.

**Step by step.**

1. Compare the score board's challenge list with the definitions in the source.
2. Find the definition that is not reachable or is marked as imaginary.
3. Trigger its key through the challenge-completion endpoint or the documented interaction.
4. The guide documents the current release's exact key; treat this as an exercise in reading the source, not guessing.

**Root cause and fix.** Dead challenge definitions are harmless in a lab, but unreachable code and stale feature flags are real maintenance risks. Remove dead definitions and keep the challenge registry generated from one source.

#### Nested Easter Egg · ★★★★★

**Beginner concept.** A hidden message is encoded in layers — Base64 inside Base64, or a string split across files. Decoding is mechanical once you find the first layer.

**Recon and observation.** Search `main.js` for long Base64-looking strings and comments. Check the About page and the photo wall assets. The guide's hint points at a nested encoding.

**Step by step.**

1. Extract the candidate string.
2. Decode it, inspect the result, and decode again if it is still printable Base64.
3. Follow the decoded instruction to the hidden route or value.
4. Record each layer; the nesting is the lesson.

**Root cause and fix.** Obscurity is not security. Secrets in the client are public; remove them and use server-side configuration.

#### Premium Paywall · ★★★★★★

**Beginner concept.** Premium content is gated by a client-side flag or a token claim. If the server trusts a `deluxeToken` from the client, the paywall is decorative.

**Recon and observation.** Open the premium challenge page and inspect the request that decides access. Compare your token's claims with a deluxe user's. Find the `deluxeToken` field in the user object.

**Step by step.**

1. Capture the premium access request and its response.
2. Add or change the deluxe entitlement in the token or request body.
3. If the server accepts it, the content loads.
4. Use the seeded deluxe token only in the lab; never forge a real payment entitlement.

**Root cause and fix.** Entitlement is checked in the client or trusted from a request field. Verify entitlement server-side against a purchase record, sign the entitlement, and expire it.

#### Weird Crypto · ★★★

**Beginner concept.** The application uses a primitive it should not: unsalted MD5 for passwords, a custom encoding for coupons, or a hashing library misused for signatures.

**Recon and observation.** Harvest password hashes via SQL injection and identify the algorithm (MD5, 32 hex characters, no salt). Read the coupon implementation and the dependency list. Compare with current guidance.

**Step by step.**

1. Identify at least two weak uses: MD5 password hashing and Z85 coupon encoding are the documented examples.
2. Submit a complaint naming the algorithm or library and why it is inappropriate.
3. The challenge accepts a specific set of strings; the guide lists them for your release.
4. Do not include real hashes in the complaint.

**Root cause and fix.** Passwords need a memory-hard, salted KDF (Argon2id, scrypt or bcrypt). Integrity needs a signature, not an encoding. Inventory crypto, forbid custom schemes, and rotate secrets after the fix.

### Observability Failures

Logs and metrics are part of the attack surface. An access log records URLs, and URLs contain tokens and passwords. A metrics endpoint reveals internal service names. A SIEM signature file describes exactly what the defenders detect.

#### Access Log · ★★★★

**Beginner concept.** Web servers write access logs. If the log directory is served by the application, anyone can read the requests — including the ones that contain credentials.

**Recon and observation.** The support team's log directory is a likely path. Enumerate `/support/logs/` and look for `access.log` files. Directory listing may be enabled.

**Step by step.**

1. Request the log directory and list the files.
2. Download an access log file.
3. Read the request lines: paths, status codes, user agents and query strings.
4. The challenge completes on access. Treat any credential in a URL as compromised.

**Root cause and fix.** Logs are stored under the web root or served by a static handler. Keep logs outside the document root, restrict access to operators, redact query strings, and ship them to a central store.

#### Exposed Metrics · ★

**Beginner concept.** Prometheus metrics are meant to be scraped by monitoring, not read by the public. An open `/metrics` endpoint reveals request counts, versions and internal labels.

**Recon and observation.** Try `http://127.0.0.1:3000/metrics`. The response is plain text in the Prometheus exposition format.

**Step by step.**

1. Request `/metrics`.
2. Read the metric names and labels; note the process and version information.
3. The challenge completes on access.
4. Do not scrape or store the data beyond the proof.

**Root cause and fix.** The metrics endpoint is exposed without network restrictions. Bind it to an internal interface, require authentication or mTLS, and never expose it through the public ingress.

#### Leaked Access Logs · ★★★★★

**Beginner concept.** A leaked access log contains a password because a password was sent in a URL. The log is public, so the credential is public. The challenge asks you to find the account it belongs to.

**Recon and observation.** Read the access log from the previous challenge. Look for a `change-password` request with `new` and `repeat` parameters. The password is URL-encoded.

**Step by step.**

1. Find the logged request containing the password.
2. URL-decode it. The guide's value decodes to `0Y8rMnww$*9VFYE§59-!Fg1L6t&6lB`.
3. Identify the owner by spraying the password against known emails or by matching an MD5 hash from the user dump. The account is `J12934@juice-sh.op`.
4. Log in to solve the challenge. Do not reuse the password anywhere.

**Root cause and fix.** Passwords in URLs are logged by every proxy and server. Use POST bodies over TLS, redact secrets in logs, and rotate any credential that appears in a log.

#### Misplaced Signature File · ★★★★

**Beginner concept.** A SIEM or IDS signature file describes the detections in place. If it is downloadable, an attacker can read exactly which behaviours are monitored and which are not.

**Recon and observation.** Enumerate `/ftp`, `/support` and `/assets` for `.sig`, `.rules`, `.yml` and `.yaml` files. The name often includes `siem`, `signature` or `detection`.

**Step by step.**

1. Find the signature file.
2. Download it and read the rules.
3. The challenge completes on access. Note which challenge behaviours are detected; that gap is the useful finding.
4. Do not modify the file.

**Root cause and fix.** Detection content is stored in the web root. Keep it in the SIEM, restrict access, and assume an attacker who can read your rules will evade them.

### Miscellaneous

#### Mass Dispel · ★★

**Beginner concept.** The application shows a notification for each solved challenge. "Mass Dispel" is about dismissing many notifications at once, a small UI abuse with no security impact.

**Recon and observation.** Solve two or three easy challenges and watch the notification stack. Look for a "dismiss all" control or a bulk action in the notification component.

**Step by step.**

1. Solve several challenges quickly (Score Board, Privacy Policy, Exposed Metrics).
2. Open the notification tray.
3. Use the bulk dismiss control, or click each notification's close button in rapid succession.
4. The challenge completes when the stack is cleared.

**Root cause and fix.** Not a vulnerability. The lesson is that bulk UI actions should be intentional and reversible, and that notification state is often client-side.

#### Privacy Policy · ★★

**Beginner concept.** The privacy policy is a page, not a challenge. Reading it is the task.

**Recon and observation.** The footer links to the privacy policy. Open it and read the sections on data collection and sharing.

**Step by step.**

1. Open the privacy policy from the footer.
2. Read the page, including the parts that look like legal boilerplate.
3. The challenge completes on the page view.
4. Note any claim that contradicts observed behaviour; that gap is a real finding in an audit.

**Root cause and fix.** No vulnerability. Privacy text should match actual data flows; test the claim against the network traffic.

#### Score Board · ★

**Beginner concept.** The score board is the challenge tracker. Opening it is the first challenge.

**Recon and observation.** The route is `/#/score-board`; the navigation may also link it. The bundle contains the route definition.

**Step by step.**

1. Navigate to `http://127.0.0.1:3000/#/score-board`.
2. The challenge completes and the board lists every category.
3. Use it to plan the rest of the series.

**Root cause and fix.** No vulnerability. In a real application, an internal tracking page should not be exposed to customers.

#### Security Advisory · ★★★★

**Beginner concept.** A security advisory describes a vulnerable component and its fixed version. The challenge asks you to report the advisory to the shop.

**Recon and observation.** Identify the vulnerable library from `package.json.bak` (Part 5) and find its advisory. The `sanitize-html` advisory GHSA-3j7m-hmh3-9jmp is the documented example.

**Step by step.**

1. Match the pinned version to an advisory.
2. Submit a complaint that names the advisory and the component.
3. Include the fixed version so the report is actionable.
4. Do not paste exploit code into the complaint.

**Root cause and fix.** No vulnerability-management process. Subscribe to advisories, scan dependencies, and track remediation to a fixed version.

#### Security Policy · ★★

**Beginner concept.** A `security.txt` file tells researchers how to report a vulnerability. Finding it is the challenge.

**Recon and observation.** The standard location is `/.well-known/security.txt`.

**Step by step.**

1. Request `http://127.0.0.1:3000/.well-known/security.txt`.
2. Read the contact, disclosure policy and expiry.
3. The challenge completes on access.
4. In a real assessment, compare the policy with the programme's actual scope.

**Root cause and fix.** No vulnerability. A missing or stale `security.txt` is a process finding: publish one, keep it current, and route reports to a monitored channel.

#### Wallet Depletion · ★★★★

**Beginner concept.** A smart contract that sends funds before updating its balance is vulnerable to reentrancy. The recipient's fallback function calls back into the contract and drains it.

**Recon and observation.** Open the Web3 sandbox and read the contract source. Look for an external call before a state update. Identify the withdraw or transfer function.

**Step by step.**

1. Deploy the provided contract in the local sandbox.
2. Create an attacker contract whose fallback calls `withdraw()` again.
3. Fund the target, call `withdraw()`, and observe the repeated withdrawals.
4. The challenge completes when the balance is drained. Use a local chain only.

**Root cause and fix.** State is updated after an external call. Follow checks-effects-interactions, use a reentrancy guard, and prefer pull-payments. Test with invariant and fuzzing tools.

### Parts III–V and the appendix

#### Part III — Getting involved

The companion guide's third part is about contributing to Juice Shop itself. The codebase is approachable:

| Area | Where to look | What to learn |
| --- | --- | --- |
| Frontend | `frontend/src/app/` (Angular) | routes, components, client-side validation |
| API | `routes/`, `models/`, `lib/` | Express handlers, Sequelize models, challenge hooks |
| Challenge data | `data/static/challenges.yml` | names, categories, hints, difficulty, mitigation links |
| Translations | `frontend/src/assets/i18n/` | locale files and missing keys |
| Tests | `test/`, `cypress/` | API and end-to-end coverage |

Contributions range from documentation and translations to new challenges and fixes. The guide's advice is ordinary open-source hygiene: read `CONTRIBUTING.md`, open an issue before a large change, keep pull requests focused, run the linters and tests, and do not include real personal data in a challenge.

For a security learner, the most valuable contribution is often a *fix* to an existing challenge's mitigation link or an explanatory note — it forces you to understand the root cause well enough to teach it.

#### Part IV — Multi-user, CTF and teams

The CTF extension turns the shop into a competition target. The concepts worth knowing:

- **Multi-user mode** separates progress per account and is required for team play.
- **CTF flags** replace "challenge solved" with a flag code, so the score board is not the answer key.
- **Team mode** shares progress across members and needs a stable server and database.
- **Reset and restore** matter more in a competition than in solo study; snapshot the database before the event.
- **Scoring and monitoring** should be tested before participants arrive: registration, login, flag submission, score board and reset.

The guide's operational advice is unglamorous and correct: pin the image version, use a persistent database, put the app behind TLS, publish the rules, and have a reset procedure.

#### Part V — Troubleshooting

Most Juice Shop problems are environmental:

| Symptom | Likely cause | Check |
| --- | --- | --- |
| Port 3000 already in use | another container or dev server | `docker ps`, `ss -ltnp` |
| Score board empty after restart | in-memory data reset | volume mount, `docker compose down -v` |
| Challenge does not register | solved in a different session/profile | browser profile, continue code |
| `403` on every write | CORS or SameSite cookie mismatch | `CLIENT_ORIGIN`, `COOKIE_SAME_SITE` |
| SQL error page instead of JSON | malformed payload or wrong column count | read the error, count columns |
| NoSQL payload kills the app | known Docker limitation | use a VM or skip the challenge |
| `permission denied` on Docker | user not in the docker group | `docker context`, rootless setup |

Read the container logs first: `docker compose logs -f juice-shop`. The first error is the useful one.

#### The appendix — hints and solutions, used responsibly

The guide ends with a hint per challenge and a full solution appendix. Both are useful; neither should be the first thing you open.

A working sequence:

1. **Read the challenge description and the category.** Write one sentence predicting the boundary.
2. **Do the recon.** Use the app, read the request, search the bundle, enumerate `/ftp`.
3. **Take one hint.** Hints are graduated: the first points at a feature, the last at the payload.
4. **Set a time box.** Twenty minutes without progress is a signal to take the next hint, not a moral failure.
5. **Read the solution only after you have a hypothesis.** Compare your hypothesis with the guide's; the difference is the lesson.
6. **Reproduce from a clean state.** If you cannot repeat it without the solution open, you have not learned it yet.
7. **Write the fix before moving on.** One sentence of root cause and one of remediation.

On cheat detection: the project and the companion guide discuss anti-cheat mechanics for competitions — monitoring solve times, flag sharing, automated submissions and impossible progress. The purpose is not to police solo learners. It is to keep a shared score board meaningful. If you are studying alone, the only person you can cheat is yourself: a solved challenge you cannot explain is a green tick with no skill behind it.

> [!TIP]
> The series ends here. Return to [Part 1](/writeups/owasp-juice-shop/owasp-juice-shop-part-1-lab-and-architecture) for the lab checklist, or open the score board and pick a category you have not touched. The most useful next step is to take one finding from this series and write the failing test that would have caught it.

## Master — Advanced edge cases, chaining and defense

Mastery is about connecting small weaknesses. A leaked key may sign coupons; predictable reset tokens may allow takeover; an open redirect may complete an OAuth flow. For deserialization, identify the exact library and format before attempting payloads, and never run untrusted payloads outside a lab. For components, map version to advisory and confirm reachability. For crypto, understand the difference between encoding, hashing and encryption: base64 hides nothing, MD5 is not a password hash, and hard-coded keys are public in client code. Fixes include safe serializers, dependency updates, server-side redirect allow-lists, CSPRNG tokens and log redaction.

### Defense and remediation

- Avoid native deserialization of untrusted data; use JSON with schema validation and safe parsers.
- Track components with a software bill of materials, patch known flaws and remove unused libraries.
- Use server-side allow-lists for redirects, CSPRNG tokens, protected secrets and redacted logs.

### Common beginner mistakes

- Trying random deserialization payloads without identifying the library or format.
- Believing client-side code or minification hides a key.
- Reporting an open redirect alone without showing a realistic attack path.
- Testing brute-force protections on production instead of the local lab.

### References

- Pwning OWASP Juice Shop — [companion guide](https://pwning.owasp-juice.shop/companion-guide/latest/index.html)
- Juice Shop challenge registry — [`challenges.yml`](https://github.com/juice-shop/juice-shop/blob/master/data/static/challenges.yml)
- OWASP Top 10 — [2021](https://owasp.org/Top10/)
- OWASP ASVS — [verification standard](https://owasp.org/www-project-application-security-verification-standard/)
- OWASP Cheat Sheet Series — [per-control guidance](https://cheatsheetseries.owasp.org/)
- PortSwigger Web Security Academy — [JWT and access-control labs](https://portswigger.net/web-security)
