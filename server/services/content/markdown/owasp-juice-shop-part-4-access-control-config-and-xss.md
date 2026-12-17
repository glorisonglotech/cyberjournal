> [!NOTE]
> Part 4 of five. Part 3 covered exposed data, XXE and validation. This part covers what happens *after* authentication succeeds: object-level authorisation, configuration that ships development behaviour to production, and script execution in the shop's origin.

## Know — Foundations and terminology

This part covers broken access control, security misconfiguration and cross-site scripting. Access control challenges include IDORs, forged or hidden admin routes and basket or review manipulation. Misconfiguration includes exposed error pages, deprecated interfaces, weak CSP and permissive CORS. XSS challenges cover reflected, stored, DOM-based and CSP-bypass cases. Together they show how failures survive login and appear in the browser.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **IDOR/BOLA** | Changing an object identifier to access another user's data. |
| **CORS** | Cross-Origin Resource Sharing headers; permissive settings can let another site read authenticated API responses. |
| **CSRF** | Cross-site request forgery, making a logged-in browser perform an unwanted action. |
| **CSP** | Content Security Policy, a header limiting scripts; misconfigurations or bypasses weaken its protection. |
| **DOM XSS** | JavaScript writes untrusted source data into a dangerous sink in the browser. |
| **SSRF** | Server-side request forgery, making the server fetch an attacker-controlled URL. |

### Broken access control

Authentication is a gate. Authorisation is a decision made at every object, on every request. Juice Shop's access-control challenges all share one failure: the server knows who you are, then forgets to ask whether the object belongs to you.

The test is mechanical. Create two accounts. Perform every action as account A. Repeat the request with account A's token but account B's object id. If the response contains B's data, the endpoint is broken.

