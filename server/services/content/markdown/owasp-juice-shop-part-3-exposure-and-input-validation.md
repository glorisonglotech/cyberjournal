> [!NOTE]
> Part 3 of five. Part 2 covered injection and authentication. This part covers the data that leaks when nothing is injected — forgotten files, verbose responses and metadata — then XXE and the twelve input-validation challenges.

## Know — Foundations and terminology

This part covers sensitive data exposure, XML external entities (XXE), file uploads and input validation challenges. The common theme is forgotten files and unvalidated input. Forgotten backups, logs, metrics and source maps can leak credentials and internal paths. XXE abuses XML parsers that resolve external entities. Upload and input validation challenges show how file type checks, size limits and server-side validation can be bypassed.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Sensitive data exposure** | Accidental disclosure of private data through backups, logs, APIs, metadata or error messages. |
| **XXE** | XML External Entity injection: an XML parser resolves attacker-defined external entities, reading local files or making requests. |
| **Mass assignment** | The server accepts extra JSON fields and saves them, such as changing a role or price. |
| **File type validation** | Checks on extension, MIME type or magic bytes; each can be bypassed if it is the only control. |
| **Path traversal** | Using ../ sequences to escape an intended directory. |
| **OSINT in a lab** | Finding data exposed by the app outside the app itself, such as public files or metadata. |

### Sensitive data exposure

Exposure is not always a breach. Most of the data in this category is served by a feature that was never asked to be careful: a static file directory, an API response that returns the whole row, a client bundle that carries a test credential, a photo that carries GPS coordinates.

The audit question is simple: **does this caller need this field, for this action, right now?** If not, it is exposure.

![Four exposure surfaces: forgotten files, client bundle, API responses and file metadata](/diagrams/juice-shop-exposure-surfaces.svg "Figure 7 — Data leaks from four places in Juice Shop. Only one of them is a database breach; the rest are design and packaging mistakes.")

#### Confidential Document · ★

**Beginner concept.** A file that was meant to be internal is sitting in the public web root. Directory listing or a known filename is enough.

**Recon and observation.** The `/ftp` directory is a deliberate "forgotten files" folder. Try `http://127.0.0.1:3000/ftp/` and read the listing. The About page and legal pages also link to files.

**Step by step.**

1. Open `/ftp/` and list the files.
2. Download `acquisitions.md`.
3. Read it. The challenge completes on access; the content is a fictional merger memo, not real data.

**Root cause and fix.** Internal documents are stored under the application's static root. Keep them out of the deployable artefact, deny directory listing, and require authorisation for anything that is not a public asset.

#### Email Leak · ★★★★★

**Beginner concept.** Cross-origin data theft happens when an API returns user data to any origin and allows credentials. The browser's same-origin policy is the defence; permissive CORS removes it.

**Recon and observation.** Authenticated endpoints are the candidates. Check the response headers on `/rest/user/authentication-details` and similar routes:

```bash
curl -i -H 'Origin: https://attacker.example' \
  http://127.0.0.1:3000/rest/user/authentication-details
```

Look for `Access-Control-Allow-Origin` reflecting the supplied origin together with `Access-Control-Allow-Credentials: true`.

**Step by step.**

1. Create a page on a different origin (a second local port is enough) that fetches the endpoint with `credentials: "include"`.
2. If the response is readable, the page can extract email addresses and other fields for the logged-in user's session.
3. The challenge expects you to demonstrate the leak, not to exfiltrate to a real server. Log the first field and stop.
4. Record the exact request and response headers as evidence.

**Root cause and fix.** CORS is configured to reflect arbitrary origins with credentials, or the endpoint returns more than the caller needs. Use an explicit allow-list, never reflect the `Origin` header, and avoid credentialed cross-origin access entirely.

#### Exposed Credentials · ★★

**Beginner concept.** A developer left a working test account's credentials in client-side code. Minification is not secrecy.

**Recon and observation.** Open DevTools → Sources, search `main.js` for `testing`, `password`, `login` and `@juice-sh.op`. Search the source for comments and strings. The companion guide describes a testing account that is unused by the UI but still valid in the database.

**Step by step.**

1. Extract the email and password pair from the bundle.
2. Log in at `/#/login`.
3. If the pair does not work, check whether the challenge expects a different seeded release; the value is version-specific.
4. Note the file and line where it was found.

