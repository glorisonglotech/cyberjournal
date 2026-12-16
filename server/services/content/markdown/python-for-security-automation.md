## Python is the tester's glue

You do not need to be a software engineer to use Python for security work. The
standard library and `requests` cover most of what you automate: HTTP requests,
port checks, fuzzing loops and parsing responses. This tutorial gets you from
zero to a working port scanner and an API fuzzer.

## Learning objectives

- Make HTTP requests with `requests`.
- Scan ports with the `socket` module.
- Fuzz an endpoint with a wordlist.
- Parse JSON responses and handle errors.
- Structure a script with `argparse`.

## Prerequisites

- Python 3.8+ installed.
- `pip install requests` (or use the system package).
- A lab target you are allowed to test.

## Step 1 — Your first HTTP request

```python
import requests

resp = requests.get("http://target.local/", timeout=10)
print(resp.status_code)
print(resp.text[:200])
```

`requests` handles cookies, redirects and headers for you. For a POST:

```python
resp = requests.post(
    "http://target.local/login",
    data={"username": "admin", "password": "password"},
    timeout=10,
)
print(resp.status_code, resp.url)
```

## Step 2 — A port scanner with sockets

```python
import socket
import sys

def scan(host, ports):
    for port in ports:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(1)
        result = s.connect_ex((host, port))
        if result == 0:
            print(f"{host}:{port} open")
        s.close()

if __name__ == "__main__":
    host = sys.argv[1] if len(sys.argv) > 1 else "target.local"
    ports = [21, 22, 80, 443, 8080]
    scan(host, ports)
```

`connect_ex` returns `0` on success. This is a basic scanner; for speed use
`concurrent.futures` or `asyncio`.

## Step 3 — Fuzz an endpoint

```python
import requests

base = "http://target.local/api/users/"
for i in range(1, 100):
    url = f"{base}{i}"
    resp = requests.get(url, timeout=5)
    if resp.status_code == 200:
        print(f"{url} -> {resp.status_code} {len(resp.text)} bytes")
```

This is IDOR testing in ten lines. Add a wordlist for directory fuzzing:

```python
words = ["admin", "login", "api", "backup", "test"]
for word in words:
    url = f"http://target.local/{word}"
    resp = requests.get(url, timeout=5)
    if resp.status_code != 404:
        print(f"{url} -> {resp.status_code}")
```

## Step 4 — Parse JSON responses

```python
import requests

resp = requests.get("http://target.local/api/users/1", timeout=10)
data = resp.json()
print(data["username"], data["email"])
```

If the response is not JSON, `resp.json()` raises `ValueError`. Check first:

```python
if resp.headers.get("content-type", "").startswith("application/json"):
    data = resp.json()
```

## Step 5 — Handle errors and rate limits

```python
import requests
import time

for i in range(10):
    try:
        resp = requests.get("http://target.local/", timeout=5)
        print(i, resp.status_code)
    except requests.RequestException as e:
        print(i, "error:", e)
    time.sleep(0.5)
```

`requests.RequestException` catches timeouts, connection errors and HTTP errors.
Add `time.sleep` to avoid hammering the target.

## Step 6 — Use argparse for arguments

```python
import argparse
import requests

parser = argparse.ArgumentParser()
parser.add_argument("url")
parser.add_argument("--method", default="GET")
parser.add_argument("--data", help="POST data as key=value")
args = parser.parse_args()

if args.method == "POST":
    data = dict(kv.split("=", 1) for kv in args.data.split("&"))
    resp = requests.post(args.url, data=data, timeout=10)
else:
    resp = requests.get(args.url, timeout=10)

print(resp.status_code)
print(resp.text[:500])
```

Run it:

```bash
python3 script.py http://target.local/api/users/1
python3 script.py http://target.local/login --method POST --data "username=admin&password=password"
```

## Step 7 — A practical fuzzer

```python
import argparse
import requests

parser = argparse.ArgumentParser()
parser.add_argument("url")
parser.add_argument("wordlist")
args = parser.parse_args()

with open(args.wordlist) as f:
    words = [w.strip() for w in f if w.strip()]

for word in words:
    url = f"{args.url.rstrip('/')}/{word}"
    try:
        resp = requests.get(url, timeout=5)
        if resp.status_code != 404:
            print(f"{resp.status_code} {len(resp.text):6d} {url}")
    except requests.RequestException:
        pass
```

Run it:

```bash
python3 fuzzer.py http://target.local wordlist.txt
```

## Common mistakes

- Not setting a timeout, so a script hangs forever.
- Printing the entire response body and flooding your terminal.
- Using `requests` without checking status codes.
- Hardcoding credentials in the script.
- Running a fuzzer against a production site without permission.

## Practice lab

1. Write a script that fetches `http://target.local/` and prints the status
   code and first 200 characters.
2. Extend it to scan ports 1-1000 on a lab host.
3. Write a fuzzer that takes a URL and a wordlist and prints non-404 responses.
4. Add `argparse` so the script takes the target as an argument.
5. Add error handling and a 0.5-second delay between requests.

## Further reading

- `requests` documentation — https://requests.readthedocs.io/
- Python `socket` module — `man socket` or docs.python.org
- OWASP Testing Guide — API and web testing chapters.
