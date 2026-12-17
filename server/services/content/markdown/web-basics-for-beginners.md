## Know — Foundations and terminology

A website is a conversation between a browser (the client) and a server that stores or generates content. Every click, login and search sends a request; the server sends a response. Security bugs often appear at the boundary where a request becomes data or an action on the server. You need to understand URLs, HTTP methods, headers, cookies and HTTPS before testing them.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **URL** | The address of a resource: scheme, host, port, path and query string, such as https://shop.example/products?id=42. |
| **HTTP request** | A message from client to server with a method such as GET or POST, headers and sometimes a body. |
| **HTTP response** | The server's reply: a status code such as 200 or 404, headers and usually a body. |
| **Header** | Key-value metadata such as Content-Type, Cookie or Authorization. |
| **Cookie** | A small value the server asks the browser to store and send back on later requests. |
| **HTTPS** | HTTP sent over TLS, which encrypts traffic and authenticates the server's certificate. |

### What happens when you visit a website

Every website is a conversation between your browser and a server. Understanding that conversation is the foundation of web security. This tutorial explains what happens when you type a URL and hit enter.

### Learning objectives

By the end of this tutorial you will understand:

- What a client and a server are.
- What a URL is and what its parts mean.
- What HTTP requests and responses are.
- What HTTPS is and why it matters.

### Prerequisites

None. This is the third tutorial in the beginner series.

## Understand — How it works under the hood

Typing a URL makes the browser resolve the host name with DNS, open a TCP connection (and TLS for HTTPS) and send an HTTP request. The server matches method and path to a route, runs code such as searching a database, and returns a response. GET normally asks for data; POST normally submits data that changes state. Cookies solve a problem HTTP otherwise has: it is stateless. After login, the server sets a session cookie, and the browser attaches it to later requests so the server can recognise the user. If the server trusts any field in the request, or renders user input without encoding it, the boundary leaks.

### How it works, step by step

1. **Resolve.** Browser turns the host name into an IP address through DNS.
2. **Connect.** Browser opens a TCP connection and negotiates TLS for HTTPS.
3. **Request.** Browser sends method, path, headers, cookies and body.
4. **Process.** Server routes the request, checks the session and reads or writes data.
5. **Respond.** Server returns a status code, headers and body; the browser renders HTML and runs JavaScript.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Client and server

The web is built on two roles:

| Role | What it is | Example |
| --- | --- | --- |
| **Client** | The device that asks for information | Your phone, your laptop |
| **Server** | The device that provides information | A computer in a data center |

When you visit a website:
1. Your browser (the client) sends a request to a server.
2. The server processes the request and sends back a response.
3. Your browser displays the response as a web page.

### What is a URL?

A URL (Uniform Resource Locator) is an address on the web. It tells your browser where to go and what to ask for.

**Example:** `https://www.example.com/page?name=value#section`

Breakdown:

| Part | Example | What it means |
| --- | --- | --- |
| **Protocol** | `https://` | How to communicate (HTTP or HTTPS) |
| **Domain** | `www.example.com` | Which server to talk to |
| **Path** | `/page` | Which page on that server |
| **Query** | `?name=value` | Extra data sent to the server |
| **Fragment** | `#section` | A specific part of the page |

### HTTP requests and responses

HTTP (Hypertext Transfer Protocol) is the language clients and servers use to talk.

#### A simple request

When you visit `https://example.com`, your browser sends a request like this:

```http
GET / HTTP/1.1
Host: example.com
User-Agent: Mozilla/5.0
```

This says:
- **GET** — I want to retrieve a page.
- **/** — The path (the home page).
- **Host** — The domain.
- **User-Agent** — What browser I am using.

#### A simple response

The server sends back a response:

```http
HTTP/1.1 200 OK
Content-Type: text/html

<!DOCTYPE html>
<html>
  <body>
    <h1>Hello, world!</h1>
  </body>
</html>
```

This says:
- **200 OK** — Success, here is the page.
- **Content-Type** — This is HTML.
- The body — The actual web page.

#### Common HTTP methods

| Method | What it does | Example use |
| --- | --- | --- |
| **GET** | Retrieve data | Viewing a page |
| **POST** | Submit data | Logging in, filling a form |
| **PUT** | Update data | Changing your profile |
| **DELETE** | Remove data | Deleting a post |

#### Common status codes

| Code | Meaning | What it means for you |
| --- | --- | --- |
| **200** | OK | Success |
| **301/302** | Redirect | The page moved somewhere else |
| **404** | Not Found | The page does not exist |
| **500** | Server Error | Something went wrong on the server |

### What is HTTPS?

HTTPS is HTTP with encryption. The "S" stands for Secure.

#### Why HTTPS matters

Without HTTPS, anyone between you and the server can see what you are sending: passwords, credit card numbers, messages.

With HTTPS, the data is encrypted. Only you and the server can read it.

**How to tell if a site uses HTTPS:**
- The URL starts with `https://`
- There is a padlock icon in the browser address bar

#### What happens in HTTPS

1. Your browser and the server agree on an encryption key.
2. All data is encrypted before sending.
3. The server decrypts it, processes it, and encrypts the response.
4. Your browser decrypts the response.

### Cookies

A cookie is a small piece of data that a server sends to your browser. Your browser sends it back on every request to that server.

**What cookies are used for:**
- Keeping you logged in (session cookies).
- Remembering preferences (language, theme).
- Tracking you for advertising.

**Security concern:** If someone steals your session cookie, they can log in as you.

### What this means for security

Understanding HTTP is the foundation of web security because:

- Many attacks manipulate HTTP requests (changing data, adding headers).
- Many vulnerabilities are in how servers handle requests (SQL injection, XSS).
- HTTPS protects data in transit, but not on the server.

## Master — Advanced edge cases, chaining and defense

Once the basics are clear, you can reason about caching, content negotiation and state. A proxy or CDN may serve a cached response and hide what the server would do. The X-Forwarded-For header is supplied by the client unless a trusted proxy overwrites it. CORS is a browser rule, not server authentication. Cookie flags such as HttpOnly, Secure and SameSite decide whether scripts can read a cookie and when the browser sends it. Professionals inspect the full request and response, replay it with one change at a time, and record exactly what changed between the two responses.

### Defense and remediation

- Use HTTPS everywhere with valid certificates and mark cookies Secure and HttpOnly.
- Validate input on the server and encode output for the exact context where it is used.
- Apply Content Security Policy, SameSite cookies and security headers as extra layers, not as replacements for fixing code.

### Common mistakes

- Assuming HTTP is secure without HTTPS.
- Ignoring the status code (e.g., 404 means the page is gone, not that you need to try harder).
- Not understanding that the browser sends cookies automatically.

### Practice

No tools needed. Answer these questions:

1. What are the two main roles in web communication?
2. What are the parts of a URL?
3. What is the difference between GET and POST?
4. What does a 404 status code mean?
5. Why is HTTPS important?

### Further reading

- MDN Web Docs — excellent free resource on HTTP and web technologies.
- "HTTP: The Definitive Guide" by David Gourley (more advanced).
