## Know — Foundations and terminology

FFUF (Fuzz Faster U Fool) is a fast web fuzzer. You put the keyword FUZZ in a URL, header or body, give FFUF a wordlist, and it replaces the keyword with each line. It works for directories, files, parameters, values, virtual hosts and POST data. The core skill is not running FFUF; it is choosing a question, a wordlist and filters that make the results meaningful.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **FUZZ keyword** | The placeholder FFUF replaces with each wordlist entry; it can appear in URL, headers, cookies or data. |
| **Matcher (-mc/-ms/-mw/-ml)** | Rules that decide which responses to show, by status, size, words or lines. |
| **Filter (-fc/-fs/-fw/-fl)** | Rules that hide unwanted responses, such as baseline 404 size. |
| **Recursion (-recursion)** | Automatically fuzzing discovered directories with -recursion-depth. |
| **Rate (-rate)** | Requests per second; lower values are gentler and less detectable. |
| **Vhost fuzzing** | Changing the Host header or using a custom Host value to find virtual hosts on one IP. |

### One tool, four questions

FFUF fuzzes any position you can mark with `FUZZ`. That makes it useful for
directories, parameters, values, virtual hosts and request bodies — provided you
build filters that keep the output readable.

FFUF (Fuzz Faster U Fool) is a web fuzzing tool that can test many different inputs quickly. It works by replacing a marker (usually `FUZZ`) in a request with values from a wordlist, then sending the request and analyzing the response.

### Learning objectives

By the end of this tutorial you will be able to:

- Configure matchers and filters for a clean result set.
- Fuzz directories, parameters, values and virtual hosts.
- Save and reuse runs so findings are reproducible.
- Control rate to stay inside programme limits.
- Understand what fuzzing is and when to use it.

### Prerequisites

- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- **HTTP fundamentals:** Complete "HTTP fundamentals for testers" or "HTTP request/response analysis".
- **Terminal basics:** Complete "Terminal basics for beginners" to be comfortable with the command line.
- ffuf installed.
- SecLists wordlists.
- A baseline response for the target.

## Understand — How it works under the hood

FFUF sends one HTTP request per word and collects the responses. Without filters, a wildcard response or a uniform 404 creates pages of noise. You first send a random word to see the default response and then filter that status or size. For parameter discovery, you fuzz names and look for responses that differ from the baseline. For value fuzzing, you keep the parameter name and fuzz values such as IDs or usernames. For vhosts, the URL stays the same and the Host header changes. Output files let you analyse and rerun.

### How it works, step by step

1. **Define the question.** Are you looking for paths, parameters, values or virtual hosts?
2. **Get the baseline.** Send random values and note status, size, words and lines.
3. **Run with filters.** Use -mc all -fs <baseline-size> or status filters; cap -rate and threads.
4. **Review anomalies.** Inspect different status, size, time or redirect behaviour.
5. **Save and rerun.** Write JSON or CSV output and keep the exact command.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is fuzzing?

Fuzzing is the process of sending many different inputs to a system to see how it responds. In web security, fuzzing typically means testing many different paths, parameters, or values to find hidden endpoints or vulnerabilities.

**How FFUF works:**
1. You provide a template request with a `FUZZ` marker.
2. You provide a wordlist (a list of values to test).
3. FFUF replaces `FUZZ` with each value from the wordlist.
4. FFUF sends the request and records the response.
5. You filter the results to find interesting responses.

**Why fuzzing matters:**
- Developers often forget about hidden endpoints or parameters.
- Fuzzing can find things manual testing would miss.
- It is systematic and repeatable.
- It can be automated to save time.

**Types of fuzzing:**
- **Directory fuzzing:** Testing different paths to find hidden directories and files.
- **Parameter fuzzing:** Testing different parameter names to find hidden inputs.
- **Value fuzzing:** Testing different values for a known parameter.
- **Virtual host fuzzing:** Testing different Host headers to find hidden subdomains.

### Step 1 — Baseline and filters

```bash
curl -s -o /dev/null -w '%{http_code} %{size_download}\n' \
  https://target.example/does-not-exist-9182
```

