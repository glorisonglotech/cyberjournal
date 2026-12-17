## Know — Foundations and terminology

jq is a command-line processor for JSON. It reads JSON from a file or pipe, applies a filter you write, and prints the result. Security tools produce JSON constantly: Nmap XML converted to JSON, Nuclei and ffuf output, cloud CLI responses, API results, SIEM exports and HTTP responses from `curl`. jq lets you turn those nested documents into compact lines, tables, counts or new JSON for the next tool in a pipeline.

jq is the JSON counterpart to `grep`, `awk` and `sed`. Those text tools do not understand JSON structure: they break on nested objects, escaped quotes and multiline values. jq parses the document, so you can select fields by path, filter arrays, transform objects and handle missing data predictably.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| Filter | The jq expression that transforms input, such as `.data[].id`. |
| Identity (`.`) | Returns the input unchanged. |
| Object/array indexing | `.user.name` reads a property; `.[0]` reads the first array element; `.[]` iterates all elements. |
| Pipe (`|`) | Sends the output of one jq filter into the next. |
| `select()` | Keeps only values for which a condition is true, such as `select(.status == "open")`. |
| `map()` | Applies a filter to every element of an array and returns a new array. |
| `-r` raw output | Prints strings without JSON quotes, useful for shell pipelines. |
| `-c` compact output | Prints each JSON value on one line. |
| `-e` exit status | Sets exit code based on the last result (`false` or `null` exits non-zero), useful in scripts. |

## Understand — How it works under the hood

jq reads a stream of JSON values. For each value it evaluates the filter and writes each result as JSON. Dot access walks objects; brackets index arrays or look up dynamic keys. When a filter uses `.[]` on an array, it produces multiple outputs, one per element. When you build `{name: .name, port: .port}`, you create a new object. Pipes let you compose small transformations: select relevant items, reshape them, sort or count them, then format the output.

Error handling matters in automation. Missing fields return `null` rather than an error. Accessing a field on a non-object can error. In scripts, add `// empty` or `// "default"` to handle missing values, use `-e` to fail when no result matches, and use `-r` only when sending plain lines to another command. JSON quoting is essential: shell variables with spaces or quotes should be passed with `--arg`, not pasted into the filter.

### How it works, step by step

1. **Read the input.** Pipe JSON into jq or pass a file argument.
2. **Inspect its shape.** Use `jq 'keys'` and `jq '.[0]'` or `jq 'type'` to learn the structure.
3. **Select.** Filter objects or array elements with `.path`, `.[]` and `select()`.
4. **Reshape.** Build compact objects, arrays or TSV lines for the next step.
5. **Feed the next tool.** Use `-r` or `-c` with `while read` or `xargs`.

## Practice — Step-by-step walkthrough

> Use JSON from your own lab tools or public APIs. jq only reads text, but the data may contain secrets or personal information, so handle output files carefully.

### Step 1 — Install and test jq

```bash
jq --version
echo '{"host":"10.10.10.5","ports":[22,80,443],"open":true}' | jq '.'
```

```json
{
  "host": "10.10.10.5",
  "ports": [22, 80, 443],
  "open": true
}
```

On Debian or Ubuntu install with `sudo apt install -y jq`. The official binary is a single executable if you cannot use a package manager.

### Step 2 — Inspect structure before filtering

Start with a sample array of service objects:

```bash
cat > services.json <<'EOF'
[
  {"host":"10.10.10.5","port":22,"service":"ssh","open":true,"tags":["linux"]},
  {"host":"10.10.10.5","port":80,"service":"http","open":true,"tags":["web","nginx"]},
  {"host":"10.10.10.5","port":3306,"service":"mysql","open":false,"tags":[]}
]
EOF
jq 'type, length, keys' services.json
jq '.[0]' services.json
```

```text
"array"
3
["host","open","port","service","tags"]
```

`type` tells you array, object, string, number, boolean or null. `length` counts elements or keys. Do not guess paths before looking at one element.

### Step 3 — Select and reshape

```bash
jq '.[] | select(.open == true) | {host, port, service}' services.json
jq -r '.[] | select(.open) | "\(.host):\(.port) \(.service)"' services.json
```

```json
{"host":"10.10.10.5","port":22,"service":"ssh"}
{"host":"10.10.10.5","port":80,"service":"http"}
```

```text
10.10.10.5:22 ssh
10.10.10.5:80 http
```

`{host, port, service}` is shorthand for `{host: .host, port: .port, service: .service}`. String interpolation with `\(.field)` builds readable lines. `-r` removes quotes around the final string.

### Step 4 — Work with arrays and tags

```bash
jq -r '.[] | select(.tags | index("web")) | .port' services.json
jq -r '.[] | "\(.port) \(.tags | join(","))"' services.json
jq '[.[] | .tags[]] | unique' services.json
```

```text
80
22 linux
80 web,nginx
3306 
["linux","nginx","web"]
```

`index("web")` returns a number if present and `null` otherwise, which is truthy or falsy in `select`. `join` turns an array into a string. `unique` sorts and deduplicates.

### Step 5 — Parse real API JSON with curl

```bash
curl -sS https://api.github.com/repos/jqlang/jq/releases/latest |
  jq -r '{tag: .tag_name, published: .published_at, assets: [.assets[].name]}'
```

```json
{
  "tag": "jq-1.8.1",
  "published": "2026-06-01T12:00:00Z",
  "assets": ["jq-linux-amd64", "jq-macos-amd64", "..."]
}
```

For HTTP APIs that require a token, keep the token in an environment variable and avoid printing it in debug output:

