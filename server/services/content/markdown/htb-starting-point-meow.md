> [!NOTE]
> **Machine notes.** Credentials and flags from the live machine are redacted, and
> command output is illustrative. Complete the machine on Hack The Box to obtain
> the real values.

## Know — Foundations and terminology

Meow is the first Hack The Box Starting Point machine. It is a tiny Linux target whose lesson is service identification: find what is listening, recognise the protocol and use the right client. The target exposes Telnet, an old remote login protocol, and a trivial credential. The point is not the flag; it is building the habit of checking the service before choosing a tool.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Telnet** | A legacy cleartext remote terminal protocol, usually on TCP port 23. |
| **Nmap** | A port scanner and service identifier; -sV probes the service and -sC runs default scripts. |
| **Open port** | A TCP or UDP port with a service accepting or filtering connections. |
| **Anonymous/credentialless login** | A service that accepts an empty or default credential. |
| **Flag** | A unique string proving completion of a lab objective. |
| **VPN tunnel** | The encrypted connection from your machine to the lab network, often tun0. |

### Executive summary

Meow is the first Starting Point machine and teaches a single discipline: identify
the service before selecting a tool. The box exposes Telnet, and the "exploit" is
understanding what a login prompt without credentials means.

Its instructional value is in the order of operations: scan, identify, connect,
authenticate, retrieve, record.

### Machine information

| Field | Value |
| --- | --- |
| Platform | Hack The Box |
| Machine | Meow |
| Difficulty | Beginner (Starting Point, Tier 0) |
| Operating system | Linux |
| Category | Service identification |
| Skills | Port scanning, Telnet, credentialless access |

### Objectives

- Perform a minimal scan and identify exposed services.
- Recognise Telnet and understand its authentication model.
- Attempt a login with the vendor's documented default.
- Retrieve the flag and record the evidence.

### Tools used

| Tool | Purpose |
| --- | --- |
| `nmap` | Port and service identification |
| `telnet` | Connection |
| `ping` | Connectivity check |

## Understand — How it works under the hood

Nmap sends probes to ports. Port 23 replies, and version detection identifies Telnet. Telnet sends keystrokes in cleartext and asks for a username and password; in this lab the service accepts a default or empty credential and drops you into a shell. The target is isolated, but the lesson generalises: every protocol has a client, every open port is a question and every default credential is a finding.

### How it works, step by step

1. **Connect to the lab.** Start the target and connect your VPN or use the web attack box.
2. **Scan.** Run nmap -sV -sC on the target IP and note port 23 and the service.
3. **Connect.** Use telnet <ip> and try the documented lab credential or empty login.
4. **Read the flag.** List files, read the flag and record the exact commands.
5. **Explain.** Write why Telnet is unsafe in real networks and what replaces it.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Initial reconnaissance

Confirm connectivity first:

```bash
ping -c 2 <machine-ip>
```

Starting Point machines are reachable over the HTB VPN. If `ping` fails, the VPN
tunnel is the problem, not the target.

### Enumeration

```bash
nmap -Pn -sV -p- <machine-ip> -oN nmap-meow.txt
```

Expected result: a single open port running Telnet. No web server, no SMB, no SSH.

The instinct to run directory enumeration is wrong here. The scan already answered
the question: this host exposes one interactive service.

```bash
nmap -Pn -sV -p 23 <machine-ip>
```

Confirm the service banner. Telnet sends credentials in clear text and often
supports a default administrative login on appliance-style targets.

### Vulnerability identification

The weakness is configuration, not code:

- Telnet exposed to the network.
- Authentication with a documented default credential.
- No network restriction to a management plane.

Each of these is independently reportable in a real environment. Together they are
a complete compromise path.

### Exploitation

Connect and attempt the platform's documented default login:

```bash
telnet <machine-ip>
```

```text
Trying <machine-ip>...
Connected to <machine-ip>.
Escape character is '^]'.

<device login banner>

login: <default-username>
Password: <default-password>
```

On success you land in a shell or a device CLI. Identify where you are:

```bash
id
uname -a
pwd
ls -la
```

> [!TIP]
> Record the banner. Device banners frequently include the model and firmware
> version, which explains why the default credential worked.

### Privilege escalation

Not required. The default account is already privileged on this appliance-style
host. Confirm rather than assume:

```bash
id
```

If the account is not root, enumerate `sudo -l` and readable files before
theorising.

### Flags and completion evidence

The flag is at the root of the filesystem. It is redacted here.

Record:

- The open port and service banner.
- The account used.
- The privilege level after login.

## Master — Advanced edge cases, chaining and defense

Masters move quickly beyond the flag. They inspect service banners, know which ports map to which protocols, and verify VPN routing when a scan shows nothing. They understand Telnet is cleartext and disabled on modern systems, replaced by SSH. They write a short note: exposure, default credential, impact and fix (remove Telnet, enforce unique credentials, restrict management access). Then they repeat the workflow on the next machine without a walkthrough.

### Defense and remediation

- Disable Telnet and other cleartext management protocols; use SSH with keys and MFA.
- Remove default and empty credentials, and restrict management ports to trusted networks.
- Monitor for unexpected logins to legacy services.

### Common beginner mistakes

- Scanning only a few common ports and missing the service.
- Forgetting to add the target IP or VPN route before scanning.
- Running a web tool against a Telnet service instead of connecting with the right client.
- Stopping at the flag without explaining the root cause.

### Lessons learned

- Identify the service before choosing a tool.
- Default credentials remain a real-world issue on appliances.
- Clear-text protocols are a finding even when authentication is strong.
- A single open port can be the whole attack surface.

### Mitigation and remediation

| Issue | Control |
| --- | --- |
| Telnet exposed | Replace with SSH; disable Telnet entirely |
| Default credentials | Force a change on first boot |
| Management plane reachable | Restrict to a management network or bastion |
| No monitoring | Alert on first-time logins from new sources |

### References

- Hack The Box — Starting Point: Meow.
- RFC 854 — Telnet protocol.
- CISA — guidance on securing network management interfaces.
