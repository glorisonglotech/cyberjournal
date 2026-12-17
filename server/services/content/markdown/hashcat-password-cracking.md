## Know — Foundations and terminology

Hashcat is a fast offline password recovery and auditing tool. It takes a hash or a captured handshake and tests candidate passwords until one produces the same hash. Because the work happens on your own hardware, the target service sees no login attempts. That makes it powerful for measuring password strength after a hash dump or during an authorised lab.

Offline cracking does not break encryption. It only finds a password if the hash is from a fast, weak scheme, the password is in a wordlist or follows a predictable pattern, and the candidate generation covers it. Strong passwords, slow hashing algorithms and multi-factor authentication change the result.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| Hash | A one-way fingerprint of a password. The same password always gives the same hash for a given algorithm and salt. |
| Salt | Random data added to a password before hashing so two users with the same password get different hashes. |
| Hash mode (`-m`) | Hashcat's numeric identifier for the algorithm, such as `0` for MD5, `1000` for NTLM, `1800` for sha512crypt, `3200` for bcrypt. |
| Attack mode (`-a`) | How candidates are generated: `0` wordlist, `1` combinator, `3` brute force/mask, `6` wordlist plus mask, `7` mask plus wordlist. |
| Wordlist | A file of candidate passwords. |
| Rule | A transformation applied to wordlist entries, such as capitalising the first letter or appending digits. |
| Mask | A pattern describing character classes, such as `?u?l?l?l?d?d`. |
| Potfile | Hashcat's file of recovered hashes. `--show` reads it. |

## Understand — How it works under the hood

A password hash is computed by feeding the password and usually a salt into a hash function. The result is stored. When you crack, Hashcat generates candidate passwords, computes the same function with the stored salt and compares the output. A match means the candidate is the password. Hashcat runs this loop on CPU, GPU or both. GPUs are much faster for fast hashes such as MD5 and NTLM because they perform many independent computations at once. Slow hashes such as bcrypt and Argon2 deliberately require memory and many iterations, so GPU gains are smaller and cracking takes far longer.

Hashcat's speed is measured in hashes per second (H/s). A rate of billions per second on an old unsalted MD5 means almost any short password falls quickly. A rate of thousands per second on bcrypt means only weak or common passwords are likely to fall. Rules expand a small wordlist into many plausible variants, often beating a larger raw list. Masks test every combination in a known pattern, which is useful when you know a password policy or have partial information.

### How it works, step by step

1. **Identify the hash.** Inspect the format and length. Determine the correct mode with `hashcat --example-hashes` or the hashid tool.
2. **Prepare the hash file.** One hash per line, no extra labels or whitespace.
3. **Choose an attack.** Start with a targeted wordlist, then rules, then masks if you know the pattern.
4. **Run and monitor.** Watch speed, progress and recovered count. Start with a short run to estimate time.
5. **Record the result.** Store the recovered password securely and never put it in a report.

## Practice — Step-by-step walkthrough

> Use only hashes from a lab or an engagement where offline cracking is explicitly allowed. Never crack hashes from a real breach for fun, and never reuse recovered passwords.

### Step 1 — Install and check hardware

```bash
hashcat --version
hashcat -I
nvidia-smi
```

```text
CUDA API (CUDA 12.2)
* Device #1: NVIDIA GeForce RTX 3060, 12288/12288 MB, 3584MCU
OpenCL API (OpenCL 3.0 CUDA 12.2.79) - Platform #1 [NVIDIA Corporation]
```

If no GPU is available, Hashcat uses CPU OpenCL or you can use `--backend-ignore-cuda`. For CPU-only practice use smaller wordlists and expect slower speeds.

### Step 2 — Identify the hash mode

Examples of common lab hashes:

```text
5f4dcc3b5aa765d61d8327deb882cf99                          -> MD5 (mode 0)
8846f7eaee8fb117ad06bdd830b7586c                          -> NTLM (mode 1000)
$2y$10$...                                                 -> bcrypt (mode 3200)
$6$salt$...                                                -> sha512crypt (mode 1800)
```

```bash
hashcat --example-hashes -m 1000 | head -30
hashcat -h | grep -i -A2 "NTLM"
```

Mode 0 is unsalted MD5. Mode 1000 is Windows NTLM, fast and common in Active Directory dumps. bcrypt is slow; adjust expectations.

### Step 3 — Run a dictionary attack

Create a lab hash and wordlist:

```bash
printf 'password\n123456\nletmein\nSummer2026!\n' > words.txt
printf 'Summer2026!' | md5sum
# 8b1a9953c4611296a827abf8c47804d7  -
printf '8b1a9953c4611296a827abf8c47804d7\n' > hash.txt
hashcat -m 0 -a 0 hash.txt words.txt --potfile-path lab.pot
```

Example output:

```text
8b1a9953c4611296a827abf8c47804d7:Summer2026!
Status...........: Cracked
Hash.Mode........: 0 (MD5)
Time.Started.....: ...
Time.Estimated...: ...
```

Show the result later:

```bash
hashcat -m 0 hash.txt --show --potfile-path lab.pot
```

### Step 4 — Add rules to cover variants

Rules transform wordlist entries. A small rule file might contain:

