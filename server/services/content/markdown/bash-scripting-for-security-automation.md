## The shell is a programming language

Bash is not just a place to type commands. It is a scripting language with
variables, loops, functions and pipes. Security work generates more text than
anyone can read by hand: nmap output, directory lists, HTTP responses. Bash
turns that text into a pipeline.

This tutorial covers the constructs that survive contact with real tool
output, and the quoting rules that prevent the most common bugs.

## Learning objectives

- Write a script that loops over targets and runs a tool.
- Parse `nmap`, `gobuster` and `curl` output with `grep`, `awk` and `sed`.
- Use pipes and `xargs` to parallelise safely.
- Avoid quoting and word-splitting bugs.

## Prerequisites

- A Linux shell (bash).
- `nmap`, `gobuster` or `ffuf`, `curl`, `grep`, `awk`, `sed`, `xargs`.
- A lab target or a list of lab targets.

## Step 1 — Variables and quoting

```bash
TARGET="target.local"
PORTS="80,443,8080"

echo "Scanning $TARGET on $PORTS"
```

Quoting matters:

- `"$VAR"` preserves spaces and prevents word splitting.
- `'$VAR'` is literal; no expansion.
- `$VAR` unquoted splits on whitespace — usually a bug.

```bash
# Wrong: splits into two arguments
nmap -p $PORTS $TARGET

# Right: one argument
nmap -p "$PORTS" "$TARGET"
```

## Step 2 — Read input from a file

Most recon starts with a list of targets:

```bash
while read -r host; do
  echo "=== $host ==="
  nmap -Pn -sV --top-ports 100 "$host"
done < targets.txt
```

`read -r` reads a line without interpreting backslashes. The loop runs once
per line. Redirect input with `<`.

## Step 3 — Conditional checks

```bash
if [ -f "output.txt" ]; then
  echo "output exists"
else
  echo "missing"
fi
```

For command success:

```bash
if nmap -Pn -p 80 "$host" -oG - | grep -q "80/open"; then
  echo "$host has port 80 open"
fi
```

`grep -q` returns success if it finds a match, without printing. This is the
idiom for "did the tool find something?"

## Step 4 — Parse tool output

`nmap -oG` (grepable output) is designed for scripts:

```bash
grep "Ports:" nmap-output.gnmap | awk '{print $2, $NF}'
```

`awk` splits on whitespace by default. `$1` is the first field, `$NF` is the
last. For `gobuster` output:

```bash
grep "Status: 200" gobuster.log | awk '{print $1}' > found.txt
```

`sed` is for substitutions:

```bash
sed 's|http://||g' urls.txt | sort -u > clean-urls.txt
```

## Step 5 — Pipes and xargs

Pipes connect stdout to stdin:

```bash
cat targets.txt | while read -r host; do
  nmap -Pn -p 80 "$host"
done
```

`xargs` turns lines into arguments:

```bash
cat targets.txt | xargs -I{} -P 10 nmap -Pn -p 80 {}
```

`-P 10` runs 10 scans in parallel. `-I{}` replaces `{}` with each line.

## Step 6 — A recon pipeline

Put it together: scan, parse, probe.

```bash
#!/usr/bin/env bash
set -euo pipefail

TARGETS_FILE="${1:-targets.txt}"
OUT_DIR="recon-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT_DIR"

while read -r host; do
  [ -z "$host" ] && continue
  echo "[*] $host"
  nmap -Pn -sV --top-ports 100 -oG "$OUT_DIR/$host.gnmap" "$host"
  grep "Ports:" "$OUT_DIR/$host.gnmap" | awk '{print $2, $NF}' >> "$OUT_DIR/open-ports.txt"
done < "$TARGETS_FILE"

echo "[+] Done. Results in $OUT_DIR"
```

Run it:

```bash
chmod +x recon.sh
./recon.sh targets.txt
```

## Step 7 — Functions and error handling

```bash
scan_host() {
  local host="$1"
  nmap -Pn -p 80,443 "$host" -oG - | grep "Ports:" || true
}

export -f scan_host
cat targets.txt | xargs -I{} -P 5 bash -c 'scan_host "$@"' _ {}
```

`local` keeps variables inside the function. `|| true` prevents `set -e` from
killing the script when `grep` finds nothing.

## Common mistakes

- Forgetting quotes around variables with spaces or globs.
- Using `cat file | while read` instead of `while read < file` (the pipe
  creates a subshell; variables set inside are lost).
- Running `xargs -P` with too high a value and overwhelming the target.
- Not checking exit codes, so a failed scan looks like an empty result.
- Hardcoding paths that only work on your machine.

## Practice lab

1. Write a script that reads `targets.txt` and runs `nmap -Pn -p 80,443` on
   each host.
2. Parse the output into a file listing `host:port` for open ports.
3. Add a second loop that runs `curl -sI http://host` for hosts with port 80
   open.
4. Parallelise with `xargs -P 5` and time the difference.
5. Add error handling so one failed host does not stop the script.

## Further reading

- Bash manual — `man bash`
- `grep`, `awk`, `sed` manuals.
- "The Linux Command Line" by William Shotts — free online.
