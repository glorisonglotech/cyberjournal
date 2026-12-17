> [!NOTE]
> This is a study companion to **Pwning OWASP Juice Shop** by Bjoern Kimminich, the official guide at [pwning.owasp-juice.shop](https://pwning.owasp-juice.shop/companion-guide/latest/index.html). Juice Shop is intentionally vulnerable and free to use for training. Everything below is performed against your own local container. Challenge names, route names and exact payloads track the current release (118 challenges at the time of writing) and may shift between versions.

## Know — Foundations and terminology

OWASP Juice Shop is a deliberately insecure modern web application for practising security testing legally. It looks like an online shop: it has a product catalogue, login, basket, search, reviews and an API. Under the interface it combines an Angular single-page frontend, an Express REST API and a database. This first part explains the architecture, how to run it safely and how the challenge score board tracks progress.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Single-page application (SPA)** | A frontend where JavaScript renders views in the browser and calls APIs for data. |
| **REST API** | Backend endpoints such as /api/Products or /rest/user/login that the frontend calls. |
| **Score board** | Juice Shop's challenge tracker that marks solved challenges as you find them. |
| **Docker** | A tool that runs the shop in a container so it does not touch your host system. |
| **Lab isolation** | Running a deliberately vulnerable app on a local network or VM, never exposed to the internet. |
| **Happy path** | The normal user flow through the shop before any tampering. |

### Why a deliberately vulnerable shop exists

Most security training gives you two bad options: a slide deck that explains injection without ever showing the query, or a live target that punishes every mistake with a real incident. OWASP Juice Shop is the third option — an application built to fail in specific, documented ways so that you can watch each failure happen, then read the code that caused it.

It is an Angular single-page shop with a REST API and a SQLite database. It sells juice, accepts basket items, publishes reviews, runs a complaint form and a chatbot, and hides 118 challenges across 16 categories. The shop is not a puzzle box bolted onto a normal app: the vulnerabilities are the ordinary mistakes developers make, preserved on purpose.

That design is why the companion guide is worth following. It does not hand you a payload list. It teaches you to observe a normal flow, notice where a value crosses a trust boundary, and then prove what happens when that value is not what the server expected.

> [!TIP]
> The single most useful habit in this whole series: **before you hack a feature, use it normally and write down every request it makes.** The happy path is the map. Exploitation is just walking off the marked trail.

## Understand — How it works under the hood

When you open the shop, your browser downloads HTML, JavaScript, CSS and images from the frontend. The Angular app then calls REST endpoints; those requests carry cookies or tokens and return JSON. The API talks to the database. Every visible feature creates request shapes you can test: product IDs, basket items, coupons, reviews and user objects. Because the frontend runs in your browser, you can read its JavaScript and see routes that the UI hides. The score board works by checking server-side whether a challenge condition is met.

### How it works, step by step

1. **Run locally.** Start the official container, bound to localhost, and open it in a dedicated browser profile.
2. **Watch traffic.** Open DevTools Network, log in with a test account and follow the normal shopping flow.
3. **Map the layers.** Separate frontend routes from API calls and note cookies and tokens.
4. **Open the score board.** Use the challenge tracker to guide practice, not as a checklist to spoil.
5. **Record requests.** Send interesting requests to Burp or Repeater for controlled changes.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What Juice Shop is, and what it is not

It is a safe target for learning web security: no real customers, no real payments, no production data, and a reset button. It is also a deliberately *insecure by design* application. Do not deploy it on a public server as if it were a normal web app. The project's own documentation says the same thing, and the risk is not theoretical: several challenges involve arbitrary code execution and file access.

It is not a complete penetration-testing curriculum. It does not teach network pivoting, Active Directory, cloud identity or social engineering. It teaches the application layer extremely well, which is exactly where most breach reports begin.

![Three-tier architecture of OWASP Juice Shop: an Angular client, an Express REST API and a SQLite database](/diagrams/juice-shop-architecture.svg "Figure 1 — Three trust zones. The browser is fully controlled by the user; the API is where checks must exist; the database is where the consequences land.")

### The three layers and how they interact

#### The client: an Angular single-page application

The browser downloads `main.js`, a bundle containing routes, components and services. Navigation happens client-side, which is why Juice Shop URLs look like `http://127.0.0.1:3000/#/search` rather than separate HTML documents.

That has three consequences you will use constantly:

- **Routes are visible.** Search the minified bundle for `path:` and you will find pages that are not linked in the navigation, including the administration area and the score board.
- **The client holds state.** The JWT is stored in the browser (local storage or a cookie, depending on version and configuration), alongside the basket id and the user's role. The server must never trust any of it beyond identification.
- **Client-side checks are suggestions.** Hiding a button, disabling a field or validating an email with JavaScript changes what an honest user can click. It does not change what an HTTP client can send.

#### The API: Express, Sequelize and a lot of trust

The REST API is the interesting layer. Juice Shop exposes two families of routes:

| Prefix | Character | Why it matters |
| --- | --- | --- |
| `/rest/*` | Hand-written business logic | Login, search, basket, reviews, complaints, chatbot |
| `/api/*` | Sequelize CRUD generated from models | Users, Products, Feedbacks, Baskets, Security Answers |
| `/ftp/*` | Static "forgotten" files | Backups, coupons, blueprints, legal documents |
| `/assets/*` | Packaged frontend assets | Images, translations, scripts |

Both `/rest` and `/api` use the same database and often the same tables, but their validation differs. A field that is read-only in one route may be writable in the other. That inconsistency is the point: real applications accumulate endpoints over years, and each one makes its own assumptions.

Authentication is a signed JWT. The token contains the user's email, role and id. The server verifies the signature and then — in a correct implementation — uses those claims to decide what the caller may see. The challenges in the Broken Access Control and Vulnerable Components categories exist because Juice Shop sometimes uses a value from the request instead of the token.

#### The database: SQLite, and why that helps you

Juice Shop uses SQLite through Sequelize. The file lives inside the container at `data/juice-shop.sqlite`. SQLite stores its schema definition in a system table called `sqlite_master`, which makes the *Database Schema* challenge possible: if you can inject a `UNION SELECT`, you can read the `CREATE TABLE` statements and stop guessing column names.

The tables you will meet most often are:

| Table | Contents | Challenges that touch it |
| --- | --- | --- |
| `Users` | email, password hash, role, `totpSecret`, `deletedAt` | Login, password reset, admin registration, 2FA |
| `Products` | name, description, price, image, `deletedAt` | Christmas special, tampering, blueprint |
| `Baskets` / `BasketItems` | one basket per user, items and quantities | View Basket, Manipulate Basket |
| `Reviews` | product review text, author | Forged Review, NoSQL manipulation, XSS |
| `Feedbacks` | rating and comment | Forged Feedback, CAPTCHA bypass, Zero Stars |
| `SecurityAnswers` | security question and answer | Password reset challenges |
| `Complaints` | uploaded complaint files | XXE, deserialization, file upload |

#### The boundary that matters

Almost every challenge is the same shape: **a value moves from a zone the user controls into a zone that makes decisions.** The email field enters a SQL string. The basket id enters a lookup. The review text enters the admin page's HTML. The image URL enters a server-side fetch. The chatbot message enters a prompt.

When you get stuck, draw the boundary. Ask two questions:

1. Which value am I controlling?
2. Which decision does the server make with it, and what would it take for that decision to be wrong?

![Request and response path through an intercepting proxy, with one parameter changed per send](/diagrams/juice-shop-http-interception.svg "Figure 2 — Interception turns a click into a repeatable request. Change one value, read the status, then read the body.")

### Running Juice Shop safely

#### Option A — Docker (recommended)

```bash
# Pull the current image and publish the port on loopback only.
docker run --rm -d \
  --name juice-shop \
  -p 127.0.0.1:3000:3000 \
  -v juice-data:/juice-shop/data \
  bkimminich/juice-shop

# Confirm it is up.
curl -s http://127.0.0.1:3000/rest/admin/application-version | jq
```

Three details in that command are deliberate:

- `127.0.0.1:3000:3000` binds the port to loopback. Without the address, Docker publishes on all interfaces, and on a laptop connected to a shared network that is an exposed vulnerable app.
- `--rm` keeps failed experiments from accumulating containers.
- `-v juice-data:/juice-shop/data` is optional. Keep it if you want progress to survive a container restart; delete it with `docker volume rm juice-data` when you want a clean score board.

Docker Compose is easier to reason about once you add tools:

```yaml
services:
  juice-shop:
    image: bkimminich/juice-shop
    ports:
      - "127.0.0.1:3000:3000"
    volumes:
      - juice-data:/juice-shop/data
    restart: unless-stopped

volumes:
  juice-data:
```

```bash
docker compose up -d
docker compose logs -f juice-shop   # wait for "Server listening on port 3000"
```

#### Option B — Node from source

```bash
git clone https://github.com/juice-shop/juice-shop.git
cd juice-shop
npm ci
npm start
```

Use this when you want to read the server code beside the running app. The guide's code-analysis challenges are much easier when `routes/`, `models/` and `data/` are one editor tab away. Pin a release tag (`git checkout v19.x.x`) so that payload notes stay reproducible.

#### Option C — the public demo

`https://demo.owasp-juice.shop` exists for a quick look. Treat it as shared: do not run denial-of-service payloads, do not upload large or malicious files, do not attempt real-world data theft, and expect other people to have changed shared state. For a writeup you intend to publish, reproduce everything locally.

![Isolated lab topology: workstation, loopback Docker container, private bridge network, optional volume](/diagrams/juice-shop-lab-topology.svg "Figure 3 — A lab is a boundary, not a mood. One published loopback port, no real accounts, and a volume you can delete.")

#### Lab hygiene checklist

- [ ] The app is reachable only at `127.0.0.1` (or inside a VM network you control).
- [ ] You are using a browser profile with no saved passwords, no email session and no password manager autofill.
- [ ] You know how to reset: `docker compose down -v`, or delete the database file.
- [ ] Your notes record the image tag or commit, so a payload can be tied to a version.
- [ ] You are not testing a third-party deployment you do not own.

### Rules of engagement, even in a lab

Juice Shop is a toy, but the reflexes you build here transfer directly to paid work, so practise the professional version from day one:

1. **Scope is written, not assumed.** Here it is one container on your machine. In a real engagement it is a list of hosts, a time window and a set of excluded techniques.
2. **Stop at proof.** You do not need to dump every row of a table to prove injection. One row, or a schema string, is enough. The same restraint applies to denial-of-service and file-write challenges: prove the primitive, do not wreck the instance.
3. **Handle data as if it were real.** Screenshots of user emails and password hashes are still sensitive in a report. Redact hashes and tokens in published writeups, even when they are fake.
4. **Separate the exploit from the fix.** A finding without a root cause and a remediation is a party trick. The companion guide's own structure pushes you toward fixes; follow it.
5. **Do not carry payloads across targets.** A payload that works here is evidence about this code, not a licence to try it elsewhere.

> [!WARNING]
> Several challenges write files, execute code or make the server sleep. Run them only on a disposable local instance. If the container holds anything you care about, you have configured the lab wrong.

### Walking the happy path

The companion guide calls this "the happy path": use the shop as a customer before you attack it. Do it slowly, with DevTools open on the Network tab, and keep a scratch note.

1. **Register an account.** Use a throwaway email such as `student+lab1@example.test`. Watch the `POST /api/Users` request and its response. Notice whether the response includes fields you did not send.
2. **Search for a product.** The search box issues `GET /rest/products/search?q=...`. Watch how the URL encodes the term, and whether the whole catalogue was already loaded on page load.
3. **Add something to the basket.** Two requests appear: one creates a basket item, one updates the basket total. Write down the `BasketId` and `ProductId`.
4. **Change a quantity and remove an item.** Note which endpoint uses `PUT` and which uses `DELETE`, and whether the item id is in the path or the body.
5. **Check out.** The checkout flow creates an order and a delivery record. Note the order confirmation id; it becomes a URL parameter later.
6. **Track the order.** The tracking page reads an id from the query string and displays it. That reflection point is the Reflected XSS challenge.
7. **Post a review.** You can review a product you never bought. Read the request body: it contains a `ProductId`, a `message` and, in some versions, a `BasketId`.
8. **Submit a complaint.** The form allows a file upload and returns a complaint record. The upload endpoint is used by the XXE, deserialization and upload-validation challenges.
9. **Open the photo wall and the About page.** Both expose content that later challenges use: image metadata, forgotten links and the privacy policy.

Write down, for each flow: the method, the path, the body fields, the response fields and the status code. That table is your attack surface inventory. You will use it in every later part.

![Six-step challenge loop: happy path, score board, pick one, recon, exploit, explain](/diagrams/juice-shop-challenge-loop.svg "Figure 4 — The loop that keeps a 118-challenge app from becoming a checklist. Explanation feeds the next observation.")

### Reading traffic: DevTools first, proxy second

You can solve a surprising number of challenges with the browser alone.

**DevTools → Network** shows the request the UI made. Right-click a request and choose *Copy as cURL* to replay it in a terminal. The *Response* tab shows JSON before the UI formats it, which is often where leaked fields appear.

**DevTools → Sources / Search** lets you search `main.js` for strings such as `path:`, `admin`, `score-board`, `campaign` and `redirect`. Minified code is still readable enough to reveal routes and hard-coded values.

**Burp Suite** (or ZAP) earns its place when you need to:

- modify a request after the client has validated it;
- replay the same request with a different token;
- compare two responses side by side;
- fuzz a parameter with Intruder or Repeater;
- inspect requests that the UI never sends, such as `PATCH` or `OPTIONS`.

Configure the browser to proxy through Burp, install Burp's CA certificate, and scope the proxy to `127.0.0.1:3000` so unrelated traffic stays out of your history.

A clean replay discipline:

```http
GET /rest/products/search?q=apple HTTP/1.1
Host: 127.0.0.1:3000
Accept: application/json
Authorization: Bearer <your token>
```

Change one thing. Send. Read the status line before the body. If the response is an HTML error page, read the error: Juice Shop's verbose errors are a teaching feature and a real-world anti-pattern.

### Finding the score board

The score board is the challenge tracker built into the app. It lists every challenge by category, shows difficulty, and marks what you have solved. It is also itself a challenge (*Score Board*, Miscellaneous).

There are three reliable ways to reach it:

1. Navigate directly to `http://127.0.0.1:3000/#/score-board`.
2. Open the side navigation and choose **Score Board** (present in current releases).
3. Search `main.js` for `score-board` and follow the route definition.

If `/#/score-board` returns the shop but no board, try `http://127.0.0.1:3000/score-board`; routing differs slightly between releases and between the `/#/` and history-API modes.

The board gives you:

- **Category filters** — the same 16 categories used in this series.
- **Difficulty stars** — one star is a warm-up, six stars is a research project.
- **Tutorial mode** — a guided overlay on the running app, useful when a hint is better than a solution.
- **Progress and continue code** — a portable string that restores solved challenges after a reset. Store it with your notes, not in a public gist.
- **Reset** — wipes local progress. Take a screenshot or export the continue code first.

> [!TIP]
> Use the score board as a syllabus, not a slot machine. Pick one category, read its challenges, and predict the likely boundary before you open any hint. The prediction is the skill; the green tick is only feedback.

### How this series is organised

| Part | Categories covered | Challenges |
| --- | --- | --- |
| **Part 1** (this page) | Architecture, lab, happy path, score board | — |
| **Part 2** | Injection, Broken Authentication | 24 |
| **Part 3** | Sensitive Data Exposure, XXE, Improper Input Validation | 31 |
| **Part 4** | Broken Access Control, Security Misconfiguration, XSS | 27 |
| **Part 5** | Insecure Deserialization, Vulnerable Components, Security through Obscurity, Unvalidated Redirects, Broken Anti-Automation, Cryptographic Issues, Observability Failures, Miscellaneous, Parts III–V | 36 |

Every challenge entry uses the same four-part shape:

- **Beginner concept** — what the vulnerability class is, in plain language.
- **Recon and observation** — where to look before sending anything.
- **Step by step** — the smallest reproducible actions or request.
- **Root cause and remediation** — why the code allows it and what removes the class.

Some entries are deliberately shorter than others. A challenge whose solution is "read the privacy policy" does not need a payload; a challenge that requires JWT key confusion does. The depth follows the concept, not the star rating.

### Ten habits before the first payload

1. Read the error message before you read the hint.
2. Change one variable per request.
3. Copy the raw request into your notes before it succeeds.
4. Check both `/rest` and `/api` for the same object.
5. Look for the id you are *not* supposed to control.
6. Test with two accounts, not one.
7. Read `main.js` when the UI hides a route.
8. Enumerate `/ftp` when a challenge mentions a file.
9. Treat every challenge as a code-review prompt: find the line that trusts you.
10. Stop at proof, then write the fix.

## Master — Advanced edge cases, chaining and defense

Mastering the lab means treating it like a real single-page app. Read the JavaScript bundles to discover API endpoints and hidden routes. Compare what the UI prevents with what the API allows. Run the app in a dedicated container and network, back up your progress and never expose it publicly. Use the score board to measure coverage, then revisit solved challenges to explain the root cause and fix. Part 1 gives you the map; later parts explore each vulnerability class in depth.

### Lab safety rules

- Bind Juice Shop to localhost or an isolated lab network and never port-forward it to the internet.
- Use separate browser profiles and test accounts; do not reuse real passwords.
- Reset or destroy the container when finished so vulnerable state is not left running.

### Common beginner mistakes

- Exposing a deliberately vulnerable app to the public internet.
- Testing only the visible UI and ignoring the API requests underneath.
- Skipping the happy path, so you cannot tell what normal looks like.
- Using real email addresses or passwords in a lab account.

### References

- Pwning OWASP Juice Shop — [companion guide](https://pwning.owasp-juice.shop/companion-guide/latest/index.html)
- OWASP Juice Shop — [project site](https://owasp-juice.shop/) and [source](https://github.com/juice-shop/juice-shop)
- OWASP Web Security Testing Guide — [WSTG](https://owasp.org/www-project-web-security-testing-guide/)
- OWASP Application Security Verification Standard — [ASVS](https://owasp.org/www-project-application-security-verification-standard/)

> [!TIP]
> Continue with [Part 2: injection and broken authentication](/writeups/owasp-juice-shop/owasp-juice-shop-part-2-injection-and-authentication).
