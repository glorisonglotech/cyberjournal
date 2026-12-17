This tutorial is your roadmap. It lists every tutorial in order, from absolute beginner to advanced. Follow this path to learn in the right sequence, building skills that depend on earlier ones.

## Know — Foundations and terminology

A learning path is a map of skills, not a list of videos. This path puts each subject in the order a beginner needs it: first how computers, the web, terminals and networks work; then how to use the core tools; then how to test web, network and cloud systems; and finally how to write findings that other people can act on. Security is layered. A learner who studies SQL injection before HTTP will memorise payloads without understanding where they fit. The order here fixes that.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Curriculum** | The ordered set of topics and exercises you will complete. |
| **Prerequisite** | Knowledge or access you need before a lesson will make sense. |
| **Lab** | A safe, authorised environment such as TryHackMe, Hack The Box, PortSwigger Academy or a local virtual machine. |
| **Deliberate practice** | Focused repetition on one weak skill, with feedback, instead of passively rereading notes. |
| **Scope** | The written boundary of what you are allowed to test. In a lab it is the assigned machines; in a bounty it is the programme policy. |

### How to use this path

- Start at the top and work down.
- Do not skip the "Absolute beginner foundations" — they are the foundation for everything else.
- Each tutorial lists prerequisites. If you have not completed them, go back and do them first.
- Practice is essential. Every tutorial has a practice section — do it before moving on.

## Understand — How it works under the hood

Your ability to learn each later topic depends on earlier mental models. Reading an HTTP request makes sense only after you know client, server, request and response. Escalating privileges makes sense only after you know users, files, permissions and processes. Each phase removes a specific blind spot, so the next phase takes less effort. The path also alternates reading with hands-on repetition. That is how the brain turns a fact into a reflex you can use under pressure.

### How it works, step by step

1. **See the whole map.** Read the phases once so you know where each lesson leads.
2. **Pick one phase at a time.** Complete its lessons and exercises before moving on.
3. **Do the practice task.** If you cannot solve it without copying, repeat the lesson with the answers hidden.
4. **Write a short note.** Explain the idea in your own words and record the commands you used in a lab you are allowed to touch.
5. **Review, then move forward.** Return to old labs at intervals so the skills stay fresh.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Phase 1: Absolute beginner foundations

Start here if you have zero experience. These tutorials assume nothing.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **What is cybersecurity?** | The CIA triad, threats, vulnerabilities, risks, defence in depth | 30 min |
| **Computer basics for security** | Files, folders, processes, operating systems, user accounts | 45 min |
| **Web basics for beginners** | Client-server, HTTP, URLs, HTTPS, cookies | 45 min |
| **Terminal basics for beginners** | Opening a terminal, navigation, reading files, running commands | 1 hour |
| **Networking basics for security** | IP addresses, ports, DNS, packets, firewalls | 1 hour |

**After this phase:** You understand what cybersecurity is, how computers work, how the web works, how to use the terminal, and how networks work. You are ready to start learning tools and techniques.

### Phase 2: Tool fundamentals

Now that you have the foundations, learn the tools you will use every day.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **Bash scripting for security automation** | Variables, loops, pipes, parsing tool output | 2 hours |
| **Git and GitHub for pentesters** | Version control, branches, keeping notes safe | 1.5 hours |
| **Python for security automation** | HTTP requests, port scanning, fuzzing with Python | 2 hours |

**After this phase:** You can automate tasks, manage your notes and scripts, and write simple security tools.

### Phase 3: Web security fundamentals

Start learning how web applications work and how to test them.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **HTTP fundamentals for testers** | Methods, status codes, headers, caching, proxies | 1.5 hours |
| **HTTP request/response analysis** | Reading requests, cookies, encoding, evidence capture | 2 hours |
| **Burp Suite fundamentals** | Proxy setup, scope, Repeater, site map | 2 hours |
| **OWASP Top 10 explained** | The ten most critical web risks and their root causes | 2 hours |