```bash
ffuf -u https://target.example/FUZZ \
  -w wordlist.txt \
  -mc 200,204,301,302,401,403 \
  -fs 1240 \
  -rate 40
```

| Flag | Purpose |
| --- | --- |
| `-mc` | Match status codes |
| `-fc` | Filter status codes |
| `-fs` | Filter response size |
| `-fw` | Filter word count |
| `-fr` | Filter body regex |
| `-rate` | Requests per second |
| `-t` | Concurrency |

### Step 2 — Directories and files

```bash
ffuf -u https://target.example/FUZZ \
  -w raft-medium-directories.txt \
  -e .php,.bak,.zip,.json \
  -mc 200,301,302,401,403 \
  -rate 30 \
  -of json -o dirs.json
```

JSON output matters: it preserves size, words and status for later comparison, and
it is evidence you can reproduce.

### Step 3 — Parameters

Discover hidden query parameters:

```bash
ffuf -u 'https://target.example/api/search?FUZZ=test' \
  -w burp-parameter-names.txt \
  -mc all \
  -fs 812 \
  -rate 30
```

A different response size or status for one parameter name means the server treats
it differently. That is a lead, not a finding.

### Step 4 — Values

Once a parameter exists, fuzz its value:

```bash
ffuf -u 'https://target.example/api/users?id=FUZZ' \
  -w ids.txt \
  -mc 200 \
  -fr 'not found' \
  -rate 20
```

For authorisation testing, keep the session fixed and vary the ID; a 200 with data
for an ID you do not own is the finding.

### Step 5 — Virtual hosts

```bash
ffuf -u https://target.example/ \
  -H 'Host: FUZZ.target.example' \
  -w vhosts.txt \
  -fs 1240 \
  -rate 20
```

Filter by size because vhosts often return the same default page.

### Step 6 — POST bodies

```bash
ffuf -u https://target.example/api/login \
  -X POST \
  -H 'Content-Type: application/json' \
  -d '{"username":"FUZZ","password":"test"}' \
  -w users.txt \
  -mc all \
  -fs 96 \
  -rate 10
```

This is how user enumeration is measured at scale. Keep the rate low; login
endpoints are monitored.

### Step 7 — Reproducibility

```bash
ffuf ... -of json -o run-2026-11-15.json
```

Record in your notes:

```text
run: dirs.json
target: https://target.example
wordlist: raft-medium-directories.txt (20469 lines)
filters: -mc 200,301,302,401,403 -fs 1240
rate: 30/s
result: /admin (403), /backup.zip (200)
```

The next person — including future you — can rerun it.

## Master — Advanced edge cases, chaining and defense

Experts run several focused passes instead of one huge generic scan. They use SecLists wordlists chosen for the task, combine GET and POST fuzzing, and test both parameter names and values. They discover vhosts by comparing responses when Host changes, then verify DNS and scope. They understand auto-calibration (-ac) and its limits. They use -t for concurrency and -rate to protect targets. Defensively, consistent error handling and rate limiting reduce the value of fuzzing.

### Defense and remediation

- Return uniform errors and rate-limit repeated requests from one source.
- Avoid exposing hidden parameters or admin routes only through obscurity; enforce access control.
- Log and alert on high-volume requests with fuzzing-like patterns.

### Common mistakes

- Fuzzing without a baseline, then chasing soft 404s.
- Using default concurrency against a rate-limited scope.
- Forgetting `-fs` on a site that returns 200 for everything.
- Treating a parameter-name hit as a vulnerability.
- Losing output files, so the finding cannot be reproduced.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Fuzzing | ffuf |
| Wordlists | SecLists |
| JSON inspection | jq |
| Baseline | curl |

### Practice lab

1. Capture a baseline and run a directory scan with filters.
2. Discover one hidden parameter with a parameter wordlist.
3. Fuzz an ID parameter with two sessions and compare results.
4. Test three virtual host names on a lab IP.
5. Save the run configuration in your notes.

### Further reading

- ffuf wiki — matchers, filters, output formats.
- SecLists — wordlist selection.
- OWASP WSTG — content discovery and parameter testing.
