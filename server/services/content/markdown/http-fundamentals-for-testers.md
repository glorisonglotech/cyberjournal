## Know — Foundations and terminology

HTTP is the request-response protocol of the web. Every test ultimately changes an HTTP message and observes the reply. For testers, the important parts are methods, status codes, headers, bodies, caching, content negotiation, connections and how proxies normalise or rewrite messages. Small protocol details often become security findings.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Idempotent method** | A method that can be repeated with the same intended effect, such as GET, PUT or DELETE (not always true in practice). |
| **Status code** | A three-digit result: 200 OK, 201 Created, 301/302 redirect, 401 unauthenticated, 403 forbidden, 404 missing, 405 method not allowed, 429 too many requests, 500 server error. |
| **Host header** | Names the site the client wants; essential for virtual hosting and sometimes trusted unsafely by apps. |
| **Cache-Control** | Directives such as no-store, private, max-age that determine whether a response can be cached. |
| **Content negotiation** | Choosing a representation through Accept, Accept-Language, Accept-Encoding and Content-Type. |
| **Hop-by-hop header** | A header that applies to one connection, such as Connection or Transfer-Encoding, not the end-to-end message. |

### The protocol is the attack surface

Every request carries assumptions: which method, which host, which credentials,
which cache. Servers and intermediaries disagree about those assumptions, and
disagreement is exploitable.

HTTP (Hypertext Transfer Protocol) is the foundation of the web. Every time you visit a website, your browser sends HTTP requests to a server, and the server responds with HTTP responses. Understanding HTTP deeply is essential for security testing because vulnerabilities often live in how HTTP is handled.

### Learning objectives

By the end of this tutorial you will be able to:

- Describe the request/response lifecycle including intermediaries.
- Predict behaviour from method and status semantics.
- Explain caching, content negotiation and connection handling.
- Recognise where proxy and framework interpretations diverge.
- Understand how HTTP features can become security issues.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **Terminal basics:** Complete "Terminal basics for beginners" to be comfortable with the command line.
- curl.
- A browser with DevTools.
- One lab target.

## Understand — How it works under the hood

A server identifies the target resource from method, path and Host, then applies routing, authentication and application logic. Intermediaries may cache responses, add forwarded headers or normalise paths. Status codes are hints, not guarantees: some apps return 200 with an error body, others return 403 when they mean 404. Caching becomes a vulnerability when a shared cache stores a personalised response. Content negotiation can reveal internal formats. HTTP/2 and connection reuse change how requests are framed. Understanding the protocol helps you see where a proxy and an app may disagree about the same message.

### How it works, step by step

1. **Send a baseline request.** Use curl -i or Burp and read the request and full response.
2. **Vary one part.** Change method, path, header or body and compare.
3. **Inspect intermediaries.** Look for Via, Server, Age, X-Cache and forwarded headers.
4. **Test protocol edges.** Check duplicate headers, path normalisation, encodings and content types.
5. **Record the exact exchange.** Save raw requests and responses for reproduction.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is HTTP?

HTTP is a protocol for transferring data over the internet. It defines how messages are formatted and transmitted, and what actions web servers and browsers should take in response to various commands.

