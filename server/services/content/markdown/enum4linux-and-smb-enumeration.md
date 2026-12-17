## Know — Foundations and terminology

Server Message Block (SMB) is the Windows file and printer sharing protocol. On modern networks it runs on TCP port 445, and legacy NetBIOS name and datagram services use UDP 137 and 138, with session service on TCP 139. SMB is also used by Samba on Linux and by many NAS devices. Enumeration means listing what SMB exposes: shares, users, groups, policies, operating system details and sometimes credentials.

`enum4linux-ng` is a modern rewrite of the classic `enum4linux` script. It wraps tools such as `smbclient`, `rpcclient`, `net` and `ldapsearch` to collect SMB and NetBIOS information in one run. It is useful in Active Directory and Windows lab machines, but it is noisy and should be run only on a host you are authorised to test.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| Share | A named directory or resource served over SMB, such as `SHARE`, `ADMIN$` or `C$`. |
| Null session | An SMB connection with no username or password. Modern Windows often disables it. |
| Guest access | Connecting as the built-in Guest account. |
| RPC | Remote Procedure Call; SMB exposes RPC interfaces for user, group and share enumeration. |
| `rpcclient` | A command-line client for querying SMB RPC endpoints. |
| `smbclient` | An FTP-like SMB client used to list shares and transfer files. |
| SMB signing | A feature that signs SMB traffic to prevent tampering and relay. |
| SID | Security Identifier, a unique ID for a Windows user, group or computer, such as `S-1-5-21-...-500` for the built-in Administrator. |

## Understand — How it works under the hood

SMB starts with a negotiation and session setup. The client says which protocol dialects and security features it supports; the server chooses a dialect, optionally signs traffic and authenticates the user. Once a session exists, the client can connect to shares and use RPC pipes such as `samr`, `lsarpc`, `srvsvc` and `wkssvc`. These pipes expose directory information: users, groups, shares, sessions and policies.

Enumeration works because Windows and Samba answer many RPC queries for authenticated users. If null or guest sessions are allowed, some queries work without credentials. If you have any valid low-privilege credentials, RPC can reveal significantly more: user lists, group membership and password policy. SMB signing matters because without it an attacker on the network may relay authentication to another host; it does not prevent enumeration or credential use.

### How it works, step by step

1. **Discover SMB.** Nmap identifies ports 139 and 445, SMB dialect support and host scripts.
2. **Negotiate a session.** `smbclient -L` or `enum4linux-ng` connects anonymously, as guest or with supplied credentials.
3. **List shares.** The client queries the `srvsvc` pipe or uses SMB tree connect to enumerate shares and permissions.
4. **Query directory RPC.** With a session, tools call `samr` and `lsarpc` for users, groups and policy information.
5. **Review and verify.** Each result is a lead. Confirm readable files, weak policy or exposed accounts with the actual client.

## Practice — Step-by-step walkthrough

> Use a lab machine you own, such as a Windows evaluation VM or Hack The Box Starting Point. Anonymous enumeration may be disabled on hardened systems; that is a valid result, not a failure.

### Step 1 — Scan SMB ports and host information

```bash
nmap -Pn -p 139,445 -sV -sC 10.10.10.5 -oN smb-nmap.txt
nmap -Pn -p 445 --script "smb-os-discovery,smb2-security-mode,smb-security-mode,smb-enum-shares,smb-enum-users" 10.10.10.5
```

```text
445/tcp open  microsoft-ds
| smb-os-discovery:
|   OS: Windows Server 2019 Standard 17763
|   Computer name: LAB-DC
|   Domain name: lab.local
| smb2-security-mode:
|   3.1.1:
|_    Message signing enabled and required
```

Note the domain name, computer name and whether signing is required. This context guides later enumeration.

### Step 2 — List shares with smbclient

```bash
smbclient -L //10.10.10.5/ -N
smbclient -L //10.10.10.5/ -U 'guest%'
smbclient -L //10.10.10.5/ -U 'lab.local\student%Password123'
```

```text
Sharename       Type      Comment
---------       ----      -------
ADMIN$          Disk      Remote Admin
C$              Disk      Default share
IPC$            IPC       Remote IPC
Shared          Disk
```

Administrative shares (`ADMIN$`, `C$`) require administrator rights. A custom share such as `Shared` may allow reading or writing to normal users. Test with:

```bash
smbclient //10.10.10.5/Shared -N
smb: \> ls
smb: \> get notes.txt
```

### Step 3 — Run enum4linux-ng

```bash
enum4linux-ng -A 10.10.10.5 -oA enum4linux
```

`-A` runs all checks, including OS, users, groups, shares, policies and printers. `-oA` writes normal and JSON output with the given prefix.

```text
[+] Server 10.10.10.5 allows sessions using username '', password ''
[+] Domain: LAB
[+] Users: Administrator, student, svc-backup
[+] Share: Shared (Read/Write)
[+] Password policy: Minimum length 7, lockout threshold 0
```

If anonymous fails, supply credentials:

```bash
enum4linux-ng -A 10.10.10.5 -u student -p 'Password123' -d lab.local -oA enum4linux-auth
```

Read the generated `.json` file for structured results. `-S` lists shares only, `-U` users only, `-G` groups and `-P` password policy, which is useful for faster targeted runs.

### Step 4 — Query RPC directly with rpcclient

```bash
rpcclient -U "" -N 10.10.10.5
```

Inside the prompt:

```text
rpcclient $> srvinfo
rpcclient $> enumdomusers
rpcclient $> enumdomgroups
rpcclient $> querydominfo
rpcclient $> getdompwinfo
rpcclient $> querygroupmem 0x200
rpcclient $> queryuser 0x3e8
```

