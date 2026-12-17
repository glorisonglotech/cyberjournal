## Know — Foundations and terminology

Bash is a shell and scripting language. A script is a file of commands that runs from top to bottom, with variables, conditionals, loops and functions. Security work constantly generates text: host lists, scan output, HTTP status codes, log lines. Bash is good at starting tools, passing arguments and connecting commands with pipes so you can turn raw output into usable results without manual copying.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Shebang** | The first line #!/usr/bin/env bash tells the system which interpreter runs the script. |
| **Variable expansion** | Replacing $name with its value; double quotes preserve spaces and prevent globbing. |
| **Exit status** | A number ($?) returned by a command; 0 means success, non-zero usually means failure. |
| **Pipeline** | A chain of commands where each command's stdout becomes the next command's stdin. |
| **xargs** | Reads items from stdin and supplies them as arguments to another command, optionally in parallel. |
| **set -euo pipefail** | Shell options that stop on errors, unset variables and failed pipeline stages. |

### The shell is a programming language

Bash is not just a place to type commands. It is a scripting language with
variables, loops, functions and pipes. Security work generates more text than
anyone can read by hand: nmap output, directory lists, HTTP responses. Bash
turns that text into a pipeline.

This tutorial covers the constructs that survive contact with real tool
output, and the quoting rules that prevent the most common bugs.

### Learning objectives

- Write a script that loops over targets and runs a tool.
- Parse `nmap`, `gobuster` and `curl` output with `grep`, `awk` and `sed`.
- Use pipes and `xargs` to parallelise safely.
- Avoid quoting and word-splitting bugs.

### Prerequisites

- A Linux shell (bash).
- `nmap`, `gobuster` or `ffuf`, `curl`, `grep`, `awk`, `sed`, `xargs`.
- A lab target or a list of lab targets.

## Understand — How it works under the hood

Bash parses a line into words after expansions. If a variable is unquoted, word splitting breaks paths with spaces and wildcard characters expand into filenames. Quoting controls this. Each command returns an exit code; conditionals test those codes. Pipes connect stdout to stdin in separate processes. A while read loop with input redirection stays in the current shell, while cat file | while read runs the loop in a subshell, so variable changes may disappear. These details cause most real-world script bugs.

### How it works, step by step

1. **Start small.** Write a script that sets variables and prints them with proper quoting.
2. **Read input.** Loop over a target file with while IFS= read -r line.
3. **Run tools safely.** Quote variables, check exit codes and save output under a timestamped folder.
4. **Parse output.** Use grep, awk or sed on line-oriented tool output, or switch to XML/JSON when possible.
5. **Harden.** Add set -euo pipefail, usage checks, limits on concurrency and cleanup on exit.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Step 1 — Variables and quoting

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

### Step 2 — Read input from a file

Most recon starts with a list of targets:

```bash
while read -r host; do
  echo "=== $host ==="
  nmap -Pn -sV --top-ports 100 "$host"
done < targets.txt
```

`read -r` reads a line without interpreting backslashes. The loop runs once
per line. Redirect input with `<`.

### Step 3 — Conditional checks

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

### Step 4 — Parse tool output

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

### Step 5 — Pipes and xargs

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

### Step 6 — A recon pipeline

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

### Step 7 — Functions and error handling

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

## Master — Advanced edge cases, chaining and defense

Experienced script writers know when Bash is the wrong tool. For complex JSON, XML, concurrency with state, retries or structured errors, Python is safer. In Bash they use arrays, mapfile, printf instead of echo for untrusted data, trap for cleanup, process substitution and xargs -0 for filenames with spaces. They never build shell commands by concatenating untrusted input; they pass arrays or use -- for filenames starting with dashes. They test scripts with shellcheck and realistic input containing spaces, quotes and empty lines.

### Script safety habits

- Quote every expansion and never eval untrusted data.
- Use set -euo pipefail, validate arguments and bound concurrency against targets.
- Keep credentials out of scripts and command-line arguments; read them from restricted files or the environment.

### Common mistakes

- Forgetting quotes around variables with spaces or globs.
- Using `cat file | while read` instead of `while read < file` (the pipe
  creates a subshell; variables set inside are lost).
- Running `xargs -P` with too high a value and overwhelming the target.
- Not checking exit codes, so a failed scan looks like an empty result.
- Hardcoding paths that only work on your machine.

### Practice lab

1. Write a script that reads `targets.txt` and runs `nmap -Pn -p 80,443` on
   each host.
2. Parse the output into a file listing `host:port` for open ports.
3. Add a second loop that runs `curl -sI http://host` for hosts with port 80
   open.
4. Parallelise with `xargs -P 5` and time the difference.
5. Add error handling so one failed host does not stop the script.

### Further reading

- Bash manual — `man bash`
- `grep`, `awk`, `sed` manuals.
- "The Linux Command Line" by William Shotts — free online.
