## What happens when you visit a website

Every website is a conversation between your browser and a server. Understanding that conversation is the foundation of web security. This tutorial explains what happens when you type a URL and hit enter.

## Learning objectives

By the end of this tutorial you will understand:

- What a client and a server are.
- What a URL is and what its parts mean.
- What HTTP requests and responses are.
- What HTTPS is and why it matters.

## Prerequisites

None. This is the third tutorial in the beginner series.

## Client and server

The web is built on two roles:

| Role | What it is | Example |
| --- | --- | --- |
| **Client** | The device that asks for information | Your phone, your laptop |
| **Server** | The device that provides information | A computer in a data center |

When you visit a website:
1. Your browser (the client) sends a request to a server.
2. The server processes the request and sends back a response.
3. Your browser displays the response as a web page.

## What is a URL?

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

## HTTP requests and responses

HTTP (Hypertext Transfer Protocol) is the language clients and servers use to talk.

### A simple request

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

### A simple response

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

### Common HTTP methods

| Method | What it does | Example use |
| --- | --- | --- |
| **GET** | Retrieve data | Viewing a page |
| **POST** | Submit data | Logging in, filling a form |
| **PUT** | Update data | Changing your profile |
| **DELETE** | Remove data | Deleting a post |

### Common status codes

| Code | Meaning | What it means for you |
| --- | --- | --- |
| **200** | OK | Success |
| **301/302** | Redirect | The page moved somewhere else |
| **404** | Not Found | The page does not exist |
| **500** | Server Error | Something went wrong on the server |

## What is HTTPS?

HTTPS is HTTP with encryption. The "S" stands for Secure.

### Why HTTPS matters

Without HTTPS, anyone between you and the server can see what you are sending: passwords, credit card numbers, messages.

With HTTPS, the data is encrypted. Only you and the server can read it.

**How to tell if a site uses HTTPS:**
- The URL starts with `https://`
- There is a padlock icon in the browser address bar

### What happens in HTTPS

1. Your browser and the server agree on an encryption key.
2. All data is encrypted before sending.
3. The server decrypts it, processes it, and encrypts the response.
4. Your browser decrypts the response.

## Cookies

A cookie is a small piece of data that a server sends to your browser. Your browser sends it back on every request to that server.

**What cookies are used for:**
- Keeping you logged in (session cookies).
- Remembering preferences (language, theme).
- Tracking you for advertising.

**Security concern:** If someone steals your session cookie, they can log in as you.

## What this means for security

Understanding HTTP is the foundation of web security because:

- Many attacks manipulate HTTP requests (changing data, adding headers).
- Many vulnerabilities are in how servers handle requests (SQL injection, XSS).
- HTTPS protects data in transit, but not on the server.

## Common mistakes

- Assuming HTTP is secure without HTTPS.
- Ignoring the status code (e.g., 404 means the page is gone, not that you need to try harder).
- Not understanding that the browser sends cookies automatically.

## Practice

No tools needed. Answer these questions:

1. What are the two main roles in web communication?
2. What are the parts of a URL?
3. What is the difference between GET and POST?
4. What does a 404 status code mean?
5. Why is HTTPS important?

## Further reading

- MDN Web Docs — excellent free resource on HTTP and web technologies.
- "HTTP: The Definitive Guide" by David Gourley (more advanced).
