> [!NOTE]
> **Machine notes.** Credentials, hashes and flags are redacted; output is
> illustrative. Forest is retired; complete it on Hack The Box for the real values.

## Know — Foundations and terminology

Hack The Box Forest is a medium Windows Active Directory machine. The entry point is a service account with Kerberos weakness, followed by domain enumeration, ACL abuse and privilege escalation to Domain Admin. Forest teaches that Active Directory security is about relationships: group memberships, ACLs and service account settings create paths from a low-privilege account to the highest domain rights.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Active Directory domain** | A Windows network managed by domain controllers, with users, computers and groups. |
| **Kerberoasting** | Requesting service tickets for accounts with service principal names and cracking them offline for passwords. |
| **AS-REP roasting** | Requesting an encrypted AS-REP for an account without Kerberos pre-authentication and cracking it offline. |
| **Service Principal Name (SPN)** | An identifier binding a service to an account; SPN accounts are targets for Kerberoasting. |
| **ACL abuse** | Using write permissions on AD objects, such as GenericAll or WriteDACL, to grant yourself rights. |
| **DCSync** | Abusing directory replication rights to read password hashes from a domain controller. |

### Executive summary

Forest is a medium Windows domain controller. The path starts with anonymous LDAP
enumeration, moves through a service account and Kerberoasting, and ends with
domain privileges obtained through ACL abuse.

The lesson is that Active Directory permissions are transitive: a helpful-looking
group membership can grant control over the domain.

### Machine information

| Field | Value |
| --- | --- |
| Platform | Hack The Box |
| Machine | Forest |
| Difficulty | Medium (retired) |
| Operating system | Windows |
| Category | Active Directory |
| Skills | LDAP enumeration, Kerberoasting, ACL abuse, DCSync |

### Objectives

- Enumerate users and groups without credentials.
- Identify account properties that permit offline password attacks.
- Interpret ACLs and find a path to domain privileges.
- Demonstrate domain-level access without persistence.

### Tools used

| Tool | Purpose |
| --- | --- |
| `nmap`, `rpcclient`, `ldapsearch` | Enumeration |
| `impacket-GetUserSPNs` | Kerberoasting |
| `hashcat` | Offline cracking |
| BloodHound | ACL path analysis |

## Understand — How it works under the hood

A low-privilege domain account can enumerate users, groups and permissions. If a service account has an SPN, any domain user can request a Kerberos service ticket encrypted with that account's password hash; offline cracking can recover a weak password. With that account's rights, ACLs may allow changing another account's attributes, adding a group member or granting DCSync rights. Each step uses a legitimate AD feature. The domain controller enforces permissions, so the attack is a chain of misconfigured permissions rather than a software exploit.

### How it works, step by step

1. **Enumerate.** Use Nmap, LDAP queries and Impacket to list users, groups, shares and SPNs.
2. **Recover an initial credential.** Kerberoast or AS-REP roast a vulnerable account and crack the hash in a lab.
3. **Map ACLs.** Inspect permissions on users and groups; identify paths to higher privileges.
4. **Abuse rights.** Use the allowed permission to take over an account or grant DCSync.
5. **Escalate.** Dump domain hashes and use them to reach Domain Admin and read the flags.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Initial reconnaissance

```bash
nmap -Pn -sV -sC -p- <machine-ip> -oN nmap-forest.txt
```

Expect DNS (53), Kerberos (88), LDAP (389/636), SMB (445) and WinRM (5985). A
domain controller has a distinctive fingerprint; the hostname and domain appear in
the SMB and LDAP scripts.

```bash
nmap -Pn -p 88,389,445 --script "ldap-rootdse,smb-os-discovery" <machine-ip>
```

### Enumeration

Anonymous LDAP often permits user and group listing:

```bash
ldapsearch -x -H ldap://<dc-ip> -b "dc=<domain>,dc=local" \
  "(objectClass=user)" sAMAccountName servicePrincipalName
```

