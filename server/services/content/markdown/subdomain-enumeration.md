## Know — Foundations and terminology

Subdomain enumeration finds hostnames under a domain. The easy names, such as www or api, are only the beginning. Forgotten staging sites, old admin panels and vendor portals often live on less obvious hostnames. The main sources are certificate transparency logs, passive DNS, search data, permutations of known names and DNS brute force.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Certificate transparency (CT)** | Public logs of issued TLS certificates; every certificate lists the hostnames it covers. |
| **Passive DNS** | Historical records of which domains resolved to which IPs, gathered by sensors and providers. |
| **Permutation** | A generated variant of a known name, such as staging-api or api-dev. |
| **Wildcard DNS** | A DNS rule that resolves every name under a domain, producing false positives for brute force. |
| **Brute force** | Trying many candidate names from a wordlist against DNS. |
| **CNAME** | A DNS alias pointing one name to another; useful for finding cloud services and dangling records. |

### Why the first list is never enough

Every target has a subdomain list. The interesting hosts are the ones added after
the list was made: a staging environment spun up for a migration, an API for a
mobile release, a vendor portal nobody decommissioned.

Enumeration is therefore a pipeline, not a tool run.

Subdomain enumeration is the process of discovering all subdomains of a domain. A subdomain is a domain that is part of a larger domain (like `api.example.com` is a subdomain of `example.com`). Finding subdomains is important because each subdomain may be a separate application with its own vulnerabilities.

### Learning objectives

By the end of this tutorial you will be able to:

- Combine passive, certificate-based and brute-force enumeration.
- Generate permutations that reflect real naming conventions.
- Detect and handle wildcard DNS without losing results.
- Resolve and deduplicate into a single testable list.
- Understand why subdomain enumeration matters and how to do it systematically.

### Prerequisites

- **Networking basics:** Complete "Networking basics for security" to understand DNS and IP addresses.
- **Terminal basics:** Complete "Terminal basics for beginners" to be comfortable with the command line.
- **Web basics:** Complete "Web basics for beginners" to understand HTTP, URLs and client-server communication.
- subfinder, amass, puredns (or massdns), dnsx.
- A wordlist such as `SecLists/Discovery/DNS/subdomains-top1million-5000.txt`.
- Explicit permission to brute force (check the programme).

## Understand — How it works under the hood

When a company requests a certificate for many hostnames, the certificate is logged publicly. That gives a passive seed list without touching the target. Passive DNS adds names seen in historical traffic. Once you have seeds, permutations catch naming patterns such as dev-, staging-, vpn- and -old. Brute force finds names that never appeared in public sources, but it sends many DNS queries. Wildcard records answer every name with the same IP, so you must compare responses and filter them out. Resolution confirms what exists, but a resolving name is not automatically in scope.

### How it works, step by step

1. **Collect passive names.** Query crt.sh or a CT tool and passive DNS sources for the root domain.
2. **Generate candidates.** Add permutations from observed patterns and a good subdomain wordlist.
3. **Resolve efficiently.** Use a fast resolver such as puredns or dnsx with public resolvers and rate limits.
4. **Filter wildcards.** Compare answers against random names and drop identical wildcard responses.
5. **Probe in scope.** Check live HTTP services with dnsx or httpx and tag status, title and technology.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is subdomain enumeration?

Subdomain enumeration is finding all the subdomains that exist for a given domain. This is important because:
- Each subdomain may run a different application or service
- Forgotten subdomains may have weaker security
- Staging environments may be exposed
- API endpoints may be hidden on subdomains

**What is a subdomain?**
A subdomain is a domain that is part of a larger domain. For example:
- `example.com` is the main domain
- `www.example.com` is a subdomain
- `api.example.com` is a subdomain
- `staging.example.com` is a subdomain

**Why enumerate subdomains:**
- **Hidden applications:** Developers often create subdomains for specific projects and forget about them
- **Different security:** Each subdomain may have different security controls
- **Attack surface:** More subdomains = more places to look for vulnerabilities
- **Forgotten systems:** Old subdomains may still be running outdated software

**Types of enumeration:**
- **Passive:** Using public data sources without touching the target
- **Active:** Directly querying DNS servers (more detectable)
- **Permutation:** Generating likely subdomain names based on patterns
- **Brute force:** Trying every possible name from a wordlist

### Layer 1 — Passive sources

```bash
subfinder -d example.com -all -silent > passive.txt
amass enum -passive -d example.com -o amass.txt
```

Certificate transparency adds hosts that were never published:

```bash
curl -s "https://crt.sh/?q=%25.example.com&output=json" \
  | jq -r '.[].name_value' | tr ',' '\n' | sed 's/^\*\.//' | sort -u > ct.txt
```

Merge:

```bash
sort -u passive.txt amass.txt ct.txt > base.txt
```

### Layer 2 — Permutations

Naming conventions are predictable. If `api.example.com` exists, then
`api-dev`, `api-staging`, `api.internal` and `api-v2` are worth checking.

```bash
# Common environment and role tokens
for host in $(cat base.txt); do
  label=$(echo "$host" | sed 's/\.example\.com$//')
  for token in dev staging stage uat qa test prod old new v2 beta admin internal; do
    echo "${label}-${token}.example.com"
    echo "${token}-${label}.example.com"
  done
done | sort -u > permutations.txt
```

This grows fast. A 500-host base becomes 10,000 candidates; resolve before
probing, and keep the base list so you can explain where a host came from.

### Layer 3 — Brute force

Brute force is the only layer that needs permission. Use a resolver that handles
volume and rate limits.

```bash
# Sanity check the resolvers first
puredns resolve brute-candidates.txt -r resolvers.txt -w resolved-brute.txt
```

A realistic workflow:

```bash
head -n 20000 subdomains-top1million-5000.txt \
  | sed 's/$/.example.com/' > brute-candidates.txt

puredns resolve brute-candidates.txt \
  -r resolvers.txt \
  --rate-limit 200 \
  -w resolved-brute.txt
```

Rate limiting yourself is not politeness; it keeps the programme's DNS from
looking like it is under attack.

### Wildcard DNS

A wildcard record answers every name, which produces thousands of false results.
Detect it before trusting brute force output.

```bash
dig +short "random-$RANDOM-sub.example.com" A
```

If that returns an address, the zone has a wildcard. Compare candidate answers
against the wildcard address and drop matches. `puredns` does this automatically;
with other tools, filter manually:

```bash
wildcard_ip=$(dig +short "random-987654.example.com" A | head -1)
grep -v "$wildcard_ip" resolved-raw.txt > resolved.txt
```

### Resolution and HTTP probing

```bash
dnsx -l all-candidates.txt -a -resp -silent -o resolved.txt
httpx -l <(awk '{print $1}' resolved.txt) -silent \
  -status-code -title -tech-detect -web-server -o live.txt
```

The `live.txt` file is the deliverable. Everything before it was candidate
generation; this is the list you test.

### Deduplicate by content, not name

Two hostnames frequently serve the same application, and the same application
often answers on several ports. Group by title and favicon hash to avoid testing
the same code five times.

```bash
awk '{print $NF, $0}' live.txt | sort | awk '!seen[$1]++'
```

## Master — Advanced edge cases, chaining and defense

Experts avoid brute force until passive data is exhausted, then tune resolvers and wordlists to the target's naming style. They detect wildcard depth, inspect CNAME chains for takeover risks and compare certificate issuance dates. They keep a master list with source and first-seen time. For bug bounty, they verify each resolved host against the policy because subdomains can point to out-of-scope third parties. They automate routine collection but review new hosts by hand, since a fresh or unusual name is often the most interesting target.

### Defensive view

- Remove stale DNS records and monitor new subdomain and certificate issuance.
- Avoid wildcard DNS where possible; it hides mistakes and makes inventory harder.
- Track dangling CNAMEs to third-party services to prevent subdomain takeover.

### Common mistakes

- Brute forcing before checking whether the policy allows it.
- Ignoring wildcard DNS and then testing 4,000 identical 200 responses.
- Losing provenance: you find `admin.example.com` but cannot tell whether it came
  from CT logs or your own permutation list.
- Forgetting non-HTTP services. A resolved host with no website may still run
  SSH, VPN or a database.
- Not re-running the pipeline after a few weeks.

### Toolbox

| Task | Tool |
| --- | --- |
| Passive enumeration | subfinder, amass |
| Certificate transparency | crt.sh, certspotter |
| High-volume resolution | puredns, massdns |
| DNS details | dnsx, dig |
| HTTP probing | httpx |

### Practice lab

1. Enumerate `example.com` (a domain you own) with passive sources only.
2. Generate permutations and resolve them with a low rate limit.
3. Detect whether the zone has a wildcard record and filter accordingly.
4. Produce a live-host list with status, title and technology.
5. Pick three hosts with unusual titles and write a hypothesis for each.

### Further reading

- OWASP WSTG — Enumerate applications on the web server.
- Project Discovery — subfinder, dnsx, httpx documentation.
- Certificate transparency — RFC 6962 overview.