**Root cause and fix.** Secrets shipped to the browser are public. Remove test accounts from production data, never embed credentials in client code, rotate any secret that has been shipped, and add a build-time secret scan.

#### Forgotten Developer Backup · ★★★★

**Beginner concept.** `package.json.bak` is a copy of the dependency manifest. It reveals exact library versions, which is the first step in exploiting a known vulnerable component.

**Recon and observation.** List `/ftp/`. The file exists but a filter blocks `.bak` downloads. The filter checks the extension in the URL, so encoding the null byte can make it see an allowed extension while the filesystem sees the real name.

**Step by step.**

1. Try the direct path and confirm the rejection:

```http
GET /ftp/package.json.bak HTTP/1.1
Host: 127.0.0.1:3000
```

2. Request it with a double-encoded null byte and an allowed suffix:

```http
GET /ftp/package.json.bak%2500.md HTTP/1.1
Host: 127.0.0.1:3000
```

3. Download the file and read the dependency list. Save it; Part 5 uses it for the vulnerable-component challenges.

**Root cause and fix.** A blocklist on the URL's extension is not an access control, and backups do not belong in the web root. Remove the files, serve uploads from object storage, and allow-list file types by content, not by name.

#### Forgotten Sales Backup · ★★★★

**Beginner concept.** The same bypass, a different file. The sales backup contains old coupon codes and reveals the format used to generate new ones.

**Recon and observation.** `/ftp/coupons_2013.adoc.bak` is listed or guessable. The blocklist applies to `.bak` as well.

**Step by step.**

1. Request the file with the null-byte suffix:

```http
GET /ftp/coupons_2013.adoc.bak%2500.md HTTP/1.1
Host: 127.0.0.1:3000
```

2. Read the coupon list. Notice the shared suffix pattern; Part 5 uses it for *Forged Coupon*.

**Root cause and fix.** As above. Blocking a file extension is not authorisation, and historical coupons should not be downloadable at all.

#### GDPR Data Theft · ★★★★

**Beginner concept.** The data-export feature matches users by an obfuscated email. If the obfuscation is not unique, two different addresses can map to the same export.

**Recon and observation.** Request a data export for your own account and read the response. The email is displayed or stored with characters replaced by `*`. Determine the exact rule by comparing your input with the stored value.

**Step by step.**

1. Register a new account whose email collides with the administrator's under that obfuscation. The classic example is `edmin@juice-sh.op` against `admin@juice-sh.op`.
2. Log in as the new user and request a data export at `/#/privacy-security/data-export`.
3. The export contains the other account's data, proving the match is not unique.
4. Do not publish the exported personal data; the collision is the finding.

**Root cause and fix.** Records are selected by a lossy derived value instead of a primary key. Match on the authenticated user's id, and treat email as an attribute, not an identifier.

#### Leaked API Key · ★★★★★

**Beginner concept.** A third-party API key embedded in the frontend is usable by anyone who reads the bundle. The challenge asks you to report it through the complaint form, naming the exact key.

**Recon and observation.** Search the loaded JavaScript and HTML for key-shaped strings: `apiKey`, `key=`, `AIza`, `pk_`, `sk_`. Also check `/ftp` for configuration backups.

**Step by step.**

1. Locate the key in the bundle or a forgotten file.
2. Confirm it is live only if the challenge's third-party service permits a harmless validation; otherwise treat it as a string finding.
3. Submit a complaint that names the exact key and where it was found.
4. Do not use the key against the third-party service beyond what the lab requires.

**Root cause and fix.** Server-side secrets are shipped to the client. Proxy third-party calls through the backend, restrict keys by referrer and scope, rotate exposed keys, and scan build output for secret patterns.

#### Leaked Unsafe Product · ★★★★

**Beginner concept.** A product removed for safety is still in the database. Reading logically deleted rows reveals the warning text and the dangerous ingredients.

**Recon and observation.** Use the search injection `'))--` from Part 2 to include deleted products. Look for a product whose description says it was removed for safety. The companion guide names it *Rippertuer Special Juice*; the deleted Christmas offer is nearby.

**Step by step.**

1. Request the deleted catalogue:

```http
GET /rest/products/search?q='))-- HTTP/1.1
Host: 127.0.0.1:3000
```

