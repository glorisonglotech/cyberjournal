## Know — Foundations and terminology

Nmap (Network Mapper) is a port scanner and network discovery tool. It answers four practical questions: which hosts are alive, which ports are open, which programs listen behind those ports, and what the network will let you reach. Security testers use Nmap during reconnaissance, system administrators use it to inventory assets, and defenders use the same output to find services that should not be exposed.

Nmap is not an exploitation tool. It does not prove that a service is vulnerable. A scan result is a map. You still have to read banners, test behaviour and verify versions before you claim a finding.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| Host discovery | Finding which IP addresses answer. Nmap uses ARP, ICMP, TCP SYN/ACK or other probes. |
| Port state | `open` means a service accepts connections; `closed` means the host answered but no service listens; `filtered` means a firewall or network device dropped the probe. |
| TCP SYN scan (`-sS`) | Sends a SYN and reads the reply without completing the connection. Needs root or raw socket privileges. |
| Connect scan (`-sT`) | Completes a normal TCP connection. Works without root but is easier for the target to log. |
| UDP scan (`-sU`) | Probes connectionless services such as DNS, SNMP and NTP. Slow and often inconclusive. |
| Service detection (`-sV`) | Sends probes and compares replies with signatures to identify software and version. |
| NSE | Nmap Scripting Engine. Scripts in categories such as `default`, `safe`, `discovery`, `vuln` and `brute`. |
| Grepable and XML output | `-oG` writes simple line output for shell parsing; `-oX` writes structured XML for tools and reports. |

## Understand — How it works under the hood

A TCP port is open when a service is listening on it and the host's network stack accepts the connection. A SYN scan sends a TCP packet with the SYN flag. An open port replies with SYN-ACK; a closed port replies with RST. Nmap treats SYN-ACK as open and then sends RST instead of completing the handshake. A firewall may silently drop the packet, which Nmap reports as `filtered`. UDP has no handshake, so Nmap sends a UDP probe and waits for a UDP reply or an ICMP "port unreachable" message. Timeouts are common, which is why UDP scans need retries and time.

Service detection sends a series of probes to an open port and compares the responses with a signature database. That is why `-sV` can identify `OpenSSH 8.9p1` or `nginx 1.18.0`, but it can also be fooled by banners, proxies or non-standard configurations. NSE scripts are small Lua programs that use the same network access to query services, check configurations or test known issues. The category matters: `safe` scripts are designed not to disrupt; `vuln` scripts may be intrusive; `brute` scripts generate login attempts and must be used only with permission.

### How it works, step by step

1. **Choose targets.** A hostname, IP, CIDR range or target list. Scope must be confirmed first.
2. **Discover hosts.** Nmap sends probes. On a local network ARP is reliable; across routed networks ICMP may be blocked, so `-Pn` treats targets as alive and scans directly.
3. **Scan ports.** Nmap sends TCP SYN, connect or UDP probes to the selected ports.
4. **Identify services.** Nmap sends application probes to open ports and matches replies against signatures.
5. **Run scripts and save output.** NSE scripts add detail. XML, grepable and normal logs preserve the evidence.

## Practice — Step-by-step walkthrough

> Use only a lab target or a host inside your written scope. Start with low timing and small port ranges. Save every scan to a file so you do not need to repeat it.

### Step 1 — Confirm connectivity and target

```bash
ip -br addr
ip route
ping -c 2 10.10.10.5
```

```text
2 packets transmitted, 2 received, 0% packet loss
```

If the lab target does not answer ping, that does not prove it is down. Many hosts block ICMP. Use `-Pn` after checking your VPN or route.

### Step 2 — Quick discovery and top ports

```bash
nmap -sn 10.10.10.0/24 -oN scans/discovery.txt
nmap -Pn -T4 --top-ports 100 10.10.10.5 -oN scans/top100.txt
```

Example output:

```text
PORT     STATE  SERVICE
22/tcp   open   ssh
80/tcp   open   http
445/tcp  open   microsoft-ds
```

`-sn` only discovers hosts. `-T4` is faster than the default `-T3`; avoid `-T5` on fragile networks.

### Step 3 — Full TCP scan with service versions

```bash
nmap -Pn -p- --min-rate 1000 -T4 10.10.10.5 -oN scans/all-ports.txt -oX scans/all-ports.xml
nmap -Pn -sC -sV -p 22,80,445 10.10.10.5 -oN scans/services.txt -oX scans/services.xml
```

```text
22/tcp   open  ssh     OpenSSH 8.9p1 Ubuntu 3ubuntu0.1 (Ubuntu Linux; protocol 2.0)
80/tcp   open  http    nginx 1.18.0 (Ubuntu)
445/tcp  open  netbios-ssn Samba smbd 4.6.2
```

`-sC` runs the default NSE script set. `-sV` identifies versions. The XML file is the one to keep for parsing.

### Step 4 — Targeted NSE scripts