**Key concepts:**
- **Client:** The browser or application making the request (your computer).
- **Server:** The computer responding to the request (the website's server).
- **Request:** What the client sends to the server.
- **Response:** What the server sends back to the client.
- **Intermediaries:** Proxies, CDNs, load balancers that sit between client and server.

**Why HTTP matters for security:**
- Many vulnerabilities are in how HTTP is handled (request smuggling, cache poisoning, etc.).
- Understanding HTTP helps you understand what data is being sent and received.
- Security controls often rely on HTTP headers and methods.

### The lifecycle

```text
client -> proxy/CDN -> load balancer -> application -> database
```

Each hop may rewrite headers, normalise paths or cache responses. A request that
looks identical in the browser can arrive differently at the application.

### Methods

| Method | Safe | Idempotent | Notes |
| --- | --- | --- | --- |
| GET | yes | yes | Must not change state |
| HEAD | yes | yes | Headers only; sometimes bypasses checks |
| POST | no | no | Creates or submits |
| PUT | no | yes | Replaces a resource |
| PATCH | no | no | Partial update |
| DELETE | no | yes | Removes |
| OPTIONS | yes | yes | Capabilities, CORS preflight |

Test method handling explicitly:

```bash
for m in GET POST PUT PATCH DELETE OPTIONS; do
  printf '%-8s ' "$m"
  curl -s -o /dev/null -w '%{http_code}\n' -X "$m" https://target.example/api/users/1
done
```

A `DELETE` that succeeds with a normal user token is a finding.

### Status codes in practice

| Code | Testing meaning |
| --- | --- |
| 200 | Success; verify the body belongs to the caller |
| 201 | Created; check what was created and for whom |
| 204 | No content; state change happened |
| 301/302/307/308 | Redirect; note method preservation |
| 400 | Shape rejected; try variants |
| 401 | No valid credentials |
| 403 | Authenticated, not allowed |
| 404 | May hide an existing protected resource |
| 405 | Method not allowed; try others |
| 429 | Rate limited; note the key |
| 500 | Error; often leaks detail |

### Headers as contracts

| Header | Contract |
| --- | --- |
| `Host` | Which virtual host |
| `Content-Type` | How to parse the body |
| `Content-Length` | Body size |
| `Transfer-Encoding` | Chunked framing |
| `Authorization` | Credentials |
| `Cookie` | Ambient credentials |
| `Origin` | Initiating origin |
| `Referer` | Previous page |
| `Cache-Control` | Storage rules |
| `Vary` | Cache key dimensions |

Request smuggling lives in `Content-Length` / `Transfer-Encoding` disagreements.
Cache poisoning lives in `Vary` and unkeyed headers. Both start with reading these
headers carefully.

### Caching

```http
Cache-Control: public, max-age=300
Vary: Accept-Encoding
```

- `public` responses may be stored by shared caches.
- `private` restricts to the browser.
- `no-store` forbids storage.
- `Vary` defines which request headers separate cache entries.

Test: request the same URL with two sessions and compare `Age`, `X-Cache` or
`CF-Cache-Status`. Identical cached content across users is a data exposure bug.

### Content negotiation

```http
Accept: application/json
```

Changing `Accept` or appending `.json` can reveal an API view of a page with more
fields. Test:

```bash
curl -s -H 'Accept: application/json' https://target.example/account
curl -s https://target.example/account.json
```

### Connections and HTTP/2

- HTTP/1.1 keep-alive allows request smuggling via framing.
- HTTP/2 uses binary framing; downgrade paths can reintroduce ambiguity.
- Proxies may speak different versions on each side.

```bash
curl --http2 -sI https://target.example/
```

### Encoding and normalisation

| Layer | May normalise |
| --- | --- |
| Browser | URL encoding |
| CDN | Path decoding, case |
| Framework router | Trailing slash, dot segments |
| Application | Query parsing |

Test the same logical path in several encodings:

```bash
for p in '/admin' '/%61dmin' '/admin/' '//admin' '/./admin' '/admin%2f..%2fadmin'; do
  printf '%-18s ' "$p"
  curl -s -o /dev/null -w '%{http_code}\n' "https://target.example$p"
done
```

## Master — Advanced edge cases, chaining and defense

Advanced testers think in terms of parsers and trust boundaries. They test request smuggling where front-end and back-end disagree about Transfer-Encoding or Content-Length, host header injection in password resets, cache poisoning through unkeyed headers, and method override tricks. They know HTTP/2 pseudo-headers and connection coalescing. They detect when a WAF blocks a payload but the origin would accept an encoded variant. They use tools such as curl, Burp and h2c to confirm behaviour at the wire level, not just in a browser.

### Defense and remediation

- Normalise and validate requests consistently at the edge and application, rejecting ambiguous headers.
- Set explicit cache rules for authenticated responses and never cache on unkeyed user input.
- Return correct status codes and avoid exposing internal details through headers or error formats.

### Common mistakes

- Ignoring `HEAD` and `OPTIONS` when testing access control.
- Assuming a 404 means no resource.
- Treating redirects as equivalent to the destination response.
- Missing cache behaviour on authenticated pages.
- Forgetting that the proxy may alter headers before the app sees them.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Raw requests | curl |
| Interception | Burp Suite |
| Header analysis | DevTools |
| HTTP/2 testing | curl `--http2`, nghttp2 |

### Practice lab

1. Send all seven methods to one endpoint and record status codes.
2. Compare a page with `Accept: text/html` and `application/json`.
3. Check whether an authenticated page is cacheable.
4. Request one protected path in five encodings.
5. Explain the response differences in terms of intermediaries.

### Further reading

- RFC 9110 — HTTP semantics.
- RFC 9111 — HTTP caching.
- RFC 9113 — HTTP/2.
- PortSwigger — request smuggling research.