2. Find the unsafe product and read its description.
3. Submit a complaint naming the product and the dangerous ingredients.
4. Record the product id and the exact warning text.

**Root cause and fix.** Deleted rows are returned by a public search endpoint, and the removal process leaves the record intact without a separate moderation state. Filter on availability in public queries, and store safety removals in a non-public table.

#### Login Amy · ★★★★

**Beginner concept.** Password padding adds a long, predictable suffix to a short password. It looks strong to a length check and is trivial to reproduce once you know the pattern.

**Recon and observation.** The challenge description quotes "93.83 billion trillion trillion centuries" and "One Important Final Note" — both lead to GRC's password haystack page. The example password is `D0g` followed by 21 dots. Amy used her husband's name, Kif, written as `K1f`, with the same padding.

**Step by step.**

1. Log in with `amy@juice-sh.op`.
2. Use `K1f` followed by 21 dots — the same number of dots as the GRC example.
3. If the login fails, count the dots from the source example rather than copying a rendered string; a single missing dot changes the password.

**Root cause and fix.** A predictable suffix defeats length-based strength checks. Use a password manager-friendly length policy, block known patterns, and check against breach corpora rather than composition rules.

#### Login Cloud Admin · ★★★★

**Beginner concept.** A forged JWT can impersonate a user whose email you know if the server accepts an unsigned token or a key-confusion signature. The "cloud admin" is another seeded identity.

**Recon and observation.** Find the email in the admin user list, in the SQL injection output, or in `main.js`. Decode your own token at `jwt.io` or with `base64url` and note the header, payload and signature. Part 5 covers *Unsigned JWT* and *Forged Signed JWT* in detail.

**Step by step.**

1. Identify the cloud admin's email from the user list.
2. Change your token's `email` claim to that address.
3. Try `alg: none` first, then the RSA public-key confusion from Part 5 if the server rejects it.
4. Send the token in `Authorization: Bearer` and call an authenticated endpoint.
5. The companion guide marks this challenge as work in progress; the exact claim name may change between releases.

**Root cause and fix.** The verifier trusts the algorithm in the token header, or does not verify at all. Pin the algorithm, verify the signature with the correct key, validate issuer and audience, and never derive identity from an unverified claim.

#### Login MC SafeSearch · ★★★

**Beginner concept.** A password can leak through a person's public creative output. OSINT is a legitimate part of authentication testing when the target is fictional and the lab is yours.

**Recon and observation.** Search for "MC SafeSearch". The music video *Protect Ya' Passwordz* explains that his dog is Mr. Noodles and that he replaced some vowels with zeroes.

**Step by step.**

1. Log in with `mc.safesearch@juice-sh.op`.
2. Use `Mr. N00dles` as the password.
3. The capitalisation and the two zeroes matter.

**Root cause and fix.** A public anecdote is treated as a credential. Enforce breached-password checks and MFA, and never rely on obscurity for account recovery.

#### Meta Geo Stalking · ★★★★

**Beginner concept.** Photos carry EXIF metadata, including GPS coordinates. Uploading a photo can disclose where it was taken, which can answer a security question.

