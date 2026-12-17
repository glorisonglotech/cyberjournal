## Know — Foundations and terminology

Port scanning finds which network services a host exposes. Service enumeration goes further: it identifies the program, version, configuration and sometimes behaviour behind each open port. Nmap is the standard tool. A scan should answer a specific question, such as which hosts answer on common ports, what runs on port 8080 or whether SMB signing is required.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **TCP SYN scan** | Sends a SYN, treats SYN-ACK as open and RST as closed; often called a half-open scan. |
| **Connect scan** | Completes a full TCP connection; useful without raw socket privileges but easier to log. |
| **UDP scan** | Probes connectionless services such as DNS, SNMP and TFTP; slower and less reliable. |
| **Service/version detection** | Nmap probes that compare responses against signatures to identify software and version. |
| **NSE script** | Nmap Scripting Engine script for discovery, safe checks or vulnerability detection. |
| **Port state** | Open, closed, filtered or open/filtered, describing how the target or firewall responded. |

### Scan with a question

A port scan without a purpose produces a list. A scan with a purpose produces an
attack plan: which services are exposed, which versions are running, and which of
them are worth a second request.

### Learning objectives

- Choose scan types appropriate to the network and the rules of engagement.
- Detect versions and identify services with confidence.
- Use NSE scripts safely and selectively.
- Build a service inventory that feeds later testing.

### Prerequisites

- **Networking basics:** Complete "Networking basics for security" to understand IP addresses, ports and DNS.
- **Terminal basics:** Complete "Terminal basics for beginners" to be comfortable with the command line.
- nmap installed.
- Authorisation to scan the target network.
- A notes file per host.

## Understand — How it works under the hood

A TCP port is open when a service listens and accepts connections. A SYN scan sends a packet without completing the handshake; an open port replies SYN-ACK, a closed port sends RST. A firewall may drop packets, giving a filtered result with no clear answer. Version detection sends protocol-specific probes and matches replies to signatures. UDP has no handshake, so Nmap waits for ICMP errors or protocol replies. Scripts run small probes to discover extra details. Choosing scan type, timing and ports changes accuracy, speed and noise.

### How it works, step by step

1. **Discover hosts.** Use ping or ARP discovery if the network allows, then list live targets.
2. **Scan ports.** Start with top ports, then a full TCP scan within the engagement window.
3. **Identify services.** Run -sV and safe default scripts on open ports.
4. **Enumerate deeper.** Use targeted NSE categories and protocol tools for each interesting service.
5. **Record an inventory.** Save raw XML or grepable output and a readable service table.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Step 1 — Host discovery

On a local network, ARP is reliable. Across the internet, assume hosts block ICMP.

```bash
# Local lab: ARP discovery
nmap -sn 10.10.10.0/24 -oG hosts.txt

# Remote: skip discovery, treat the host as up
nmap -Pn -p 80,443 target.example
```

### Step 2 — Port selection

| Approach | Command | Use when |
| --- | --- | --- |
| Top 1000 | `nmap target` | Quick first look |
| All TCP | `nmap -p- target` | Thorough, slow |
| Common + version | `nmap -sV -p 1-10000 target` | Balance |
| UDP top 50 | `nmap -sU --top-ports 50 target` | DNS, SNMP, NTP |

```bash
nmap -Pn -p- --min-rate 1000 -oA full-tcp target.example
```

`-oA` writes normal, XML and grepable output. Keep them; the XML is what other
tools consume.

### Step 3 — Service and version detection

```bash
nmap -Pn -sV -sC -p 22,80,445,3306 target.example
```

`-sV` probes for banners and behaviour. Treat the version as a hypothesis: banner
grabbing can be fooled by proxies and hardened configurations.

Confirm manually:

```bash
curl -sI http://target.example/ | head -20
ssh -oBatchMode=yes target.example 2>&1 | head -3
```

### Step 4 — Scripts, used selectively

The NSE library is large. Use categories rather than everything:

```bash
nmap -Pn -sV --script "http-title,http-headers,http-methods" -p 80,443 target.example
nmap -Pn -sV --script smb-os-discovery,smb-enum-shares -p 445 target.example
```

Avoid `--script vuln` on production targets: it can be disruptive and noisy, and
many programmes forbid it. If a script exploits rather than enumerates, ask first.

### Step 5 — Reading results as service classes

| Service | What it implies |
| --- | --- |
| 22 SSH | Credentials, keys, weak algorithms |
| 80/443 | Web application, vhosts |
| 445 SMB | Shares, null sessions, signing |
| 3306 MySQL | Exposure, weak credentials |
| 6379 Redis | Often unauthenticated |
| 8080/8443 | Admin panels, alt web |

Each maps to an enumeration path. A 445 open on a Linux box is more interesting
than a 445 open on a domain controller, because it suggests Samba with default
configuration.

### Step 6 — TLS and certificates

```bash
nmap -Pn -p 443 --script ssl-cert,ssl-enum-ciphers target.example
```

Certificate subject alternative names frequently reveal additional hostnames.
Add them to scope checks before testing.

### Step 7 — Produce the inventory

```text
host            port  service  version              notes
10.10.10.5      22    ssh      OpenSSH 8.2p1        password auth enabled
10.10.10.5      80    http     nginx 1.18           redirects to https
10.10.10.5      443   https    nginx 1.18           cert: app, api, admin
10.10.10.5      3306  mysql    5.7.33               exposed, not tested
```

The notes column is what turns a scan into a plan.

## Master — Advanced edge cases, chaining and defense

Professionals think about firewall and routing effects. A filtered result might be a firewall, a VPN issue or a rate limit. Timing templates trade speed for reliability and stealth. Source port, decoys and fragmentation rarely help in modern networks and can violate scope. Nmap output should be saved in XML for parsing. For each service they move from Nmap to the right client: curl for HTTP, smbclient for SMB, redis-cli for Redis, mysql for MySQL. They never trust a version banner alone; they confirm with protocol behaviour.

### Defense and remediation

- Expose only required services and bind internal ones to localhost or private networks.
- Use default-deny firewall rules and rate-limit or alert on scans.
- Keep service banners minimal and patch internet-facing daemons promptly.

### Common mistakes

- Running `-p-` with default timing against a rate-limited scope.
- Trusting `-sV` output without manual confirmation.
- Using intrusive scripts without permission.
- Ignoring UDP: DNS and SNMP are common weak points.
- Forgetting to record the scan time; services change.

### Toolbox

| Purpose | Tool |
| --- | --- |
| Scanning | nmap |
| Manual service checks | curl, ssh, nc |
| TLS review | testssl.sh, ssl-enum-ciphers |
| Output processing | nmap XML + `xmllint` |

### Practice lab

1. Run a top-1000 scan against a lab host and record open ports.
2. Run a full TCP scan and compare results.
3. Identify versions for two services and confirm one manually.
4. Run a TLS enumeration and list certificate SANs.
5. Build the inventory table with a next-step note per service.

### Further reading

- Nmap Network Scanning (Gordon Lyon).
- Nmap NSE documentation.
- OWASP WSTG — Network infrastructure configuration testing.
