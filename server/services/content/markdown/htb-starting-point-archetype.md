> [!NOTE]
> **Machine notes.** Credentials and flags are redacted; output is illustrative.
> Complete the machine on Hack The Box for the real values.

## Know — Foundations and terminology

Archetype is a Starting Point Windows machine that combines SMB and Microsoft SQL Server. You find credentials in a readable SMB share, use them to access MSSQL, execute commands through SQL features and move to a higher-privileged account. It is the first box where a credential moves from one service to another. The workflow mirrors real internal Windows environments.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **MSSQL** | Microsoft SQL Server; default TCP port 1433. |
| **sqlcmd / impacket-mssqlclient** | Clients for connecting to MSSQL, including Impacket's Python client from Linux. |
| **xp_cmdshell** | An MSSQL stored procedure, often disabled, that runs operating-system commands as the SQL service account. |
| **Impacket** | A suite of Python tools for Windows protocols such as SMB, MSSQL, WMI and Kerberos. |
| **Backup file** | An application backup, script or config that may contain credentials. |
| **Service account** | The Windows account a service runs as; its rights determine what commands can do. |

### Executive summary

Archetype is the first Starting Point machine where credentials move between
services. SMB exposes a configuration file containing a password; MSSQL accepts
that password; the SQL service account has enough privilege to execute commands.

The lesson is credential flow: one exposed secret rarely ends at the service where
you found it.

### Machine information

| Field | Value |
| --- | --- |
| Platform | Hack The Box |
| Machine | Archetype |
| Difficulty | Beginner (Starting Point, Tier 1) |
| Operating system | Windows |
| Category | MSSQL, SMB |
| Skills | SMB enumeration, MSSQL access, Impacket workflow |

### Objectives

- Enumerate SMB and identify a readable share with configuration data.
- Extract credentials from a backup or configuration file.
- Authenticate to MSSQL and determine the account's privileges.
- Use `xp_cmdshell` or an equivalent path to obtain execution.

### Tools used

| Tool | Purpose |
| --- | --- |
| `nmap` | Service discovery |
| `smbclient` | Share access |
| `impacket-mssqlclient` | Database interaction |
| `impacket-psexec` | Remote execution with credentials |

## Understand — How it works under the hood

SMB may expose a share containing a backup script or configuration with SQL credentials. Those credentials authenticate to MSSQL. If the SQL login has enough rights, xp_cmdshell can execute commands as the SQL service account. Files or credentials accessible to that account can then be reused for another logon, often an administrator. Each service trusted data from another: the share held credentials, SQL allowed command execution, and credentials were reused across accounts.

### How it works, step by step

1. **Enumerate.** Scan ports and SMB shares, then read files in accessible shares.
2. **Extract credentials.** Identify database or Windows credentials in scripts and configuration.
3. **Connect to MSSQL.** Use impacket-mssqlclient or sqlcmd with the credentials.
4. **Enable and use command execution.** Check xp_cmdshell, enable it if permitted and run reconnaissance commands.
5. **Escalate.** Use the service account context to reach higher privileges and read the flags.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Initial reconnaissance

```bash
nmap -Pn -sV -sC -p- <machine-ip> -oN nmap-archetype.txt
```

Expect SMB, MSSQL (1433) and possibly RDP. The presence of MSSQL is the signal to
look for database credentials rather than a web bug.

### Enumeration

```bash
smbclient -L //<machine-ip>/ -N
smbmap -H <machine-ip> -u ''
```

Look for a share named like a backup or support directory. List it and read small
files first:

```bash
smbclient //<machine-ip>/<share> -N
smb: \> ls
smb: \> get <config-file>
```

Configuration files frequently contain connection strings with plaintext
credentials — a finding in its own right.

### Vulnerability identification

Three linked issues:

1. **Unauthenticated share access** exposes configuration data.
2. **Plaintext credentials** in that data.
3. **Over-privileged service account** that can enable `xp_cmdshell`.

Any one alone is a finding; together they are a full compromise path.

### Exploitation

Authenticate to MSSQL with the discovered account:

```bash
impacket-mssqlclient <domain>/<user>:<password>@<machine-ip> -windows-auth
```

Check your role:

```sql
SELECT SYSTEM_USER;
SELECT IS_SRVROLEMEMBER('sysadmin');
```

If the account is `sysadmin`, command execution is available:

```sql
EXEC sp_configure 'show advanced options', 1;
RECONFIGURE;
EXEC sp_configure 'xp_cmdshell', 1;
RECONFIGURE;
EXEC xp_cmdshell 'whoami';
```

Capture the output as evidence. Do not enable persistence or create accounts.

> [!WARNING]
> `xp_cmdshell` executes as the SQL service account, which is often
> `NT SERVICE\MSSQLSERVER` with significant local privilege. Treat every command as
> privileged and keep them read-only.

### Privilege escalation

The service account commonly holds `SeImpersonatePrivilege`, which enables
token-impersonation escalation. On this machine the SQL account is already
sufficiently privileged, so the practical step is confirming identity:

```sql
EXEC xp_cmdshell 'whoami /priv';
```

If escalation were required, the pattern would be: identify the privilege, choose a
matching technique, and confirm the resulting token with `whoami`.

### Flags and completion evidence

Flags are redacted. Record:

- The share and file that contained the credential.
- The SQL role membership result.
- The output of `whoami` through `xp_cmdshell`.

## Master — Advanced edge cases, chaining and defense

Masters keep a credential map and note where each secret came from. They check SQL login roles, linked servers, impersonation and xp_cmdshell state before changing anything. They avoid destructive commands and understand that enabling xp_cmdshell is noisy. For privilege escalation they enumerate accessible files, service permissions and cached credentials. Defensively, never store database credentials in SMB-readable files, use least-privilege SQL logins, keep xp_cmdshell disabled and use managed service accounts with minimal rights.

### Defense and remediation

- Remove credentials from scripts and share-level configuration; use a secrets manager.
- Grant SQL logins the minimum roles and keep xp_cmdshell disabled.
- Restrict SMB shares and monitor SQL administrative actions and service account activity.

### Common beginner mistakes

- Connecting with Windows authentication when SQL authentication is needed, or vice versa.
- Forgetting the -windows-auth flag for Impacket when required.
- Running xp_cmdshell without checking whether the SQL login is permitted to enable it.
- Treating the SQL service account as administrator without checking its rights.

### Lessons learned

- Backups and configuration files are credential sources.
- MSSQL access frequently equals command execution.
- Service accounts are over-privileged by default in many deployments.
- `SeImpersonatePrivilege` is a privilege-escalation primitive, not a detail.

### Mitigation and remediation

| Issue | Control |
| --- | --- |
| Readable backup share | Remove sensitive backups from shares |
| Plaintext credentials | Use a secret manager; rotate on exposure |
| `xp_cmdshell` enabled | Disable unless required, restrict execution |
| Over-privileged SQL account | Least privilege; separate service accounts |

### References

- Hack The Box — Starting Point: Archetype.
- Microsoft — `xp_cmdshell` documentation.
- MITRE ATT&CK — T1059 command execution.