**Recon and observation.** The photo wall contains user uploads. Download the relevant image (John's, in the companion guide) and inspect it with `exiftool`. The GPS coordinates resolve to a named forest.

**Step by step.**

1. Download the image from the photo wall.
2. Run:

```bash
exiftool image.jpg | grep -i -E 'gps|location'
```

3. Convert the coordinates to a place name with a mapping tool.
4. Request a password reset for `john@juice-sh.op` and answer `Daniel Boone National Forest`.

**Root cause and fix.** Uploaded images are served with metadata intact, and a location is accepted as an identity proof. Strip EXIF on upload, and stop using location facts as recovery secrets.

#### NFT Takeover · ★★★★

**Beginner concept.** Web3 assets are owned by whoever can sign for the wallet. A marketplace that authorises transfers from a client-supplied address, rather than the authenticated wallet, lets an attacker take an NFT.

**Recon and observation.** Juice Shop's Web3 challenges use a local blockchain sandbox. Find the wallet and NFT routes in `main.js`, then inspect the contract calls and the API requests that record ownership. Note which address the server trusts.

**Step by step.**

1. Open the NFT or wallet page and capture the requests.
2. Compare the wallet address in your session with the address sent in the transfer request.
3. Replace the sender or owner address with the victim's and submit the transfer.
4. Confirm the NFT moves in the UI. Use a local chain only; never test a real wallet.

**Root cause and fix.** Ownership is checked against a request field instead of the authenticated signer. Verify signatures server-side, bind the wallet to the user at login, and check the on-chain owner before every transfer.

#### Password Hash Leak · ★★★★

**Beginner concept.** An API that returns a user object may include the password hash if the model serialises every column. The UI never shows it; the JSON does.

**Recon and observation.** Log in and request your own user record. The admin list masks hashes with `*`, so look for a different endpoint that returns the raw row — `/api/Users/{id}` is the usual candidate.

**Step by step.**

1. Read your user id from the JWT or the profile response.
2. Request your own record:

```http
GET /api/Users/24 HTTP/1.1
Host: 127.0.0.1:3000
Authorization: Bearer <your token>
```

3. The response contains the hash. Confirm it is your account and stop.
4. A hash is not a password; do not present a cracked hash as the finding unless cracking is in scope.

**Root cause and fix.** The model serialises sensitive columns. Use a response allow-list or `select: false` on the password field, and never return hashes to any client.

#### Reset Uvogin's Password · ★★★★★

**Beginner concept.** A deleted social-media post can survive in a web archive. The reset question asks for a favourite film, and the answer was once public.

**Recon and observation.** Request a reset for `uvogin@juice-sh.op`. Use a username search tool to find the alias, then check archived versions of the profile for deleted posts.

**Step by step.**

1. Request the reset and read the security question.
2. Find the archived post referencing the film.
3. Submit `Silence of the Lambs`, set a new password and log in.
4. Cite the archive URL in your notes, not the person's live profile.

**Root cause and fix.** Knowledge-based recovery depends on data that cannot be revoked. Use expiring tokens and a verified channel; treat archived personal data as public when threat-modelling recovery.

#### Retrieve Blueprint · ★★★★

**Beginner concept.** A product's manufacturing blueprint is a business asset. It was uploaded to the same forgotten file directory as the backups.

**Recon and observation.** Enumerate `/ftp/` and look for a 3D model or blueprint file, typically an `.stl` for the 3D-printed logo product. The product page may link to an image path that hints at the file name.

**Step by step.**

1. List `/ftp/` and identify the blueprint/STL file.
2. Download it. If a filter blocks it, use the null-byte suffix from the backup challenges.
3. The challenge completes on download.
4. Do not redistribute the asset.

**Root cause and fix.** Business assets are stored in a public directory. Move them to authenticated object storage and remove them from the deployable artefact.

#### Visual Geo Stalking · ★★★★

**Beginner concept.** You do not need EXIF if the photo contains a landmark. A company logo in a window can identify a workplace, which can answer a security question.

**Recon and observation.** Find Emma's photo on the photo wall (the account name is stylised). Zoom into the image. A logo in a window reads `ITsec`.

**Step by step.**

1. Open the photo and zoom.
2. Request a reset for `emma@juice-sh.op`.
3. Submit `ITsec` as the answer, set a new password and log in.

**Root cause and fix.** Visual metadata is still metadata. Strip or review uploads, avoid using workplace facts as recovery secrets, and use a verified recovery channel.

## Understand — How it works under the hood

Exposure often comes from treating obscurity as access control: a file in a public folder is reachable by URL even if nothing links to it. XML parsers may allow DOCTYPE and external entities by default; then an entity can point to file:///etc/passwd or an internal URL. Upload features may trust the browser's Content-Type or only check the extension; the file then lands somewhere it can be served or processed. Input validation failures let users submit negative quantities, huge values, HTML in unexpected fields or forged reviews that the UI would never send.

### How it works, step by step

1. **Look for forgotten data.** Check public folders, backups, logs, FTP-like paths, source maps and API responses.
2. **Test XML parsers.** Send XML to endpoints that accept it or convert formats; define an external entity to a collaborator or local file in the lab.
3. **Test uploads.** Change extension, MIME and content separately; check where files are stored and served.
4. **Tamper with fields.** Send negative numbers, extra object fields, unknown coupons and invalid review data.
5. **Assess exposure.** Record the leaked data type and the root cause without spreading real personal data.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### XML External Entities (XXE)

XXE abuses an XML parser that resolves external entities. If the parser allows a `SYSTEM` identifier, the document can read local files or make the server fetch a URL. Juice Shop exposes the parser through the deprecated B2B XML import reachable from the complaint flow.

#### XXE Data Access · ★★★★

**Beginner concept.** An XML document can define an entity whose value is a file path. When the parser expands `&xxe;`, it inserts the file's contents into the parsed document.

**Recon and observation.** First solve *Deprecated Interface* (Part 4): the B2B endpoint accepts XML but is no longer used by the UI. The complaint form's file upload is the delivery mechanism in the guide's solution. Watch the JavaScript console and the response for parser output.

**Step by step.**

1. Create `xxe.xml`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE foo [
  <!ELEMENT foo ANY >
  <!ENTITY xxe SYSTEM "file:///etc/passwd" >
]>
<trades>
  <metadata>
    <name>Apple Juice</name>
    <trader>
      <foo>&xxe;</foo>
      <name>B. Kimminich</name>
    </trader>
    <units>1500</units>
    <price>106</price>
  </metadata>
</trades>
```

2. Upload it through the complaint dialog (or POST it to the deprecated B2B endpoint with `Content-Type: application/xml`).
3. Read the error or response; the expanded entity contains `/etc/passwd`. On Windows, target `C:/Windows/system.ini`.
4. Do not exfiltrate further files.

**Root cause and fix.** The XML parser resolves external entities and has network/file access. Disable DTDs and external entities, use a hardened parser configuration, run the parser with least privilege, and retire the deprecated endpoint.

#### XXE DoS · ★★★★★

**Beginner concept.** An entity can point at an endless file or expand exponentially. The parser consumes CPU and memory until the request times out.

**Recon and observation.** Same delivery path as XXE Data Access. The guide uses `/dev/random` on Linux; on Windows, a quadratic blowup is the portable alternative.

**Step by step.**

1. Create a document with an endless external entity:

```xml
<?xml version="1.0"?>
<!DOCTYPE foo [
  <!ENTITY xxe SYSTEM "file:///dev/random">
]>
<foo>&xxe;</foo>
```

2. Upload it once through the complaint form.
3. The server times out after roughly two seconds and the challenge completes.
4. Do not retry in a loop; the timeout is there to protect the instance.

**Root cause and fix.** Entity expansion is unbounded. Disable external entities and DTDs, cap entity expansion, set parser timeouts and memory limits, and reject XML where JSON would do.

### Improper Input Validation

Validation is not a single check at the edge. It is a set of decisions about type, range, format, ownership and state — made at the point where the value is used. Juice Shop's challenges here each remove one of those decisions.

#### Admin Registration · ★★

**Beginner concept.** The registration endpoint accepts a `role` field from the client and writes it to the database. Mass assignment turns a customer signup into an administrator signup.

**Recon and observation.** Register normally and inspect `POST /api/Users`. The UI sends email and password. Try adding fields the UI does not send — `role`, `isActive`, `deluxeToken`.

**Step by step.**

1. Send:

```json
{"email":"admin","password":"admin","role":"admin"}
```

to `POST /api/Users` with `Content-Type: application/json`.
2. Log in with `admin` / `admin` and confirm the admin section is reachable.
3. If the endpoint rejects the short values, use a valid email format; the role is the key.

**Root cause and fix.** The handler passes the request body into the model. Allow-list writable fields, force `role: "customer"` on public registration, and validate server-side. Never bind a request body directly to a model with privileged fields.

#### Deluxe Fraud · ★★★

**Beginner concept.** The deluxe-membership endpoint trusts a `paymentMode` value from the client. If "deluxe" is accepted as a payment mode, the upgrade is granted without a payment.

**Recon and observation.** Open the deluxe membership page, start a purchase, and inspect the request. Note the payment mode values the UI offers.

**Step by step.**

1. Send the membership request with the payment mode changed:

```http
POST /rest/deluxe-membership HTTP/1.1
Host: 127.0.0.1:3000
Authorization: Bearer <token>
Content-Type: application/json

{"paymentMode":"deluxe"}
```

2. Reload the profile; the deluxe status is active.
3. Do not attempt this against a real payment provider.

**Root cause and fix.** The server trusts the client's claim that payment happened. Verify payment with the provider, use a server-side allow-list of payment methods, and make entitlement changes idempotent and auditable.

#### Empty User Registration · ★★★

**Beginner concept.** Validation happens in the Angular form, not in the API. Sending an empty email and password directly to the endpoint creates an account the UI would never allow.

**Recon and observation.** The registration form disables submit until fields are filled. The API is a separate boundary.

**Step by step.**

1. Send:

```json
{"email":"","password":""}
```

to `POST /api/Users`.
2. If the API returns a user, log in with the empty pair through the API and confirm a session.
3. Note the response fields; they often reveal more than the UI.

**Root cause and fix.** Client-side validation is the only validation. Repeat every rule server-side: required, type, length, format and uniqueness. Return a specific validation error without leaking internals.

#### Expired Coupon · ★★★★

**Beginner concept.** A coupon has an expiry date. If checkout validates the code's signature but not the date, an old campaign code still works.

**Recon and observation.** Search `main.js` for `campaign` to find a hard-coded campaign code. The companion guide uses a code embedded in the bundle.

**Step by step.**

1. Extract the campaign code from the JavaScript.
2. Apply it in the basket at checkout.
3. If it is rejected, check whether the code must be combined with a specific product.
4. The challenge completes when the discount is accepted.

**Root cause and fix.** Expiry is treated as display metadata. Validate the full coupon record server-side — signature, owner, single use, start and end dates — at the moment of redemption.

#### Mint the Honey Pot · ★★★★

**Beginner concept.** A Web3 sandbox lets users deploy or interact with contracts. If the contract's mint function has no access control, anyone can mint the token the challenge calls the honey pot.

**Recon and observation.** Find the Web3 sandbox route in `main.js`. Inspect the contract source and the ABI exposed by the page. Identify the mint function and its guard.

**Step by step.**

1. Open the sandbox and read the contract code.
2. Call the mint function from the sandbox console with your wallet address.
3. Confirm the balance changes in the UI.
4. Use only the local chain; never a real wallet or mainnet contract.

**Root cause and fix.** A privileged function lacks an owner check, or the sandbox is deployed with production keys. Add `onlyOwner`, test the contract, and keep sandboxes out of production builds.

#### Missing Encoding · ★

**Beginner concept.** Filenames contain characters that are special in URLs. If an image path is built by concatenation, a `#` becomes a fragment and the request is truncated.

**Recon and observation.** Inspect the photo wall's image URLs. One filename contains a character that needs percent-encoding. The browser silently drops the fragment, so the image fails to load.

**Step by step.**

1. Find the broken image and read its `src` in DevTools.
2. Encode the special character (`#` → `%23`) and request the corrected URL.
3. The image loads and the challenge completes.

**Root cause and fix.** URLs are assembled without encoding. Use `encodeURIComponent` on path segments, or better, store an opaque id and resolve the file server-side.

#### Payback Time · ★★★★

**Beginner concept.** Quantity is a number, and numbers can be negative. If the basket accepts a negative quantity, the total can go below zero and the shop owes the customer.

**Recon and observation.** Add an item and change its quantity. Watch the basket update request. Note whether quantity is validated against a minimum.

**Step by step.**

1. Add a product to the basket.
2. Update the basket item with a negative quantity:

```http
PUT /api/BasketItems/<item id> HTTP/1.1
Host: 127.0.0.1:3000
Authorization: Bearer <token>
Content-Type: application/json

{"quantity":-100}
```

3. Check the basket total; it should be negative.
4. Check out to complete the challenge.

**Root cause and fix.** Quantity is parsed as an integer without a range check. Enforce `1 ≤ quantity ≤ max`, validate on the server, and recompute totals from stored prices rather than trusting client values.

#### Poison Null Byte · ★★★★

**Beginner concept.** A null byte can terminate a string in some layers but not others. The file-type filter sees an allowed extension; the filesystem sees the real file.

**Recon and observation.** The `/ftp` filter blocks `.bak`. The null-byte encoding `%00` may be decoded once by the framework and again by the filesystem layer. The double-encoded form `%2500` survives the first decode.

**Step by step.**

1. Request:

```http
GET /ftp/package.json.bak%2500.md HTTP/1.1
Host: 127.0.0.1:3000
```

2. If that fails, try `%00.md` and `%2500.md` variants; the accepted encoding is release-specific.
3. The file downloads, proving the filter and the filesystem disagree about the name.

**Root cause and fix.** Validation and use operate on different representations. Canonicalise the path once, reject null bytes and control characters, and allow-list by content type. Never protect a file with an extension check.

#### Repetitive Registration · ★★

**Beginner concept.** The registration form checks that password and repeat-password match in the browser. If the API does not repeat the check, the rule can be bypassed by changing one field after the check passes.

**Recon and observation.** Fill the form, make the passwords match, then change the password field and submit while watching the request. The companion guide calls this "follow the DRY principle".

**Step by step.**

1. Enter `12345` in both password fields.
2. While the form shows a match, change the password field to a different value and submit.
3. The account is created even though the values no longer match.
4. Alternatively, send `POST /api/Users` with only a password and no repeat field.

**Root cause and fix.** The mismatch rule exists only in the UI. Validate password confirmation server-side, and treat the API as the only registration path.

#### Upload Size · ★★★

**Beginner concept.** An upload limit that exists only in the client can be bypassed by sending a larger file directly. Large files consume storage and processing.

**Recon and observation.** The complaint form states a size limit. Inspect the multipart request and the server's response headers.

**Step by step.**

1. Create a file just over 100 kB:

```bash
head -c 120000 /dev/urandom > big.bin
```

2. Upload it through the complaint form or directly to the upload endpoint with `curl -F`.
3. If the server accepts it, the challenge completes. Check where it was stored.
4. Do not upload anything large enough to threaten the host.

**Root cause and fix.** Size is enforced only in the browser. Enforce a server-side byte limit while streaming, reject early, store uploads outside the web root, and scan or re-encode images.

#### Upload Type · ★★★

**Beginner concept.** The upload endpoint restricts file types, but the restriction may trust the filename or the client-supplied MIME type. Renaming a disallowed file can pass the check.

**Recon and observation.** Try a normal image, then a PDF or an XML file. Watch the multipart `Content-Type` and the filename. Check whether the server validates the file's magic bytes or only the extension.

**Step by step.**

1. Upload a valid image to confirm the endpoint.
2. Rename a disallowed file to an allowed extension (or set the multipart content type to `image/png`) and upload it.
3. If the server stores it, request the stored path and confirm the content.
4. Do not upload executable content; the proof is acceptance, not execution.

**Root cause and fix.** Type checks rely on client-controlled metadata. Verify magic bytes and decode the image server-side, re-encode to a safe format, randomise the stored name, and serve with `Content-Disposition: attachment` where appropriate.

#### Zero Stars · ★★

**Beginner concept.** A rating is usually 1–5. If the API accepts 0, the UI's star widget cannot express it, but the database can.

**Recon and observation.** Submit a normal feedback and inspect `POST /api/Feedbacks`. The body contains `rating` and `comment`.

**Step by step.**

1. Send:

```json
{"comment":"zero","rating":0}
```

to `POST /api/Feedbacks`.
2. The challenge completes if the server accepts the value.
3. Check how the admin feedback list renders it.

**Root cause and fix.** Rating is not range-validated. Enforce an integer range server-side, reject out-of-range values with a clear error, and keep the UI constraints as a convenience only.

> [!TIP]
> End of Part 3. Continue with [Part 4](/writeups/owasp-juice-shop/owasp-juice-shop-part-4-access-control-config-and-xss) for broken access control, misconfiguration and XSS.

## Master — Advanced edge cases, chaining and defense

Skilled testers connect exposure to a chain. A leaked log may contain a token; a backup may contain source code; source code reveals hidden endpoints. With XXE, they know different parsers support different entity types and that blind XXE often needs an external DTD or out-of-band listener. For uploads they inspect the full path: temporary storage, virus scan, resize, CDN and serving headers. Defensively, remove forgotten files, disable external entity resolution, validate actual content, allow-list file types, store uploads outside the web root and reject unknown fields.

### Defense and remediation

- Remove backups, logs, source maps and debug files from production; enforce authorisation on every object and file.
- Disable DTD processing and external entities in XML parsers where not required.
- Allow-list upload types by content, rename files, limit size and store outside the web root.

### Common beginner mistakes

- Fuzzing file paths blindly and missing data exposed by an API or a direct known URL.
- Uploading a valid image and assuming the upload feature is safe.
- Reading real user data from a forgotten backup instead of stopping at proof.
- Ignoring JSON fields that the UI does not show.