With credentials:

```bash
rpcclient -U 'student%Password123' 10.10.10.5 -c 'enumdomusers;enumdomgroups;getdompwinfo'
```

`enumdomusers` returns `user:[name] rid:[0x...]`. Save the RIDs because `queryuser <rid>` can return account details such as descriptions, last logon and password flags.

### Step 5 — Inspect shares with smbmap

```bash
smbmap -H 10.10.10.5
smbmap -H 10.10.10.5 -u student -p 'Password123' -d lab.local
smbmap -H 10.10.10.5 -u student -p 'Password123' -R Shared --dir-only
```

```text
Disk                  Permissions     Comment
----                  -----------     -------
Shared                READ, WRITE
IPC$                  NO ACCESS       Remote IPC
```

`smbmap` shows permissions and can list files recursively. A writable share may be a finding by itself, especially if a service or scheduled task reads files from it.

### Step 6 — Connect with credentials and test access

```bash
smbclient //10.10.10.5/Shared -U 'lab.local\student%Password123'
```

```text
smb: \> recurse ON
smb: \> prompt OFF
smb: \> mget *
```

Before downloading everything, list files and read metadata. In a real assessment, do not copy sensitive data you do not need. If you find a writable folder, check whether a script, config or backup process uses it; that can become a path to code execution or credential capture.

### Step 7 — Try Impacket for deeper checks

Impacket provides Python SMB and RPC tools. Install with `pip install impacket` in a virtual environment. Examples:

```bash
impacket-smbclient 'lab.local/student:Password123@10.10.10.5'
impacket-rpcdump 'lab.local/student:Password123@10.10.10.5' | head -40
nxc smb 10.10.10.5 -u student -p 'Password123' --shares --users --groups
```

`nxc` (NetExec, a maintained fork of CrackMapExec) can enumerate shares, users and signing state. Treat its output as leads and verify with direct clients. Avoid brute-force options unless explicitly permitted.

## Master — Advanced edge cases, chaining and defense

### From enumeration to a chain

SMB enumeration rarely ends with a list. Useful chains include:

- **Readable share leads to credentials.** A config, script or backup in a share may contain passwords or API keys. Test those credentials against other services only within scope, and record the source.
- **Writable share leads to code execution.** If a privileged scheduled task, service or backup job reads a script or binary from a writable share, replacing it can run code in that context. Prove with a harmless marker and clean up.
- **User list leads to password policy and spraying.** `getdompwinfo` shows lockout threshold and minimum length. Password spraying is loud and can lock accounts; only do it where policy allows, at very low rates and with a small candidate list.
- **Null sessions are rare on modern Windows.** If they fail, try guest, then any supplied low-privilege account. Failure of anonymous enum is expected and should be recorded.
- **Samba and NAS devices.** Linux Samba servers may expose shares with weak permissions, old dialects or writable scripts. Check SMBv1 status and signing separately from Windows.

### SMB signing and relay

SMB signing protects the integrity of SMB packets. If signing is `enabled but not required`, relay attacks may be possible when an attacker can coerce authentication. Tools such as Responder and ntlmrelayx are used in authorised labs to demonstrate this. Do not run relay attacks on shared or production networks; they can capture real credentials. Defenders should require SMB signing on domain controllers and file servers and reduce NTLM usage where possible.

### Interpreting common errors

| Output | Likely meaning |
| --- | --- |
| `NT_STATUS_LOGON_FAILURE` | Wrong credentials or account disabled. |
| `NT_STATUS_ACCESS_DENIED` | Authenticated but not permitted to list or open that resource. |
| `NT_STATUS_CONNECTION_RESET` | Firewall, SMBv1 disabled or session blocked after negotiation. |
| Empty user list with `enumdomusers` | Null/guest session blocked or RPC restricted. |
| `STATUS_MORE_ENTRIES` / incomplete lists | RPC pagination or permissions; adjust limits or query specific RIDs. |

### Defensive view

Disable SMBv1, require SMB signing, disable anonymous and guest access, and restrict SMB to internal networks. Apply least privilege to share ACLs and audit custom shares for sensitive data. Monitor for high-volume RPC enumeration, null session attempts, password spraying and unusual share access. On endpoints, detect NTLM relay by requiring signing and blocking outbound SMB where not needed. Attack surface reduction rules can restrict lateral SMB behaviour.

### Common beginner mistakes

- Running `enum4linux-ng -A` on production without permission; `-A` can be noisy.
- Assuming an empty user list means no accounts exist instead of anonymous access being blocked.
- Treating a share listing as proof of readable files without trying to connect.
- Downloading every file from a share and copying real user data.
- Ignoring SMB signing state, which matters for relay and hardening.
- Using the wrong credential syntax (`DOMAIN\user%pass` vs `user:pass@host`) across tools.

### Practice lab

1. On a Windows lab VM, create a local user, a group and a share called `Shared` with read access for that user.
2. Run Nmap SMB scripts and record OS, domain, signing and dialect support.
3. Run `enum4linux-ng -A` anonymously, then with the lab credentials, and compare output.
4. Use `rpcclient` to list users, groups and password policy, and explain each field.
5. Connect with `smbclient`, download one lab file and list its permissions.
6. Write a remediation checklist for guest access, signing, SMBv1 and share permissions.

### Further reading

- enum4linux-ng: https://github.com/cddmp/enum4linux-ng
- Impacket: https://github.com/fortra/impacket
- NetExec: https://github.com/Pennyw0rth/NetExec
- Microsoft SMB security documentation: https://learn.microsoft.com/windows-server/storage/file-server/smb-security