![Vulnerable basket lookup by URL id compared with a query scoped to the token's user id](/diagrams/juice-shop-access-control.svg "Figure 8 — The difference is one predicate. `findByPk(id)` trusts the caller; `findOne({id, userId})` asks whether the caller owns it.")

#### AI Debugging · ★★★

**Beginner concept.** A chatbot's debug or status endpoint exposes internal configuration — model name, prompt fragments, tool calls — to any authenticated user. The route is for operators, not customers.

**Recon and observation.** Open the chatbot and inspect every request it makes. Look for sibling routes under the same prefix (`/rest/chatbot/*`) and for a `debug` query parameter. Search `main.js` for `chatbot` and read the route names.

**Step by step.**

1. Capture a normal chat request and its response.
2. Request the sibling debug/status route with your normal user token, for example `GET /rest/chatbot/status`.
3. If the route requires an admin role, try adding `?debug=true` to the normal chat request and compare the response shape.
4. The challenge reveals behind-the-scenes information to a non-admin; record the exact response field that should have been protected.

**Root cause and fix.** A privileged route is protected by obscurity or by a client-side check. Enforce role checks server-side, keep debug endpoints out of production builds, and return only the fields the feature needs.

#### Admin Section · ★★

**Beginner concept.** The administration page is a client-side route. Hiding the link does not protect the API behind it, and the route itself is discoverable in the bundle.

**Recon and observation.** Search `main.js` for `administration`. Navigating there as a customer returns `403`; the UI route is not the control.

**Step by step.**

1. Log in as the administrator. Either use the SQL injection from Part 2 or `admin@juice-sh.op` / `admin123`.
2. Navigate to `http://127.0.0.1:3000/#/administration`.
3. Confirm the user table, feedback and product controls load. The challenge completes on access.
4. As a customer, call the underlying `/api/Users` endpoint directly to see the server-side check that matters.

**Root cause and fix.** The route is hidden but the data endpoints are the real boundary. Protect every admin API with a server-side role check, deny by default, and test with a customer token.

#### CSRF · ★★★

**Beginner concept.** Cross-site request forgery makes a logged-in browser send a state-changing request to another site. Cookies are attached automatically; the attacker never reads the response, only causes the action.

**Recon and observation.** Change your own display name and capture the request: method, path, content type and parameters. Check the session cookie's `SameSite` attribute. With `SameSite=Lax`, a cross-site `POST` is blocked; with `None`, it is sent.

**Step by step.**

1. Log in as the victim in a browser that accepts the cookie configuration (`COOKIE_SAME_SITE=none` if needed).
2. Host this page on a different origin:

```html
<form action="http://127.0.0.1:3000/rest/user/profile" method="POST">
  <input type="hidden" name="username" value="CSRF was here">
</form>
<script>document.forms[0].submit()</script>
```

3. Visit the page while logged in. Reload the profile; the name has changed.
4. The companion guide uses a public HTML editor as the attacker origin; a local second port is cleaner and easier to reproduce.

**Root cause and fix.** The endpoint authenticates with a cookie and does not require a CSRF token or check `Origin`. Use `SameSite=Lax` or `Strict`, require a per-session CSRF token on state-changing requests, and reject requests whose `Origin` is not allow-listed.

#### Easter Egg · ★★★★

**Beginner concept.** An easter egg is a hidden feature, route or message left by developers. It is not always a vulnerability, but it is unreviewed code and content.

**Recon and observation.** Search the bundle for `easter`, `egg`, `hidden` and unusual route names. Check the About and Contact pages for elements that react to clicks. Try the classic triggers: a sequence of clicks on the logo, a Konami code, a specific query string.

**Step by step.**

1. Search `main.js` for `easter` and follow any route it reveals.
2. Try `http://127.0.0.1:3000/#/easter-egg`.
3. If the route exists but does not complete the challenge, inspect the component's template for the expected interaction.
4. Record the trigger in your notes; exact triggers change between releases.

**Root cause and fix.** Hidden features bypass normal review and can expose internal jokes, data or routes. Remove them from production, or treat them as reviewed code with tests and access controls.

#### Five-Star Feedback · ★★

**Beginner concept.** An administrator can delete feedback. The challenge is to remove every five-star rating, demonstrating that destructive bulk actions are one click away and poorly audited.

**Recon and observation.** Log in as admin and open the administration page. The feedback table has delete controls. The API call reveals the endpoint and the id.

**Step by step.**

1. Sign in as the administrator.
2. Open `/#/administration` and find the feedback table.
3. Delete the five-star entries one by one, or send the corresponding `DELETE /api/Feedbacks/{id}` requests.
4. The challenge completes when no five-star feedback remains.

**Root cause and fix.** This is a business-logic and audit problem, not an auth bypass. Require confirmation for destructive actions, log who deleted what, soft-delete with retention, and consider whether ratings should ever be deletable by a single role.

#### Forged Feedback · ★★★

**Beginner concept.** The feedback endpoint accepts a `UserId` from the request body. If the server does not overwrite it with the authenticated user's id, you can post feedback in someone else's name.

**Recon and observation.** Submit feedback normally and read `POST /api/Feedbacks`. The body may contain `UserId`, `rating` and `comment`.

**Step by step.**

1. Send feedback with another user's id:

```json
{"UserId":1,"comment":"posted as the admin","rating":5}
```

2. Open the admin feedback table; the entry is attributed to the administrator.
3. Use your own token; the point is that the body's id wins.

**Root cause and fix.** Mass assignment on a foreign key. Ignore client-supplied `UserId` and set it from the session, or allow-list the writable fields.

#### Forged Review · ★★★

**Beginner concept.** The review update endpoint authorises by the review id in the body, not by the review's author. Change the id and you edit someone else's review.

**Recon and observation.** Post a review and capture the `PATCH /rest/products/reviews` request. Note the review id and the response. The admin product page shows reviews from multiple users.

**Step by step.**

1. Capture your own review update.
2. Replace the id with another user's review id (find one on a product page, or read the reviews endpoint).
3. Send the request with your token and a new message.
4. The other user's review changes; the challenge completes.

**Root cause and fix.** The handler fetches by id and never checks `authorId`. Add the author predicate to the `WHERE` clause and return `404` for foreign reviews.

#### Manipulate Basket · ★★★

**Beginner concept.** A basket item belongs to a basket, and a basket belongs to a user. If the create/update endpoint accepts a `BasketId` from the client, you can add items to someone else's basket.

**Recon and observation.** Add an item and inspect `POST /api/BasketItems`. The body contains `BasketId`, `ProductId` and `quantity`. Baskets are sequential, so other ids are easy to guess.

**Step by step.**

1. Capture your add-to-basket request.
2. Change `BasketId` to another user's basket id (try 1, 2, 3).
3. Send the request. A `201` means the item was written into the foreign basket.
4. Verify from the other account if you have one; otherwise the response is the proof.

**Root cause and fix.** The foreign key is client-controlled and not scoped to the session. Derive the basket from the authenticated user, validate that the product is active and the quantity is in range, and return `403` for a foreign basket.

#### Passkey Hijack · ★★★★

**Beginner concept.** Passkey hijacking redirects a victim's credential registration or assertion to an attacker-controlled account. The flaw is usually a missing binding between the credential and the authenticated user, or a registration flow that accepts a credential for another user.

**Recon and observation.** Capture the full WebAuthn registration for your own account: options, browser response, verification. Look at the user handle and the credential id. Then inspect the login flow for how the credential id is resolved to a user.

**Step by step.**

1. Register a passkey on account A and save every request.
2. Start a passkey registration while authenticated as account B, then substitute A's credential response.
3. If the server accepts it for B, the credential is now bound to the wrong account — a hijack.
4. Also test replaying a valid assertion and changing the user handle in the client data.
5. The companion guide documents the current release's exact request; WebAuthn routes are version-specific.

**Root cause and fix.** Bind credentials to the authenticated user at registration, verify the attestation and client data, check the challenge and origin, and never accept a user handle as proof of identity.

#### Product Tampering · ★★★

**Beginner concept.** Product records are editable through an API that is meant for administrators. If the write endpoint lacks a role check, a customer can change a product description — including a link.

**Recon and observation.** Open the O-Saft product page (`OWASP SSL Advanced Forensic Tool`) and inspect its description. Capture a product read request. The API exposes the product object and its id.

**Step by step.**

1. Find the product id from `GET /api/Products`.
2. Send a partial update that changes the description's link target to `https://owasp.slack.com`:

```http
PUT /api/Products/9 HTTP/1.1
Host: 127.0.0.1:3000
Authorization: Bearer <customer token>
Content-Type: application/json

{"description":"... <a href=\"https://owasp.slack.com\">...</a> ..."}
```

3. If the customer token is rejected, repeat with the administrator token to confirm the endpoint works, then report the missing role check separately.
4. Reload the product page and verify the link.

**Root cause and fix.** The endpoint lacks `restrictTo("admin")`, or the description is not sanitised. Add the role check, allow-list writable fields, and sanitise HTML on write and render.

#### SSRF · ★★★★

**Beginner concept.** Server-side request forgery makes the server fetch a URL you choose. The request originates inside the network, so it can reach services that the internet cannot.

**Recon and observation.** The profile page has an image-URL field. The server fetches that URL to display an avatar. Watch the request and the response; note whether the server returns the fetched content or only a status.

**Step by step.**

1. Set the image URL to a normal external image and confirm the server fetches it.
2. Point it at an internal endpoint, for example `http://127.0.0.1:3000/rest/admin/application-version` or a cloud metadata address in a real engagement.
3. Observe the response time, status and any content reflected into the profile.
4. The guide's solution chains this with the SSTi challenge; exact reflected output depends on the release.

**Root cause and fix.** The server fetches an arbitrary URL without validation. Allow-list schemes and hosts, block private and link-local ranges, disable redirects, and fetch through an egress proxy with its own allow-list.

#### View Basket · ★★

**Beginner concept.** A basket is fetched by an id from the URL. If the query does not include the authenticated user, changing the number shows another customer's basket.

**Recon and observation.** Open your basket with DevTools and note `GET /rest/basket/{id}`. Your basket id is in the response and in local storage.

**Step by step.**

1. Request your own basket and confirm the shape.
2. Change the id to a neighbouring value:

```http
GET /rest/basket/2 HTTP/1.1
Host: 127.0.0.1:3000
Authorization: Bearer <your token>
```

3. A `200` with another user's items is the finding.

**Root cause and fix.** `findByPk(id)` instead of `findOne({id, userId})`. Scope the query to the session's user and return `404` for foreign baskets.

#### Web3 Sandbox · ★★★★

**Beginner concept.** A development sandbox for writing smart contracts was deployed with the shop. It is an unauthenticated code-execution surface and an information leak.

**Recon and observation.** Search `main.js` for `web3`, `sandbox`, `contract` and `wallet`. Follow the route definition; the sandbox is not linked in the navigation.

**Step by step.**

1. Navigate to the route found in the bundle, typically `/#/web3-sandbox`.
2. Confirm the editor loads without an admin role.
3. Record the route, the contract template and any RPC endpoint it exposes.
4. Do not deploy contracts to a real network.

**Root cause and fix.** A development tool shipped in the production bundle. Remove it from production builds, gate it behind an admin role and a separate environment, and never expose an RPC endpoint with funds.

## Understand — How it works under the hood

Access control must be checked on the server for every object and action. If the API uses the object ID from the URL and never compares the owner to the session, changing the ID accesses another basket or review. Hidden admin routes are still callable if the backend trusts a role claim or only hides the link. Misconfigured error pages and deprecated endpoints reveal internal details or bypass newer protections. XSS occurs when user input reaches HTML, an attribute or a DOM sink without correct encoding. CSP can limit script execution, but only if it is configured strictly and has no dangerous allow-listed sources.

### How it works, step by step

1. **Create two users.** Capture each session and the IDs of their baskets, reviews and orders.
2. **Swap object IDs.** Change basket, review and user IDs between accounts and compare API responses.
3. **Call hidden routes.** Extract routes from JavaScript and call admin or deprecated endpoints with a normal session.
4. **Test rendering.** Submit harmless script markers in reviews, search and profile fields; inspect DOM sinks.
5. **Check browser controls.** Review CSP, CORS, cookies and CSRF protections and test whether the proof still executes.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Security misconfiguration

A misconfiguration is a correct feature in the wrong environment: directory listing on, a deprecated endpoint still mounted, verbose errors in production, a support account with a weak KeePass password. None of these is a coding bug in the narrow sense; all of them are exploitable.

#### Cross-Site Imaging · ★★★★

**Beginner concept.** The deluxe membership page composes an image from a client-supplied URL. If the URL is not validated, the page can be made to load an arbitrary cross-site image — and, with a redirect chain, bypass a naive allow-list.

**Recon and observation.** Inspect the delivery-box image on the deluxe page; it is inline SVG with `<image>` elements. The `testDecal` query parameter influences one of them. Try a benign external image first.

**Step by step.**

1. Open `/#/deluxe-membership`.
2. Set `testDecal` to an external image URL and observe the network request.
3. To bypass the allow-list, use a path traversal plus a redirect parameter, keeping the URL encoding intact. The guide's working shape is a `..%2F..%2F..%2F..%2Fredirect%3Fto%3D...` chain ending at an image host.
4. Confirm the external image renders on the delivery boxes.
5. Do not point the parameter at a tracking or illegal host.

**Root cause and fix.** A client-controlled URL is embedded without a scheme/host allow-list. Resolve images server-side, allow-list hosts, and serve a local placeholder when validation fails.

#### Deprecated Interface · ★★★

**Beginner concept.** An old B2B XML interface is still mounted after the UI stopped using it. Deprecated does not mean disabled.

**Recon and observation.** Search `main.js` and the API documentation (`/api-docs`) for XML, B2B and product-import routes. The endpoint accepts `application/xml`.

**Step by step.**

1. Send a minimal XML product to the B2B endpoint:

```http
POST /api/Products HTTP/1.1
Host: 127.0.0.1:3000
Content-Type: application/xml

<product><name>Test</name><price>1</price></product>
```

2. If the route is different in your build, read `/api-docs` or the route definitions in `main.js`.
3. A `200`/`201` proves the interface is live. This is also the prerequisite for the XXE challenges.
4. Do not leave test products behind; delete them if the API allows.

**Root cause and fix.** Dead interfaces are left mounted. Remove deprecated routes from the build, block their content types at the edge, and inventory endpoints as part of release review.

#### Error Handling · ★★★

**Beginner concept.** Applications fail in different ways: a JSON error here, an HTML stack trace there, a raw database message somewhere else. Inconsistent errors leak internals and make monitoring unreliable.

**Recon and observation.** Send malformed requests to several endpoints and compare the responses: a bad id, an invalid token, a missing body, a non-numeric value.

**Step by step.**

1. Try a non-numeric id:

```http
GET /api/Users/not-a-number HTTP/1.1
Host: 127.0.0.1:3000
```

2. Try a deeply nested or malformed JSON body and a request with an invalid `Authorization` header.
3. Find the response that returns an HTML error page or a raw `SequelizeDatabaseError`. That inconsistency is the challenge.
4. Record the status code and the first line of the error for each endpoint.

**Root cause and fix.** No central error handler, or one that only covers part of the app. Normalise errors at the edge, map known failures to safe status codes, log the detail server-side with a correlation id, and never return stack traces.

#### Login Support Team · ★★★★★

**Beginner concept.** The support team stores its credentials in a KeePass database that is downloadable from the shop. The database's master password follows a policy that can be brute-forced.

**Recon and observation.** `support@juice-sh.op` is a seeded account. The file `/ftp/incident-support.kdbx` is not blocked by the file-type filter. Inspecting `main.js` for `support` reveals a Romanian log message about the privileged-account password policy and a regex: 12–30 characters, upper, lower, digit and one of `@$!%*?&`.

**Step by step.**

1. Download `http://127.0.0.1:3000/ftp/incident-support.kdbx`.
2. Open it in KeePass 2.x. The master password is `Support2022!` (the guide's documented value; brute-force with the policy if your build differs).
3. Read the `prod` entry: email `support@juice-sh.op`, password `J6aVjTgOpRs@?5l!Zkq2AYnCE@RF$P`.
4. Log in and open the support views.

**Root cause and fix.** A credential database is publicly downloadable, and its master password is weak. Remove it from the web root, rotate every credential inside, require MFA for support accounts, and store secrets in a managed vault.

#### Misplaced IaC Files · ★★★

**Beginner concept.** Infrastructure as Code files describe servers, buckets, network rules and sometimes secrets. They were accidentally included in the web deliverable.

**Recon and observation.** Enumerate `/ftp/` and the root for `.yaml`, `.yml`, `.tf`, `docker-compose`, `cloudformation`, `.github/` and `*.json`. Also check `main.js` source maps if present.

**Step by step.**

1. List `/ftp/` and try likely IaC filenames.
2. Download any match and read the resource definitions: bucket policies, IAM roles, database endpoints.
3. The challenge completes on access. Treat any embedded secret as compromised.
4. If the file is blocked by extension, use the null-byte technique from Part 3.

**Root cause and fix.** Build artefacts include repository files. Exclude IaC, `.git`, tests and CI configuration from the deployable, scan the artefact for secrets, and rotate anything that was exposed.

### Cross Site Scripting (XSS)

XSS is code execution in your origin. The payload in Juice Shop is a marker, `alert(\`xss\`)` inside an iframe, but the impact in a real application is not a popup: script can read the DOM, act as the user, rewrite the page and steal anything the page can reach.

Three delivery paths matter:

- **Reflected** — the server echoes a request value into the response.
- **Stored** — the value is saved and rendered later, to other users.
- **DOM-based** — client-side JavaScript writes untrusted data into a dangerous sink.

![Reflected, stored and DOM-based XSS paths converging on execution in the shop origin, with three defences](/diagrams/juice-shop-xss-paths.svg "Figure 9 — The delivery path changes the exploit; the root cause does not. Encode for the sink, use safe APIs, and contain the blast radius.")

#### API-only XSS · ★★★★

**Beginner concept.** A persisted XSS does not need the frontend. If the API accepts an HTML payload in a field that the admin page later renders, posting JSON directly is enough.

**Recon and observation.** The registration endpoint accepts an email. The admin user table renders it. The challenge requires the exact payload `<iframe src="javascript:alert(\`xss\`)">` and no use of the UI.

**Step by step.**

1. Send the registration request directly:

```json
{"email":"<iframe src=\"javascript:alert(`xss`)\">","password":"xss"}
```

to `POST /api/Users`.
2. Log in as an administrator and open the administration page.
3. The iframe executes and the alert appears.
4. This is persisted: the payload is stored in the database.

**Root cause and fix.** Stored user input is rendered as HTML in the admin UI. Encode on output, render as text, validate email format at the API, and use a sanitizer as defence in depth — not as the only control.

#### Bonus Payload · ★★

**Beginner concept.** A filter that blocks one tag can often be bypassed with another tag or encoding. The challenge rewards a second working payload for the DOM XSS sink.

**Recon and observation.** Solve *DOM XSS* first, then inspect the client-side sanitisation. Search `main.js` for the payload or the filter logic. Test alternative tags that execute script: `svg`, `img` with an error handler, `details` with `ontoggle`.

**Step by step.**

1. Confirm the baseline payload works in the search bar.
2. Try a structurally different payload, for example:

```html
<svg onload=alert(`xss`)>
```

3. If it is blocked, try an encoded or nested variant. The guide's "bonus payload" is the reference for your build.
4. The challenge completes when the alternative payload executes.

**Root cause and fix.** Blocklist filtering. Do not filter tags; encode data for the sink, or sanitize with a maintained allow-list parser. Client-side filtering is not a security boundary at all.

#### CSP Bypass · ★★★★

**Beginner concept.** A Content Security Policy limits which scripts may run. A policy with `unsafe-inline`, a permissive CDN or a JSONP endpoint can often be bypassed. The challenge asks for script execution on a legacy page despite the CSP.

**Recon and observation.** Open the profile page and read the `Content-Security-Policy` response header. Note `script-src`, `style-src` and whether inline scripts or eval are allowed. Change the username to a script payload and observe that the page strips it and the CSP blocks execution.

**Step by step.**

1. Confirm the baseline: set the username to `<script>alert(\`xss\`)</script>`; the UI mangles it and the CSP blocks it.
2. Switch to the profile image URL field, which builds an `<img src>` (or a style attribute) from your input.
3. Find a sink the policy permits. Test `javascript:` URLs, `data:` URIs and an allow-listed script host. If the CSP allows inline styles, CSS-based exfiltration or a `style` attribute may be possible.
4. The guide's working bypass for the current release uses the image URL flow; follow the exact header it shows.
5. The alert must fire on the legacy profile page, not in a sandbox.

**Root cause and fix.** A policy that is too permissive, combined with an HTML injection sink. Remove `unsafe-inline`, use nonces or hashes, avoid allow-listed JSONP endpoints, and still fix the output encoding — CSP is containment, not the primary fix.

#### Client-side XSS Protection · ★★★★

**Beginner concept.** The registration form validates the email in JavaScript. The API does not. A payload that the browser would reject can be posted directly.

**Recon and observation.** Try the payload in the email field; the form rejects it. Capture `POST /api/Users` and note that the email is the only field needed.

**Step by step.**

1. Post the payload with a direct request:

```json
{"email":"<iframe src=\"javascript:alert(`xss`)\">","password":"xss"}
```

2. Log in as an administrator and open the user table.
3. The payload executes.

**Root cause and fix.** Validation exists only in the client, and output is not encoded. Validate at the API and encode at the renderer.

#### DOM XSS · ★★★

**Beginner concept.** The server is not involved. Client-side code takes the search term (or a URL fragment) and writes it into `innerHTML`, so the browser parses the payload as HTML.

**Recon and observation.** Type a harmless tag into the search box and inspect the results area. Search `main.js` for `innerHTML`, `insertAdjacentHTML` and the search parameter handling.

**Step by step.**

1. Search for:

```html
<iframe src="javascript:alert(`xss`)">
```

2. The results view writes the term into the DOM and the iframe executes.
3. If the payload is encoded in the URL, decode it before sending.
4. Confirm it is DOM-based: the response body does not contain the payload, only the client does.

**Root cause and fix.** Untrusted data is written into an HTML sink. Use `textContent`, framework escaping, or a sanitizer for rich text. Do not rely on server-side encoding for DOM sinks.

#### HTTP-Header XSS · ★★★★

**Beginner concept.** A header value is stored and later rendered in the profile's "last login IP" field. Headers are input too.

**Recon and observation.** Log in, open `/#/privacy-security/last-login-ip`, and note the displayed IP. Replay the login request with a custom `True-Client-IP` header and observe whether it is stored.

**Step by step.**

1. Log out. Replay the login request with:

```http
POST /rest/user/login HTTP/1.1
Host: 127.0.0.1:3000
Content-Type: application/json
True-Client-IP: <iframe src="javascript:alert(`xss`)">

{"email":"your@account.test","password":"your-password"}
```

2. Log in again in the browser and open the last-login-ip page.
3. The stored header value renders and executes.

**Root cause and fix.** A client-controlled header is persisted and rendered as HTML. Never trust `X-Forwarded-For` or `True-Client-IP` without a trusted-proxy configuration, and encode the value on output.

#### Reflected XSS · ★★★

**Beginner concept.** A request value is echoed into the response without encoding. The payload lives in a link, so the victim has to click it.

**Recon and observation.** Place an order, open the order history and click the tracking button. The URL contains `?id=<order id>`, and the id is displayed on the page.

**Step by step.**

1. Complete an order and open its tracking link.
2. Replace the id with the payload:

```text
http://127.0.0.1:3000/#/track-result?id=<iframe src="javascript:alert(`xss`)">
```

3. Load the URL. The page reflects the value and executes it.
4. For a realistic proof, shorten the link and note that it requires the victim to click.

**Root cause and fix.** The query parameter is interpolated into HTML. Encode on output, validate the id format, and avoid rendering raw HTML in the tracking component.

#### Server-side XSS Protection · ★★★★

**Beginner concept.** The server uses `sanitize-html` 1.4.2, which does not sanitise recursively. A nested payload survives the first pass, and the browser repairs the markup into an executable tag.

**Recon and observation.** `package.json.bak` pins `sanitize-html` 1.4.2; the advisory (GHSA-3j7m-hmh3-9jmp) describes the masking attack. Test by submitting the payload through a form that the server sanitises, then view the rendered result.

**Step by step.**

1. Read the advisory and the pinned version.
2. Submit a masked payload to the vulnerable field, for example:

```html
<<iframe src="javascript:alert(`xss`)">iframe src="javascript:alert(`xss`)">
```

3. The sanitizer removes the inner match and leaves a valid iframe behind.
4. Open the page that renders the stored value; the alert fires.

**Root cause and fix.** A known-vulnerable sanitizer version and non-recursive sanitisation. Upgrade the library, sanitize until the output is stable, and still encode on output. Dependency scanning would have caught the version.

#### Video XSS · ★★★★★★

**Beginner concept.** The promotion page embeds a video whose URL or configuration is influenced by the request. Injecting markup into that surface executes on the shop's origin.

**Recon and observation.** Visit `/promotion` and inspect the video element and its network requests. Look for a URL parameter or configuration object that selects the video source. Search `main.js` for `promotion` and `video`.

**Step by step.**

1. Open `/promotion` with DevTools and capture the video request.
2. Identify the parameter that controls the source or the embed markup.
3. Inject an iframe payload into that parameter, keeping the URL encoding valid.
4. The exact shape is release-specific and rated six stars; follow the companion guide's current solution.
5. Do not embed third-party tracking content.

**Root cause and fix.** Untrusted input reaches an HTML or embed sink on a privileged page. Validate the source against an allow-list, build the embed server-side, and encode every attribute.

> [!TIP]
> End of Part 4. Continue with [Part 5](/writeups/owasp-juice-shop/owasp-juice-shop-part-5-crypto-components-and-obscurity) for deserialization, vulnerable components, crypto, observability and the remaining categories.

## Master — Advanced edge cases, chaining and defense

Masters prove impact and explain fixes. For IDOR, show one other user's data and stop. For XSS, show execution in a real victim context and note whether CSP, HttpOnly cookies or token storage limit the impact. For CORS, show that an attacker origin can read a sensitive response with credentials. For SSRF, prove which internal destinations the server can reach. Fixes centralise authorisation, avoid wildcard CORS with credentials, enforce strict CSP with nonces, encode output for context and use safe DOM APIs instead of innerHTML.

### Defense and remediation

- Enforce object and role authorisation server-side for every endpoint and version.
- Restrict CORS to known origins and set a strict CSP without unsafe-inline or broad allow-lists.
- Encode output by context, prefer textContent over innerHTML and set HttpOnly and SameSite cookies.

### Common beginner mistakes

- Swapping IDs while using the wrong session, then misreading the response.
- Treating a hidden admin link as an access control.
- Reporting a CSP header as present without testing whether it actually blocks scripts.
- Submitting a stored XSS payload that only displays in your own profile.