```bash
rpcclient -U '' -N <dc-ip>
rpcclient $> enumdomusers
rpcclient $> enumdomgroups
```

Record:

- Accounts with a `servicePrincipalName` (kerberoastable).
- Group memberships, especially nested ones.
- Accounts with no pre-authentication required (AS-REP roastable).

### Vulnerability identification

Three findings develop in sequence:

1. **Anonymous LDAP and RPC enumeration** exposes the domain structure.
2. **Service accounts with SPNs and weak passwords** are kerberoastable offline.
3. **ACLs granting a low-privilege account rights over a privileged group** enable
   privilege escalation.

Each is a configuration issue. The third is the one that turns a cracked password
into domain admin.

### Exploitation

Request service tickets:

```bash
impacket-GetUserSPNs <domain>/<user>:<password> -dc-ip <dc-ip> -request -outputfile hashes.txt
```

Crack offline:

```bash
hashcat -m 13100 hashes.txt /usr/share/wordlists/rockyou.txt
```

The cracked credential belongs to a service account. Enumerate what that account
can do before assuming escalation:

```bash
bloodhound-python -u <user> -p <password> -d <domain> -ns <dc-ip> -c All
```

### Privilege escalation

In BloodHound, inspect outbound control from the compromised account. Rights such
as `GenericAll`, `WriteDACL` or `GenericWrite` over a group allow adding a
controlled account to that group.

The typical sequence:

1. Identify a group with DCSync rights (`Replicating Directory Changes`).
2. Add the controlled account to it using the ACL you hold.
3. Request replication to obtain credential material.
4. Demonstrate domain access with a read-only action.

Each step changes directory state. Do it deliberately, record what changed, and
revert the membership at the end. Never leave an added account behind.

> [!WARNING]
> DCSync returns password hashes for every account. Retrieve the minimum proof
> required, do not crack more accounts than necessary, and never reuse credentials
> outside the lab.

### Flags and completion evidence

Flags are redacted. Record the ACL edge used, the group modified, and the read-only
action that proves domain access.

## Master — Advanced edge cases, chaining and defense

Masters use BloodHound to visualise paths but verify every edge manually. They understand Kerberos ticket types, Roasting prerequisites and why encryption types and strong passwords matter. They know ACL exploitation must stay within lab authorisation and that DCSync is highly detectable. They document each chain step with the object, permission and command. Defensively, use strong service account passwords, gMSA accounts, least privilege, remove unnecessary ACLs and monitor for Kerberoasting, DCSync and unusual directory changes.

### Defense and remediation

- Use managed service accounts or long random passwords for SPN accounts; require Kerberos pre-authentication.
- Audit and remove dangerous ACLs such as GenericAll, WriteDACL and DCSync rights from non-admin accounts.
- Use tiered admin models and monitor for roasting, DCSync and privilege changes.

### Common beginner mistakes

- Running BloodHound and trying the first path without confirming permissions.
- Using a cracking wordlist that does not match the domain context.
- Assuming a cracked service account is Domain Admin.
- Ignoring detection: DCSync and Kerberoasting leave strong logs in real environments.

### Lessons learned

- Anonymous LDAP is a map of the domain.
- Kerberoasting is an offline attack; detection must focus on ticket requests.
- ACLs are permissions, and permissions are transitive.
- Directory changes during a test must be documented and reverted.
- BloodHound answers "what next" better than manual enumeration on large domains.

### Mitigation and remediation

| Issue | Control |
| --- | --- |
| Anonymous LDAP/RPC | Restrict anonymous enumeration |
| Weak service account passwords | gMSA or long random secrets |
| Broad ACLs | Access reviews; remove unnecessary control rights |
| DCSync rights | Limit to tier-0 accounts; monitor replication |
| Kerberoasting exposure | Monitor for anomalous TGS requests |

### References

- Hack The Box — Forest.
- Microsoft — Active Directory permissions and replication.
- MITRE ATT&CK — Steal or Forge Kerberos Tickets (T1558).
- BloodHound documentation.
