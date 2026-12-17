## Know — Foundations and terminology

Rate limiting restricts how often a client can perform an action, such as logging in, requesting a password reset or sending an OTP. A missing or bypassable limit is rarely valuable alone. It matters when it lets an attacker brute force a short code, enumerate users, stuff credentials or spam expensive actions. Testing rate limits means measuring the actual enforcement point and the impact of exceeding it.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Rate limit** | A cap on requests per identity, IP, session or endpoint over a time window. |
| **Account lockout** | Temporarily disabling an account after failed attempts; it stops brute force but enables denial of service. |
| **OTP** | A short one-time password, often four to eight digits, sent by SMS or email. |
| **IP spoofing headers** | Headers such as X-Forwarded-For that a proxy may trust to identify the client. |
| **Distributed brute force** | Spreading attempts across many IPs or sessions to stay below per-source limits. |
| **Credential stuffing** | Trying leaked username-password pairs, relying on reuse across sites. |

### Rate limits protect other controls

A login limit protects passwords. An OTP limit protects MFA. A search limit
protects data. When the limit can be bypassed, the control behind it is what
actually fails — which is why "no rate limit" alone is rarely the finding.

### Learning objectives

- Identify which endpoints need limits and what each limit protects.
- Test bypass classes: identity, transport and representation.
- Measure a bypass rather than assuming one.
- Write the finding around the resulting abuse path.

### Prerequisites

- A lab with OTP or login endpoints.
- Burp Intruder, ffuf, or a small script.
- Permission to send repeated requests.

## Understand — How it works under the hood

A rate limiter counts requests in a storage layer (memory, Redis or gateway config) keyed by something: IP address, user account, API key, session or a combination. It fails when the key is weaker than the protected action, when multiple servers keep separate counters, or when the attacker can change the key. If limits are per IP, rotating X-Forwarded-For or IPv6 addresses may bypass them. If limits are per session, creating sessions resets the count. If limits apply only to one route, an alternate route with the same action may skip them. Even a correct limit matters only if the protected secret is guessable.

### How it works, step by step

1. **Identify the protected action.** Choose a flow where volume enables an attack, such as OTP verification or login.
2. **Measure the baseline.** Send a few normal requests and record status codes and rate-limit headers.
3. **Find the key.** Change IP-like headers, session cookies, accounts and endpoints one at a time.
4. **Test the window and scope.** Try parallel requests, other methods, older versions and content types.
5. **Quantify impact.** Show how many guesses or requests are possible and what that unlocks, then stop.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Step 1 — Establish the limit

```bash
for i in $(seq 1 20); do
  curl -s -o /dev/null -w '%{http_code} ' \
    -X POST https://lab.example/api/otp/verify \
    -H 'Content-Type: application/json' \
    -d '{"code":"000000"}'
done; echo
```

Record when the response changes (429, captcha, lockout) and what the limit is
keyed on. Ten attempts per account is different from ten per IP.

### Step 2 — Bypass by identity

If the limit is keyed on something you control, you can rotate it.

| Key | Rotation idea |
| --- | --- |
| IP address | `X-Forwarded-For`, `X-Real-IP`, `Client-IP` |
| Account | Case or whitespace variants of the identifier |
| Session | New session per attempt |
| Device | New device identifier header |
| API key | Multiple free keys (check the policy) |

```bash
for ip in 10.0.0.$((RANDOM%250)); do :; done
```

```bash
seq 50 | while read -r i; do
  curl -s -o /dev/null -w '%{http_code} ' \
    -H "X-Forwarded-For: 10.0.0.$i" \
    -H 'Content-Type: application/json' \
    -d '{"code":"000000"}' \
    https://lab.example/api/otp/verify
done; echo
```

If the 429 never appears, the limit trusts a spoofable header.

> [!WARNING]
> Header rotation is noisy and can trip abuse detection. Keep request counts low
> and stop once the bypass is demonstrated.

### Step 3 — Bypass by representation

Servers normalise paths and identifiers inconsistently:

```text
/api/login
/api/login/
//api/login
/api/./login
/api/%6cogin
/api/login?x=1
```

If the limiter matches on the raw path and the router normalises it, each variant
may get its own counter. Test a handful, not hundreds.

Similarly for identifiers:

```text
victim@example.com
Victim@example.com
victim@example.com.
victim+1@example.com   (may deliver to the same inbox)
```

Case and trailing-character variants are the most common wins.

### Step 4 — Bypass by concurrency

Some limiters increment a counter after the request completes. Firing many
requests simultaneously can pass more attempts than the limit allows.

```bash
seq 30 | xargs -P 30 -I{} curl -s -o /dev/null -w '%{http_code}\n' \
  -X POST https://lab.example/api/otp/verify \
  -H 'Content-Type: application/json' \
  -d '{"code":"000000"}'
```

Count how many were processed versus rejected. That number is your evidence.

### Step 5 — Chain to impact

A bypass matters when it unlocks brute force:

| Endpoint | Space | Attempts needed (expected) |
| --- | --- | --- |
| 6-digit OTP | 1,000,000 | ~500,000 for 50% |
| 4-digit PIN | 10,000 | ~5,000 |
| Password | Dictionary | Depends on policy |

For a 6-digit OTP, a 10-attempt limit that can be bypassed is a practical account
takeover. For a 4-digit PIN with a 100-attempt limit, it is critical. For a
password with a strong policy and a 10-attempt limit, bypass alone may be
informational.

Quantify: requests per second, attempts per window, and the size of the secret
space. Do not actually brute force a real user's account.

## Master — Advanced edge cases, chaining and defense

Experienced testers look for logic-level bypasses rather than only header tricks: case variations, trailing spaces, Unicode normalisation, duplicate parameters, alternate content types, HTTP/2 connection reuse and parallel bursts. They know per-IP limits are weak against distributed sources and that account-based limits can be abused for denial of service. They assess OTP entropy: six digits is only one million values, so even a slow rate still matters. Defences combine multiple keys (account, IP, device, session), layered limits at edge and application, exponential backoff, CAPTCHA or risk scoring, and monitoring.

### Defense and remediation

- Rate-limit sensitive actions by account, IP, device and session, with both burst and long-window caps.
- Do not trust client-supplied forwarding headers unless a known proxy overwrites them.
- Use high-entropy OTPs, short expiry, attempt counters and monitoring for distributed abuse.

### The fix

- Key limits on server-side identity, not client headers.
- Apply limits at the edge and in the application (defence in depth).
- Count failures, not just requests, and lock the account after a threshold.
- Make OTPs single-use, short-lived, and bound to the session.
- Use exponential backoff and alerting.

### Common mistakes

- Reporting "no rate limit" without an abuse path.
- Testing with a spoofed header and assuming production trusts it.
- Sending thousands of requests and causing an incident.
- Missing per-account limits that exist behind a passing IP limit.
- Forgetting that CAPTCHA may trigger before a 429.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Sequential tests | curl loop |
| Parallel tests | xargs, turbo-intruder |
| Header rotation | Burp Intruder |
| Path variants | ffuf with a custom list |

### Practice lab

1. Measure the OTP attempt limit on a lab endpoint.
2. Rotate `X-Forwarded-For` and see whether the limit resets.
3. Test path normalisation variants against the same limiter.
4. Fire 30 parallel attempts and count processed requests.
5. Estimate the time to brute force a 4-digit PIN with the observed bypass.

### Further reading

- OWASP — Authentication and credential stuffing cheat sheets.
- PortSwigger Academy — Authentication labs with brute-force protection.
- OWASP API Security Top 10 — Unrestricted resource consumption.