**After this phase:** You understand HTTP deeply, can use Burp Suite, and know the major web vulnerability categories.

### Phase 4: Reconnaissance and enumeration

Before you attack, you must understand the target.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **Web application reconnaissance** | Tech stack fingerprinting, virtual hosts, auth boundaries | 2 hours |
| **Port scanning and service enumeration** | Nmap, version detection, NSE scripts | 2 hours |
| **Directory enumeration with Gobuster** | Wordlists, filtering, recursion | 1.5 hours |
| **Subdomain enumeration** | Passive sources, certificate transparency, brute force | 2 hours |

**After this phase:** You can map a target's attack surface systematically.

### Phase 5: Web vulnerability testing

Learn to find and exploit the most common web vulnerabilities.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **Authentication vulnerabilities** | User enumeration, reset flows, session handling | 2 hours |
| **Broken access control and IDOR** | Object references, horizontal/vertical checks, impact proof | 2.5 hours |
| **SQL injection field guide** | Detection, confirmation, extraction, remediation | 3 hours |
| **Cross-site scripting** | Contexts, payloads, DOM sinks, impact demonstration | 2.5 hours |
| **CSRF testing** | Token validation, SameSite behaviour, proof construction | 2 hours |
| **Information disclosure** | Error analysis, header leakage, backup discovery | 1.5 hours |

**After this phase:** You can find and prove the most common web vulnerabilities.

### Phase 6: Advanced web vulnerabilities

More complex attacks that require deeper understanding.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **Server-side request forgery (SSRF)** | Allow-list bypass, cloud metadata, blind SSRF | 2.5 hours |
| **File upload vulnerabilities** | Filter bypass, content-type handling, execution contexts | 2 hours |
| **Business logic vulnerabilities** | Workflow modelling, state machine abuse, race conditions | 3 hours |
| **API security testing** | BOLA, mass assignment, token lifecycle | 2.5 hours |
| **JWT vulnerabilities** | Algorithm confusion, secret cracking, claim validation | 2 hours |
| **Rate limit bypass** | Header rotation, IP tricks, chunked requests | 2 hours |
| **Manual vulnerability discovery** | Hypothesis building, differential testing, note hygiene | 2.5 hours |

**After this phase:** You can find complex vulnerabilities that scanners miss.

### Phase 7: Network and system security

Beyond web: network scanning, exploitation and privilege escalation.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **Wireshark network analysis** | Capture/display filters, TCP streams, credential extraction | 2 hours |
| **Netcat essentials** | Banner grabbing, file transfer, reverse shells | 1.5 hours |
| **Metasploit Framework basics** | Module search, option configuration, session handling | 2.5 hours |
| **Hydra and John password auditing** | Wordlist generation, service modules, rate limiting | 2 hours |
| **Linux privilege escalation** | SUID, sudo, cron, capabilities, GTFOBins | 3 hours |

**After this phase:** You can test network services, exploit known vulnerabilities, and escalate privileges on Linux.

### Phase 8: Methodology and reporting

Finding bugs is only half the job. You must also document and report them.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **Web penetration testing methodology** | Scope, recon, testing, exploitation, reporting | 2 hours |
| **OWASP WSTG in practice** | Test case mapping, coverage tracking, client reporting | 2 hours |
| **Penetration test reporting** | Finding write-ups, CVSS, remediation, executive summaries | 2 hours |
| **Vulnerability validation and triage** | Reproduction, impact, severity estimation, evidence | 1.5 hours |
| **Writing bug bounty reports** | Report structure, impact statements, evidence hygiene | 2 hours |
| **Responsible disclosure** | Timelines, vendor communication, CVE process | 1.5 hours |

**After this phase:** You can run a full engagement and produce professional reports.

### Phase 9: Bug bounty programme skills

