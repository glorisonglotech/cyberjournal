## Brute force is a last resort with a cost

Hydra and John the Ripper are password auditing tools. They are fast, they are
noisy, and they can lock accounts or trigger alerts. Use them when you have a
specific service, a wordlist and a reason — not as a first move.

This tutorial covers when each tool fits, how to build a wordlist, and how to
run an audit without breaking the target.

## Learning objectives

- Decide between Hydra (online) and John (offline).
- Build a targeted wordlist instead of using rockyou blindly.
- Run Hydra against a lab service safely.
- Crack a hash with John and read the output.
- Know the ethical and operational limits.

## Prerequisites

- Hydra and John the Ripper installed.
- A lab service with a known weak password (SSH, FTP, HTTP form).
- A wordlist: `rockyou.txt` or a custom one.
- Permission to test the target.

## Step 1 — Choose the right tool

| Tool | What it attacks | When to use it |
| --- | --- | --- |
| Hydra | Online services (SSH, FTP, HTTP, SMB) | You have a login prompt and a wordlist |
| John | Offline hashes (password files, dumps) | You have a hash and want to crack it locally |

Hydra sends login attempts over the network. John works on a hash file you
already have. Do not use Hydra on a hash; do not use John on a live service.

## Step 2 — Build a wordlist

A good wordlist is small and relevant. Start with the target's context:

- Company name, product name, season, year.
- Common passwords (`password`, `123456`, `letmein`).
- Mutations: `Password1!`, `Summer2026`, `Target!2026`.

Tools to generate mutations:

```bash
cewl -d 2 -m 5 -w words.txt https://target.local
```

`cewl` crawls a site and extracts words. Combine it with `hashcat` rules or
`john --wordlist --rules` for mutations.

For a quick test, use a small list:

```bash
printf 'password\n123456\nadmin\ntarget\n' > small.txt
```

## Step 3 — Run Hydra against SSH

Hydra's syntax is `hydra -l user -P wordlist service://target options`.

```bash
hydra -l admin -P small.txt ssh://target.local -t 4 -f
```

Flags:

- `-l admin` single username.
- `-P small.txt` password list.
- `-t 4` four parallel tasks (keep it low to avoid lockouts).
- `-f` stop on first success.

Expected output when it finds a password:

```text
[22][ssh] host: target.local   login: admin   password: password
```

If it finishes with `[STATUS] attack finished`, no password matched.

## Step 4 — Run Hydra against an HTTP form

HTTP forms need a module that knows how to submit credentials. For a POST form:

```bash
hydra -l admin -P small.txt target.local http-post-form "/login:username=^USER^&password=^PASS^:Invalid"
```

The string after the URL tells Hydra:
- `/login` the path.
- `username=^USER^&password=^PASS^` the form fields, with `^USER^` and `^PASS^` placeholders.
- `Invalid` the failure string; if the response contains this, the attempt failed.

This is fiddly. Use Burp Suite to capture the exact request first, then translate
it into Hydra's format.

## Step 5 — Crack a hash with John

John reads a hash file and tries wordlist entries. First, identify the format:

```bash
john --format=raw-md5 hash.txt
```

Or let John guess:

```bash
john hash.txt
```

Run with a wordlist and rules:

```bash
john --wordlist=small.txt --rules hash.txt
```

Show cracked passwords:

```bash
john --show hash.txt
```

Expected output:

```text
admin:password
```

## Step 6 — Rate limiting and lockouts

Hydra is fast; services are not. To avoid lockouts:

- Use `-t 1` or `-t 2` for sensitive services.
- Add `-w 5` to wait 5 seconds between attempts.
- Stop on first success (`-f`).
- Do not run Hydra against a production login page without explicit permission.

Many services lock after 5-10 failures. A wordlist of 1000 passwords will lock
the account before it finishes.

## Step 7 — When to stop

Password auditing has diminishing returns. Stop when:

- You have a working credential and can prove access.
- The wordlist is exhausted and the account is locked.
- The service rate-limits you to a crawl.
- You have spent more time than the finding is worth.

A locked account is a finding in itself (no rate limiting), but it is not a
password compromise.

## Common mistakes

- Using rockyou against a service with account lockout.
- Running Hydra with `-t 16` and triggering an IDS.
- Forgetting `-f`, so Hydra keeps trying after success.
- Using John on a live service (it cannot; it needs a hash file).
- Reporting a cracked hash without noting the wordlist and rules used.

## Practice lab

1. Create a small wordlist with 10 likely passwords.
2. Run Hydra against a lab SSH service with `-t 2 -f`.
3. Capture an HTTP login form in Burp and translate it into a Hydra command.
4. Hash a password with `openssl passwd -1` and crack it with John.
5. Note how many attempts it took and whether the service locked.

## Further reading

- Hydra manual — `man hydra`
- John the Ripper documentation — https://www.openwall.com/john/
- Hashcat — https://hashcat.net/hashcat/
- OWASP Authentication Cheat Sheet — https://cheatsheetseries.owasp.org/