```bash
nmap -Pn -p 445 --script "smb-os-discovery,smb-security-mode,smb2-security-mode,smb-vuln-ms17-010" 10.10.10.5
nmap -Pn -p 80 --script "http-title,http-headers,http-methods" 10.10.10.5
```

```text
| smb-os-discovery:
|   OS: Windows Server 2016 Standard 14393 (Windows Server 2016 Standard 6.3)
| smb2-security-mode:
|   3.1.1:
|_    Message signing enabled but not required
```

Read the script output carefully. `smb-vuln-ms17-010` reporting `VULNERABLE` is stronger evidence than a version string, but it is still a lab check, not proof of exploitability on every build.

### Step 5 — UDP services

```bash
sudo nmap -Pn -sU --top-ports 50 --max-retries 2 10.10.10.5 -oN scans/udp-top50.txt
```

```text
53/udp  open|filtered domain
161/udp open|filtered snmp
```

`open|filtered` means Nmap received no clear reply. Confirm interesting UDP services with the real client, such as `dig`, `snmpwalk` or `nmap -sU -p 161 --script snmp-info`.

### Step 6 — Parse and compare results

```bash
grep "Ports:" scans/services.gnmap | awk '{print $2, $NF}'
nmap -Pn -p 80,443 --open -oG - 10.10.10.5 | grep "/open/"
```

Save the raw XML. Converting to HTML or grepable output later is easy; recovering a scan you did not save is not.

### Step 7 — Firewall and timing experiments (in the lab)

```bash
nmap -Pn -p 80 --reason 10.10.10.5
nmap -Pn -p 80 --packet-trace 10.10.10.5
```

`--reason` explains why Nmap reported each state (`syn-ack`, `reset`, `no-response`). `--packet-trace` shows the actual probes and replies. If every port is filtered, check VPN routing, host firewall rules and scope before assuming the target is down.

## Master — Advanced edge cases, chaining and defense

### Chaining Nmap with the next tool

Nmap output should feed the next question. A typical chain is:

```bash
nmap -Pn -p 80,443,8080 --open -oG - 10.10.10.5 | awk '/\/open\//{print $2}' > web-hosts.txt
while read -r host; do curl -sS -I "http://$host" | head -n 1; done < web-hosts.txt
nmap -Pn -p 445 --open -oG - 10.10.10.5 | awk '/\/open\//{print $2}' | xargs -I{} smbclient -L //{}/ -N
```

For complex data, parse the XML with a script instead of grep. `nmap -oX - | xmlstarlet` or Python's `xml.etree.ElementTree` handles escaping and nested script output correctly.

### Edge cases that change the answer

- **Filtered vs closed.** A filtered port may be protected by a firewall on the host, a network ACL or a cloud security group. You cannot tell which from outside. Report the observation, not a guess.
- **Nmap says the port is open, but the client fails.** The service may bind to a different interface, require a hostname, use TLS, or sit behind a proxy. Move to the protocol client before concluding anything.
- **The service banner lies.** Reverse proxies and hardened servers rewrite headers. Verify behaviour with `curl`, `openssl s_client` or the actual protocol.
- **Source port and decoy options.** `-g 53`, `-D` and fragment options rarely bypass modern firewalls and can break scans. They also increase noise. Use only when the engagement explicitly permits them and you understand the network path.
- **IPv6.** `-6` is a separate scan. A host can be filtered on IPv4 and wide open on IPv6. Check AAAA records and local IPv6 addresses.
- **Rate limits and IDS.** `--min-rate` sends packets faster than the target may tolerate. On production or shared infrastructure, lower `-T`, set `--max-rate` and coordinate a window.

### Defensive use of the same tool

Defenders run periodic Nmap scans against their own inventory to catch shadow services, accidental exposure and stale software. Compare scan results over time: a new open port is a change worth explaining. Bind internal services to localhost or a private interface, restrict management ports with security groups, disable SMBv1 and close services that no longer have an owner. Alert on sudden full-port scans from a single source, but do not rely on scan detection alone; slow scans are quiet.

### Common beginner mistakes

- Scanning a whole subnet without confirming scope.
- Using `-T5` and `--min-rate 5000` on a first scan, causing missed ports and angry network owners.
- Treating `open` as vulnerable and treating `filtered` as closed.
- Forgetting `-Pn` on a host that blocks ping, or using `-Pn` without checking whether the host is actually reachable.
- Not saving output, then rerunning scans and creating extra noise.
- Running `--script vuln` or `--script brute` against production without written permission.

### Practice lab

1. On a local lab with three virtual machines, run discovery and identify live hosts.
2. Scan one target with top ports, then all TCP ports, and compare results.
3. Run `-sV -sC` only on open ports and record the service versions.
4. Use at least two targeted NSE scripts for HTTP or SMB and explain each output line.
5. Save XML output and write a small Python or shell script that prints `host:port service` from it.
6. Run one UDP scan and explain why the result is `open|filtered`.

### Further reading

- Nmap reference guide: https://nmap.org/book/man.html
- NSE script documentation: https://nmap.org/nsedoc/
- Nmap network scanning book: https://nmap.org/book/