Specific skills for bug bounty hunting.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **Bug bounty hunting introduction** | Programme selection, scope reading, time management | 2 hours |
| **How bug bounty programs work** | Severity, triage, duplication, response times | 1.5 hours |
| **Reconnaissance and information gathering** | Passive recon, DNS analysis, asset inventories | 2 hours |
| **Asset discovery and scope reading** | Scope interpretation, out-of-scope avoidance | 2 hours |
| **Content discovery methodology** | Wordlist selection, backup discovery, recursion | 2 hours |

**After this phase:** You can participate in bug bounty programmes effectively.

### Phase 10: Specialised tools

Deep dives into specific tools.

| Tutorial | What you learn | Time |
| --- | --- | --- |
| **OWASP ZAP web scanning** | Baseline scanning, alert triage, manual confirmation | 2 hours |
| **Burp Suite workflows** | Repeater, Intruder, match and replace, extensions | 2.5 hours |
| **SQLMap essentials** | Request files, injection points, tamper scripts | 2 hours |
| **FFUF and fuzzing workflows** | Matchers/filters, parameter fuzzing, automation | 2 hours |
| **Cookie and session security** | Cookie attributes, fixation, rotation | 1.5 hours |
| **Authorisation testing matrix** | Role matrices, endpoint coverage, tenant separation | 2 hours |
| **Web server misconfigurations** | Header review, CORS checks, TLS configuration | 2 hours |

**After this phase:** You have mastered the core security tools.

## Master — Advanced edge cases, chaining and defense

After the first pass, stop following the path mechanically. Find a weakness, such as reading unfamiliar code or explaining a finding, and design a small exercise around it. Build a public-safe notebook with one solved lab per topic, a one-page checklist, and a short report for each finding. Employers and bug bounty triagers care that you can repeat a method, explain impact and communicate clearly, not that you collected more certificates. At master level you read primary sources, rebuild a lab from scratch, and compare your solution with another tester's to find gaps in your reasoning.

### Habits that make the path work

- Stay inside authorised labs until you have written permission for anything else.
- Keep one notes repository and write down the why, not only the command.
- Measure progress by completed labs and clear write-ups, not by hours watched.

### Estimated total time

- **Phase 1 (Foundations):** 4 hours
- **Phase 2 (Tools):** 5.5 hours
- **Phase 3 (Web fundamentals):** 7.5 hours
- **Phase 4 (Recon):** 7.5 hours
- **Phase 5 (Web vulns):** 12 hours
- **Phase 6 (Advanced web):** 16 hours
- **Phase 7 (Network/system):** 11 hours
- **Phase 8 (Methodology):** 11 hours
- **Phase 9 (Bug bounty):** 9.5 hours
- **Phase 10 (Specialised tools):** 14 hours

**Total:** ~98 hours of focused learning.

### Tips for success

- **Practice every day.** Even 30 minutes is better than nothing.
- **Take notes.** Write down what you learn in your own words.
- **Build a lab.** Use TryHackMe, Hack The Box or PortSwigger Web Security Academy.
- **Join a community.** Ask questions, share what you learn.
- **Do not rush.** Understanding is more important than speed.

### What comes next

After completing this path, you can:
- Participate in bug bounty programmes.
- Apply for junior security roles.
- Specialise in a specific area (web, network, cloud, mobile).
- Contribute to open-source security tools.

### Common mistakes

- Skipping the foundations and jumping straight to tools.
- Reading tutorials without doing the practice exercises.
- Trying to learn everything at once instead of one skill at a time.
- Not taking notes and forgetting what you learned.
- Giving up when something is hard — security is challenging.

### Practice

No tools needed. Your practice is following the path itself.

1. Print this path or bookmark it.
2. Start with Phase 1, Tutorial 1.
3. Do not move to the next tutorial until you have completed the practice section of the current one.
4. Track your progress in a notebook or spreadsheet.

### Further reading

- OWASP Top 10 — https://owasp.org/www-project-top-ten/
- PortSwigger Web Security Academy — https://portswigger.net/web-security
- TryHackMe — https://tryhackme.com/
- Hack The Box — https://www.hackthebox.com/