```bash
curl -sS -H "Authorization: Bearer $TOKEN" https://api.example.test/v1/findings |
  jq -r '.items[] | select(.severity == "high") | [.id, .title, .asset] | @tsv'
```

`@tsv` escapes fields and separates them with tabs, which is safer than comma-separated output when fields contain spaces or commas.

### Step 6 — Use shell variables safely

Wrong:

```bash
host="10.10.10.5"
jq ".[] | select(.host == \"$host\")" services.json
```

A quote or backslash in `$host` breaks the filter. Use `--arg`:

```bash
host="10.10.10.5"
jq -r --arg h "$host" '.[] | select(.host == $h) | "\(.port) \(.service)"' services.json
```

For numbers use `--argjson port 80`, for JSON objects use `--argjson obj '{"a":1}'`. To pass raw file content use `--rawfile`. These options prevent injection into the jq program and handle escaping correctly.

### Step 7 — Use jq in an automation loop

```bash
#!/usr/bin/env bash
set -euo pipefail

curl -sS https://api.example.test/v1/hosts |
  jq -r '.hosts[] | select(.active) | "\(.ip) \(.name)"' |
  while read -r ip name; do
    echo "[*] checking $name ($ip)"
    curl -sS --max-time 5 -o /dev/null -w '%{http_code} %{url_effective}\n' "http://$name/" || true
  done
```

`jq` produces clean whitespace-separated lines, `read` splits them, and the loop processes each host. For values that may contain spaces, use `@tsv` and read with `IFS=$'\t' read -r col1 col2`. Use `jq -e` in conditions:

```bash
if curl -sS "$url" | jq -e '.status == "ok"' >/dev/null; then
  echo "healthy"
fi
```

### Step 8 — Convert between formats

jq cannot parse XML directly, but other tools produce JSON first:

```bash
nmap -Pn -sV -p 22,80,443 10.10.10.5 -oX - | nmap-xml-to-json > scan.json
jq -r '.nmaprun.host.ports.port[] | "\(.portid)/\(.protocol) \(.state.@state)"' scan.json
```

Cloud CLIs emit JSON natively:

```bash
aws ec2 describe-instances --output json |
  jq -r '.Reservations[].Instances[] | [.InstanceId, .State.Name, (.PublicIpAddress // "none")] | @tsv'
```

Use `//` to replace `null` with a default. That avoids empty fields in reports.

## Master — Advanced edge cases, chaining and defense

### Filters worth knowing

- `.[]?` iterates without error when the value is not an array or object, useful for unpredictable APIs.
- `to_entries[]` turns an object into `{key, value}` pairs, handy for iterating unknown keys.
- `group_by(.severity) | map({severity: .[0].severity, count: length})` summarises data.
- `sort_by(.port)`, `min_by`, `max_by` and `add` handle numbers and arrays.
- `paths(scalars)` lists every leaf path, useful for discovering secret-looking fields.
- `del(.password)` removes sensitive fields before printing or saving output.
- `walk(if type == "object" then del(.token) else . end)` recursively removes keys.
- `@base64` encodes fields; `@uri` URL-encodes them. Do not confuse encoding with encryption.
- `input_line_number` and `--slurp` help when processing line-delimited JSON or arrays across files.

### Robust scripts and edge cases

APIs return errors, empty arrays and unexpected shapes. Use `-e` to fail when no value matches, `// empty` to skip nulls and `try ... catch` for malformed input. If a response is HTML or plain text, piping to jq fails; check the Content-Type or save the response first. For large files, streaming mode (`--stream`) reduces memory, but most lab data is small enough to parse normally.

Redaction is a security control. Before saving tool output to notes or reports, pipe through jq to delete tokens, cookies, personal data and internal identifiers. For example:

```bash
curl -sS -H "Authorization: Bearer $TOKEN" "$API/findings" |
  jq 'del(.items[].evidence.cookie, .items[].evidence.authorization)' > findings-redacted.json
```

Check your filter against a sample first; a wrong path leaves secrets in place. Never rely on jq to make an unsafe file safe for public release without reviewing the result.

### Defensive and operational view

Automation pipelines should treat JSON output as untrusted. Validate structure, set timeouts on network calls, avoid `eval`, and pass values with `--arg`/`--argjson`. When jq feeds `xargs` or a shell loop, remember that filenames and URLs may contain spaces, quotes or newlines. Use NUL-delimited output where possible (`jq -j '...\u0000' | xargs -0`) or `@tsv` with `while IFS=$'\t' read -r`. Log the filter and input file hash for reproducibility, not just the final output.

### Common beginner mistakes

- Piping non-JSON text into jq and getting a parse error; check the input first.
- Building filters with unescaped shell variables; use `--arg`.
- Using `.[]` on an object when you expected an array, or forgetting `[]` when an API uses a wrapper such as `.data.items`.
- Relying on text tools such as `grep` to parse JSON instead of jq.
- Saving unredacted API responses into a notes repository.
- Using `-r` and then splitting lines on spaces when fields can contain spaces; use TSV or NUL delimiters.

### Practice lab

1. Create a JSON file with five hosts, open ports, services and tags.
2. Write filters to list open ports, count services, and output `host:port service` lines.
3. Use `--arg` to select a host passed as a shell variable safely.
4. Fetch a public JSON API with curl, extract three fields into TSV, and summarise counts by a category.
5. Build a loop that reads host names from jq output and sends one curl request per host with a timeout.
6. Take a JSON response containing token-like fields, redact them with jq and prove the fields are gone.

### Further reading

- jq manual: https://jqlang.org/manual/
- jq FAQ and cookbook: https://github.com/jqlang/jq/wiki/FAQ
- OWASP API Security Top 10: https://owasp.org/API-Security/