```text
:
c
$2
$!
c $2
```

`c` capitalises the first letter, `$2` appends `2`, `$!` appends `!`. Run:

```bash
hashcat -m 0 -a 0 hash.txt words.txt -r /usr/share/hashcat/rules/best64.rule --potfile-path lab.pot
```

`best64.rule` applies common mangling. For targeted audits, write your own small rules that match the organisation's password policy. Rules are often more efficient than a huge wordlist because they generate plausible variants from company and season names.

### Step 5 — Mask attack for known patterns

If policy requires exactly one uppercase, three lowercase and two digits:

```bash
hashcat -m 0 -a 3 hash.txt ?u?l?l?l?d?d --potfile-path lab.pot --runtime 60
```

`?u` uppercase, `?l` lowercase, `?d` digit, `?s` symbol, `?a` all printable. `--runtime 60` stops after 60 seconds and saves progress. Check status with:

```bash
hashcat -m 0 hash.txt --show --potfile-path lab.pot
hashcat --session lab -m 0 -a 3 hash.txt ?u?l?l?l?d?d
```

For hybrid attacks, `-a 6` is wordlist plus mask, for example `words.txt ?d?d`.

### Step 6 — Crack a Windows hash

NTLM hashes are common in lab Active Directory exercises:

```bash
printf 'aad3b435b51404eeaad3b435b51404ee:8846f7eaee8fb117ad06bdd830b7586c\n' > ntlm.txt
hashcat -m 1000 -a 0 ntlm.txt words.txt --potfile-path lab.pot
```

Hashcat automatically handles `LM:NT` format. Separate LM and NT columns carefully; the second value is the NT hash. Never report a recovered password in clear text; report that the account used a weak password and recommend a reset and MFA.

### Step 7 — Benchmark before long runs

```bash
hashcat -b -m 1000
hashcat -m 1000 -a 0 ntlm.txt words.txt --speed-only
hashcat -m 1000 -a 0 ntlm.txt words.txt --status --status-timer=5
```

A benchmark tells you whether a plan is realistic. If a wordlist would take days on bcrypt, a mask is almost certainly pointless. Prioritise targeted rules and known breached passwords, and let the engagement scope decide when to stop.

## Master — Advanced edge cases, chaining and defense

### Choosing an efficient strategy

Start with the cheapest, most likely candidates:

1. Common password lists such as `rockyou.txt` or a curated top-10k list.
2. Organisation-specific words from public website content, project names and seasons, plus rules.
3. Hybrid wordlist plus digits or symbols.
4. Masks only when you know the exact length and character classes.

Combine attacks with `--session` and restore after stopping. Use `--potfile-path` to keep lab and client work separate. Use `--username` if hashes have a `user:hash` format, and `--remove` only when you intentionally want to drop cracked hashes from the working file.

### Special formats and edge cases

- **bcrypt, Argon2 and scrypt.** These are intentionally slow. Large wordlists are usually infeasible. Focus on a small targeted list and accept that strong passwords will not fall.
- **Salted hashes.** Each hash has its own salt. Hashcat handles it, but identical passwords produce different hashes. Do not compare hashes across users to find shared passwords.
- **Kerberoasting and AS-REP captures.** Hashcat modes such as `13100` (Kerberoast) and `18200` (AS-REP) take captured ticket material, not plain hashes. Format the capture correctly.
- **WPA handshakes.** Mode `22000` uses a capture and wordlist. Handshake capture and cracking are separate steps; confirm authorised lab use.
- **Rule composition.** `-r` can be repeated; order matters. `--stdout` prints candidates without hashing, which is useful for checking what a rule set produces.
- **GPU temperature and time.** Long runs heat hardware. Watch status, set `--runtime`, and do not run unattended overnight on shared machines without permission.

### Defensive view

Password hashing and authentication policy matter more than cracking speed. Use memory-hard hashing such as Argon2id or bcrypt with a sensible cost, unique salts and server-side pepper stored in a secrets manager. Enforce long passphrases, screen new passwords against breached-password lists, and enable MFA. Never store passwords in reversible encryption. For Windows environments, reduce NTLM use where possible, protect credential material, and assume that a weak password in a hash dump will be recovered.

### Common beginner mistakes

- Using the wrong mode. An MD5 hash run as NTLM will never crack.
- Including usernames or extra text in the hash file when not using `--username`.
- Starting a huge mask attack without a benchmark.
- Using only a generic wordlist and missing local context words and rules.
- Sharing cracked passwords or client hashes in notes, chat or reports.
- Running Hashcat on a machine where GPU use violates lab or employer policy.

### Practice lab

1. Generate five lab hashes with known passwords: one weak, one dictionary word with a rule variant, one with digits, one long passphrase, one bcrypt.
2. Identify each format and run a small wordlist with rules.
3. Run a mask attack for a known policy and time-limit it with `--runtime`.
4. Benchmark one fast hash and one slow hash and compare hashes per second.
5. Write a short remediation note explaining why the cracked passwords are weak and what hashing and authentication controls to change.

### Further reading

- Hashcat wiki: https://hashcat.net/wiki/
- Hashcat example hashes: https://hashcat.net/wiki/doku.php?id=example_hashes
- OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
