## Know — Foundations and terminology

Cybersecurity is the work of protecting computers, data and people from harm. It exists because systems hold value, people make mistakes, software has defects, and attackers are persistent. Security does not mean making a system impossible to attack; it means reducing risk to a level the owner accepts. You will hear three groups of words every day: assets (what you protect), threats (who or what can harm them) and vulnerabilities (the weaknesses they can use).

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Asset** | Anything of value: data, a server, a laptop, a person's reputation or money. |
| **Threat** | A person or event that could cause harm, such as a criminal, malware or a flood. |
| **Vulnerability** | A weakness that a threat can use, such as an unpatched service or a weak password. |
| **Risk** | The chance and impact of a threat using a vulnerability against an asset. |
| **CIA triad** | Confidentiality (only the right people can read), Integrity (data is correct) and Availability (systems work when needed). |
| **Defence in depth** | Using several independent controls so one failure does not expose everything. |

### What cybersecurity actually is

You hear about hackers, breaches and ransomware in the news. But what is cybersecurity, really? It is not magic. It is the practice of protecting systems, data and people from harm.

This tutorial explains the basics in plain language — no jargon, no assumptions.

### Learning objectives

By the end of this tutorial you will understand:

- What cybersecurity protects and why it matters.
- The three core principles: confidentiality, integrity, availability.
- The difference between a threat, a vulnerability and a risk.
- Why defence in depth matters.

### Prerequisites

None. This is where you start.

## Understand — How it works under the hood

Almost every security failure breaks one or more parts of the CIA triad. If a stranger reads customer records, confidentiality failed. If an attacker changes a bank transfer amount, integrity failed. If a shop cannot serve pages during an attack, availability failed. A control is anything that prevents, detects or corrects these failures: passwords and permissions protect confidentiality, signatures and checksums protect integrity, backups and redundancy protect availability. Defence in depth works because controls fail for different reasons. A firewall may miss an email phishing link, but strong authentication and least privilege can still stop the attacker.

### How it works, step by step

1. **Identify the asset.** What data, service or person needs protection?
2. **List threats and weaknesses.** How could each asset be harmed, and what weakness makes that possible?
3. **Estimate the risk.** Combine how likely the event is with how bad it would be.
4. **Choose a control.** Prevent, detect or correct the risk in a way that fits the budget.
5. **Review and repeat.** Logs, tests and incidents change your picture of the risk.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What cybersecurity protects

Cybersecurity protects three things:

| Thing | What it means | Example |
| --- | --- | --- |
| **Systems** | Computers, servers, networks, phones | A company's email server |
| **Data** | Information stored or transmitted | Customer passwords, credit card numbers |
| **People** | Users, employees, customers | Preventing someone from being scammed |

When we talk about "security," we are talking about protecting all three.

### The CIA triad

Security professionals use a simple model called the CIA triad. It stands for:

| Letter | Word | Meaning |
| --- | --- | --- |
| C | Confidentiality | Only authorised people can see the data |
| I | Integrity | The data has not been changed without permission |
| A | Availability | The data is there when you need it |

#### Confidentiality

Confidentiality means keeping secrets. Only the people who should see something can see it.

**Example:** Your bank account balance should only be visible to you and the bank. If a stranger can see it, confidentiality is broken.

**How it is protected:** Passwords, encryption, access controls.

#### Integrity

Integrity means trust. The data you see is the data that was stored. No one changed it without permission.

**Example:** You send an email saying "Pay $100." If someone changes it to "Pay $1000" before it arrives, integrity is broken.

**How it is protected:** Digital signatures, checksums, version control.

#### Availability

Availability means the system works when you need it. If it is down, it is not secure.

**Example:** A hospital's patient records system must be available 24/7. If it crashes, doctors cannot access critical information.

**How it is protected:** Backups, redundancy, DDoS protection.

### Threats, vulnerabilities and risks

These three words are used constantly in security. They mean different things:

| Term | Definition | Example |
| --- | --- | --- |
| **Threat** | Something that could cause harm | A hacker, a virus, a natural disaster |
| **Vulnerability** | A weakness that a threat can exploit | A default password, unpatched software |
| **Risk** | The likelihood of a threat exploiting a vulnerability | High risk if the vulnerability is easy to exploit |

**Example:** A server has a default password (vulnerability). A hacker (threat) finds it. The risk is high because the hacker can easily get in.

### Defence in depth

No single protection is perfect. Defence in depth means using multiple layers of security so if one fails, another protects you.

**Example:** A house has multiple security layers:
- A lock on the door
- An alarm system
- A dog
- Insurance

If the lock fails, the alarm still protects you. If the alarm fails, the dog still protects you. If all fail, insurance covers the loss.

In cybersecurity, defence in depth means:
- Firewalls
- Antivirus
- Strong passwords
- Encryption
- Backups
- Employee training

### Common types of attacks

You do not need to understand how to stop these yet — just know they exist:

| Attack | What it does |
| --- | --- |
| **Phishing** | Tricking someone into giving up passwords or clicking malicious links |
| **Malware** | Malicious software that steals data or damages systems |
| **Ransomware** | Encrypts your files and demands payment to unlock them |
| **Denial of service** | Overwhelming a system so it cannot respond to legitimate users |

### Why this matters to you

You might think: "I am not a security professional. Why do I need to know this?"

Because:
- **You have data worth protecting:** Your passwords, photos, messages.
- **You use systems that need protection:** Your phone, your email, your bank.
- **You can be the weak link:** Most attacks start by tricking a person, not by hacking a computer.

## Master — Advanced edge cases, chaining and defense

Professionals turn this vocabulary into decisions and evidence. They use frameworks such as the NIST Cybersecurity Framework to organise governance, and threat models such as STRIDE to find design flaws before code is written. When they test a system, they do not report a weakness in isolation; they explain the asset, the threat, the preconditions and the business impact. They then check whether a new control closes the root cause or only blocks one payload, because a control that removes the cause is cheaper than repeated patches.

### Defense and remediation

- Inventory assets and data flows before buying tools; you cannot protect what you have not listed.
- Require least privilege, patching, backups and logging together; each catches failures the others miss.
- Train people to report suspicious messages quickly instead of punishing honest mistakes.

### What comes next

After this tutorial, you should understand what cybersecurity is at a high level. The next tutorials will teach you the foundations you need before diving into tools and techniques:

1. **Computer basics** — Files, folders, processes, operating systems.
2. **Web basics** — How websites work, HTTP, URLs.
3. **Terminal basics** — How to use the command line.
4. **Networking basics** — IP addresses, ports, DNS.

### Common mistakes

- Thinking cybersecurity is only about hackers.
- Assuming "it will not happen to me."
- Relying on a single security measure (like a password) instead of defence in depth.
- Confusing threats, vulnerabilities and risks.

### Practice

No tools needed. Answer these questions:

1. What are the three parts of the CIA triad?
2. Give an example of when confidentiality is broken.
3. What is the difference between a threat and a vulnerability?
4. Why is defence in depth important?

### Further reading

- NIST Cybersecurity Framework (free, official guide).
- "Cybersecurity for Beginners" by Raef Meeuwisse.
