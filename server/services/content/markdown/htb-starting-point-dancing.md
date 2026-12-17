> [!NOTE]
> **Machine notes.** Credentials and flags are redacted; output is illustrative.
> Complete the machine on Hack The Box for the real values.

## Know — Foundations and terminology

Dancing is a Starting Point Windows machine about SMB, the Server Message Block protocol used for file sharing, printers and remote management on ports 139 and 445. The lesson is to list SMB shares, check for anonymous or guest access and retrieve files that should not be readable. SMB is central to Windows security, so the workflow is worth learning well.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **SMB** | Server Message Block, a Windows file and printer sharing protocol, mainly TCP 445. |
| **Share** | A named directory or resource exposed over SMB, such as ADMIN$, C$ or a custom folder. |
| **smbclient** | A command-line SMB client with an FTP-like interface. |
| **smbmap** | A tool that lists shares and their read/write permissions. |
| **Guest/anonymous access** | Connecting with no credentials or a guest account. |
| **SMB signing** | A security feature that signs SMB traffic; relevant to relay attacks. |

### Executive summary

Dancing introduces SMB on Windows. The lesson is that a share's permissions, not
its name, determine exposure — and that listing shares is a different operation
from reading them.

### Machine information

| Field | Value |
| --- | --- |
| Platform | Hack The Box |
| Machine | Dancing |
| Difficulty | Beginner (Starting Point, Tier 0) |
| Operating system | Windows |
| Category | SMB enumeration |
| Skills | Share enumeration, null sessions, file retrieval |

### Objectives

- Identify SMB and its dialect.
- Enumerate shares with and without credentials.
- Read a share that permits anonymous access.
- Explain the difference between share permissions and NTFS permissions.

### Tools used

| Tool | Purpose |
| --- | --- |
| `nmap` | Port and SMB script enumeration |
| `smbclient` | Share listing and file access |
| `smbmap` | Permission overview |

## Understand — How it works under the hood

SMB lets a client authenticate, list shares and read or write files. Some servers allow a null session or guest access, so you can list shares and connect without a password. A readable share may contain a flag, configuration or scripts with credentials. Nmap scripts such as smb-os-discovery and smb-enum-shares report shares and access. The flaw is permissive share configuration: a share readable by everyone should not contain sensitive files.

### How it works, step by step

1. **Scan.** Run nmap -p 139,445 -sV -sC and SMB NSE scripts against the target.
2. **List shares.** Use smbclient -L //<ip>/ -N and smbmap -H <ip>.
3. **Connect to readable shares.** Use smbclient //<ip>/<share> -N and list files.
4. **Download and read.** Use get to retrieve interesting files and read the flag.
5. **Explain.** Describe why anonymous read access matters and how to restrict shares.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Initial reconnaissance

```bash
nmap -Pn -sV -p- <machine-ip> -oN nmap-dancing.txt
```

Expect 445 open (and possibly 139). Confirm the dialect and signing state:

```bash
nmap -Pn -p 445 --script smb-protocols,smb2-security-mode <machine-ip>
```

### Enumeration

```bash
smbclient -L //<machine-ip>/ -N
smbmap -H <machine-ip> -u ''
```

`-N` means no password. If the server allows a null session, the share list is
returned without authentication.

Interpret the permissions column:

```text
Disk    Permissions    Comment
----    -----------    -------
ADMIN$  NO ACCESS      Remote Admin
C$      NO ACCESS      Default share
WorkShares  READ, WRITE  Custom share
```

A custom share with `READ` is the target. `WRITE` would be a separate, higher-impact
finding.

### Vulnerability identification

Finding: an SMB share readable by unauthenticated users exposes files that should
require credentials.

Related issues to check in a real environment:

- Null session allowed at all.
- Share permissions broader than NTFS permissions (effective access is the
  intersection).
- Sensitive file types: scripts, backups, configuration, keys.

### Exploitation

```bash
smbclient //<machine-ip>/<share> -N
```

```text
smb: \> ls
smb: \> cd <directory>
smb: \> get <file>
smb: \> exit
```

The flag is inside one of the user directories. Read it locally; keep the value
redacted in notes.

If the share requires credentials, the room's documented default is the next
attempt — but only after confirming the share list is otherwise closed.

### Privilege escalation

Not applicable. Share access does not yield a shell. In a real assessment the next
questions would be:

- Can the readable share be written to?
- Are there scheduled tasks that read from it?
- Do the files contain credentials for another service?

Those questions are what turn a share listing into lateral movement.

### Flags and completion evidence

The flag is redacted. Record the share name, the permissions string, and the file
path within the share.

## Master — Advanced edge cases, chaining and defense

Masters examine share permissions, writable shares, hidden shares and SMB protocol settings. They know null sessions, guest accounts and SMB signing states matter, and they can pivot from a readable share to credentials in scripts or backups. They use smbclient, smbmap and CrackMapExec or nxc within scope to inventory access. Defensively, disable guest and anonymous access, set explicit share ACLs, require SMB signing and monitor unusual share enumeration.

### Defense and remediation

- Disable anonymous and guest SMB access; require authenticated users and explicit share permissions.
- Enable SMB signing and disable SMBv1 on modern networks.
- Audit shares regularly for sensitive files and excessive write access.

### Common beginner mistakes

- Scanning only port 80 and missing SMB.
- Trying to list C$ or ADMIN$ without credentials; administrative shares require admin rights.
- Downloading sensitive production files when a listing already proves access.
- Ignoring SMB signing and version settings that matter for later attacks.

### Lessons learned

- Share permissions and NTFS permissions are separate controls.
- `READ, WRITE` on a custom share is materially worse than `READ`.
- A null session exposes the share list before authentication is attempted.
- SMB is a Windows default, not an optional service.

### Mitigation and remediation

| Issue | Control |
| --- | --- |
| Null sessions | Disable anonymous enumeration |
| Over-permissive shares | Least privilege; review quarterly |
| Sensitive files on shares | Remove; use a managed secret store |
| SMB exposed broadly | Restrict to internal networks |

### References

- Hack The Box — Starting Point: Dancing.
- Microsoft — SMB share and NTFS permission documentation.
- OWASP WSTG — SMB enumeration guidance.
