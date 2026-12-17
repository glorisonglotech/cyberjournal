> [!NOTE]
> **Machine notes.** Credentials and flags are redacted; output is illustrative.
> Complete the machine on Hack The Box for the real values.

## Know — Foundations and terminology

Fawn is a Starting Point Linux machine whose lesson is FTP. FTP is an old file transfer protocol, usually on TCP port 21, with a separate data channel. Some FTP servers allow anonymous login, where any user can connect as anonymous. Fawn exposes a share with a readable file and a flag. The room teaches you to recognise FTP, test anonymous access safely and retrieve files.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **FTP** | File Transfer Protocol, used to upload and download files; control on port 21, data on a separate connection. |
| **Anonymous FTP** | A configuration allowing login with the username anonymous and any email as password. |
| **Passive mode** | A data connection initiated by the client, commonly needed behind NAT and firewalls. |
| **FTP client** | Command-line tools ftp or lftp, or a library such as Python ftplib. |
| **Readable share** | A directory the FTP server exposes to the logged-in user. |
| **Banner** | The welcome text showing the FTP server software and version. |

### Executive summary

Fawn is an FTP box. The lesson is that anonymous access is a configuration choice
with consequences: a file that is readable by anyone on the network is effectively
public.

The machine also introduces a habit worth keeping: connect to the service and look
before searching for an exploit.

### Machine information

| Field | Value |
| --- | --- |
| Platform | Hack The Box |
| Machine | Fawn |
| Difficulty | Beginner (Starting Point, Tier 0) |
| Operating system | Linux |
| Category | FTP enumeration |
| Skills | Service identification, anonymous FTP, file retrieval |

### Objectives

- Identify FTP and its version.
- Test anonymous authentication.
- List and retrieve files without credentials.
- Explain why anonymous write access would be worse than read access.

### Tools used

| Tool | Purpose |
| --- | --- |
| `nmap` | Port and version detection |
| `ftp` | Interactive session |
| `curl` | Scriptable retrieval |
| `wget` | Recursive download when appropriate |

## Understand — How it works under the hood

FTP opens a control connection on port 21 for commands and a separate data connection for listings and transfers. Nmap can identify FTP and run ftp-anon safely. When anonymous access is allowed, the server gives you a directory listing with ls and lets you download files with get. The flaw is not a software bug; it is a configuration mistake: an anonymous account with read access to sensitive data. The fix is to disable anonymous access or restrict it to a public drop with no sensitive content.

### How it works, step by step

1. **Scan.** Use nmap -sV -sC to find port 21 and the FTP banner.
2. **Test anonymous login.** Connect with ftp <ip>, use anonymous as the user and check the response.
3. **List and download.** Use ls to list files and get <file> to download.
4. **Read the flag.** Open the downloaded file locally or read it in the session.
5. **Document.** Record the server version, anonymous access and the exposed file.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Initial reconnaissance

```bash
nmap -Pn -sV -p- <machine-ip> -oN nmap-fawn.txt
```

Expect port 21 with an FTP banner and version. The version tells you which server
software is running; the behaviour tells you whether anonymous login is allowed.

### Enumeration

```bash
nmap -Pn -p 21 --script ftp-anon <machine-ip>
```

The `ftp-anon` script attempts an anonymous login and lists the root. If it
succeeds, the share is open.

Manual confirmation:

```bash
ftp <machine-ip>
```

```text
Name: anonymous
Password: <anything, conventionally an email address>
230 Login successful.
ftp> ls
ftp> pwd
```

`pwd` matters: it tells you where you are in the filesystem, which you need for the
report.

### Vulnerability identification

Finding: the FTP service permits anonymous authentication and exposes files that
should require credentials.

Severity depends on content. A public readme is informational; a backup, key or
configuration file is high. The room's file is the flag, but the reasoning is about
the class.

### Exploitation

Retrieve the file:

```bash
ftp <machine-ip>
ftp> ls
ftp> get <filename>
ftp> bye
```

Or non-interactively:

```bash
curl -s ftp://anonymous:anonymous@<machine-ip>/<filename>
```

Read it locally:

```bash
cat <filename>
```

The flag is redacted here.

### Privilege escalation

Not applicable. FTP access does not grant a shell on this machine.

If anonymous **write** access were available, the escalation path would be
different: upload a file to a location the web server serves, or overwrite a
scheduled script. That is why write access is materially worse than read access and
should be reported separately.

### Flags and completion evidence

The flag is redacted. Record:

- The `ftp-anon` script result or the manual login transcript.
- The filename and directory.
- Whether the permissions allowed write.

## Master — Advanced edge cases, chaining and defense

Experienced testers check FTP thoroughly: anonymous read and write, file permissions, hidden files, .ssh keys and upload directories that may be web-served. They know FTP is cleartext and should be replaced by SFTP or FTPS. They use passive mode when listings fail and debug with the verbose command. They look for FTP credentials in web source and config files. Defensively, disable anonymous access, restrict uploads, separate public and private directories and monitor unusual FTP transfers.

### Defense and remediation

- Disable anonymous FTP or restrict it to an isolated public directory with no sensitive files.
- Replace cleartext FTP with SFTP or FTPS and enforce strong authentication.
- Review FTP logs and directory permissions regularly.

### Common beginner mistakes

- Using a web browser on port 21 or expecting an HTTP response.
- Forgetting to switch to binary mode before downloading archives.
- Testing anonymous access on a real FTP server outside scope.
- Missing hidden files because ls without -la was used inside FTP.

### Lessons learned

- Anonymous FTP is still common in labs and legacy environments.
- Read access and write access are different findings.
- Version banners guide investigation; behaviour confirms it.
- A non-interactive `curl` request is better evidence than a screenshot.

### Mitigation and remediation

| Issue | Control |
| --- | --- |
| Anonymous FTP | Disable anonymous access |
| Clear-text protocol | Replace FTP with SFTP or FTPS |
| Sensitive files on a share | Remove; store outside the served directory |
| No logging | Log and alert on anonymous logins |

### References

- Hack The Box — Starting Point: Fawn.
- RFC 959 — File Transfer Protocol.
- OWASP WSTG — Testing for anonymous FTP access.
