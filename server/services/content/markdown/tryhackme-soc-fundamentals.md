> [!NOTE]
> **Room notes.** Answers and alert identifiers are redacted; log excerpts are
> illustrative. The value of this room is the triage loop, not the individual
> questions.

## Know — Foundations and terminology

A Security Operations Centre (SOC) is the team and process that monitors, detects and responds to security incidents. SOC Fundamentals explains the defender's view: alert queues, log sources, triage, investigation and escalation. Offensive testers benefit because they see which actions create evidence, how alerts are prioritised and why some attacks stay invisible.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **SIEM** | Security Information and Event Management system that collects and correlates logs and raises alerts. |
| **Alert triage** | Deciding whether an alert is a true positive, false positive or needs more investigation. |
| **Log source** | A system that produces events, such as endpoints, firewalls, DNS, identity providers or applications. |
| **IOC** | Indicator of Compromise, an observable such as a malicious IP, hash or domain. |
| **Playbook** | A documented response procedure for a type of alert. |
| **False positive** | An alert that looks suspicious but is benign activity. |

### Executive summary

SOC Fundamentals introduces defensive work from the analyst's seat: what telemetry
exists, how an alert reaches a queue, and how an investigation is documented.

For offensive testers, the room is a useful mirror. Every finding you report either
produces an alert or it does not, and that difference determines how quickly the
organisation can respond.

### Room information

| Field | Value |
| --- | --- |
| Platform | TryHackMe |
| Room | SOC Fundamentals |
| Difficulty | Beginner |
| Operating system | Cross-platform |
| Category | SOC, defensive security |
| Skills | Alert triage, log analysis, detection reasoning |

### Objectives

- Describe the SOC roles and the path from telemetry to alert.
- Triage an alert using a consistent method.
- Read common log sources: authentication, process, network.
- Write an investigation note that another analyst can follow.

### Tools used

| Tool | Purpose |
| --- | --- |
| SIEM interface | Alert review |
| Wireshark | Packet-level inspection |
| Sysmon / Windows Event Viewer | Process and authentication telemetry |
| MITRE ATT&CK | Technique mapping |

## Understand — How it works under the hood

SOC work starts with visibility: logs from endpoints, network devices, identity systems and applications flow into a SIEM. Detection rules look for suspicious patterns, such as repeated failed logins followed by success, unusual PowerShell, beaconing DNS or access from impossible locations. An analyst triages the alert by checking context, correlating events and deciding whether it is genuine. Escalation triggers containment, investigation, eradication and recovery. Attack techniques that leave little telemetry are harder to detect, which is why understanding logs helps both attackers and defenders.

### How it works, step by step

1. **Receive the alert.** Read the rule, severity, time and affected asset.
2. **Gather context.** Check the user, host, process tree, IP reputation and recent changes.
3. **Correlate logs.** Look for related events before and after the alert window.
4. **Decide and document.** Mark true or false positive, record evidence and escalate if needed.
5. **Improve.** Tune rules and add log sources so the next similar event is clearer.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Initial reconnaissance

In a SOC, "reconnaissance" means establishing context before touching the alert:

| Question | Source |
| --- | --- |
| What is the asset? | Asset inventory, CMDB |
| Who normally uses it? | Identity data |
| Is it internet-facing? | Network map |
| What is normal for this host? | Baselines, historical alerts |
| Is there a change record? | Ticketing system |

An alert without context generates false positives. Context is the analyst's main
advantage over an automated rule.

### Enumeration

#### Log sources

| Source | What it answers |
| --- | --- |
| Authentication logs | Who logged in, from where, with what result |
| Process creation | What executed and with which parent |
| Network flows | Which hosts talked, on which ports, how much |
| DNS queries | What was resolved, including rare domains |
| File integrity | What changed on disk |
| Cloud audit logs | Which API calls were made by whom |

#### Building a timeline

```text
14:02:11  login success  user=svc_backup  src=10.0.4.21
14:02:40  process start  cmd=powershell.exe -enc <blob>  parent=winword.exe
14:03:05  network        dst=203.0.113.10:443  bytes_out=182k
```

The parent-child relationship in the second line is the finding. `powershell.exe`
launched by `winword.exe` is abnormal in almost every environment.

### Alert triage

A four-step loop:

1. **Validate.** Is the alert real or a known benign pattern?
2. **Scope.** Which hosts, accounts and data are involved?
3. **Contain.** What action limits damage without destroying evidence?
4. **Document.** What did you check, what did you conclude, what did you do?

```text
Alert:  Suspicious encoded PowerShell
Verdict: True positive
Scope:  Host FIN-07, user j.adeyemi, outbound to 203.0.113.10
Action: Host isolated, credentials reset, sample submitted
Notes:  Parent process winword.exe; macro-enabled document from email
```

### Vulnerability identification

In defensive terms, "vulnerability" is a detection gap:

- No alert for a technique you know is used.
- An alert with no context, generating fatigue.
- Telemetry missing from a critical host.
- A rule that fires only after the damage is done.

Map these against ATT&CK to see which techniques are invisible.

### Exploitation

Not applicable. The equivalent exercise is simulating a technique in a lab and
checking whether it produces an alert with enough context to investigate.

### Privilege escalation

Not applicable in a defensive room, though the mirror question is useful: would you
detect privilege escalation? Which event IDs, which process ancestry, which
authentication patterns?

### Flags and completion evidence

Answers are redacted. Record the log line that supported each conclusion; that is
the transferable artefact.

## Master — Advanced edge cases, chaining and defense

Experienced defenders map detections to frameworks such as MITRE ATT&CK, build timelines and avoid tunnel vision on a single IOC. They know enumeration and recon often look like normal traffic, while credential dumping, lateral movement and persistence create distinctive telemetry. They write clear incident notes for responders and communicate uncertainty. For offensive testers, thinking like a SOC analyst improves stealth, evidence handling and report quality: if your exploit would trigger an alert, say so and suggest detection opportunities.

### Detection and response habits

- Centralise logs from identity, endpoint, network and application sources with accurate clocks.
- Triage alerts using context, not a single indicator; document decisions and escalation.
- Turn incidents into detection improvements and test playbooks regularly.

### Common beginner mistakes

- Blocking an IOC and closing the alert without checking whether the host is still compromised.
- Ignoring false positives instead of tuning the rule.
- Trusting a single log source with no corroboration.
- Writing incident notes that cannot be understood by the next analyst.

### Lessons learned

- Alerts are hypotheses; context decides the verdict.
- Parent-child process relationships are the highest-value signal in endpoint logs.
- Time synchronisation across sources is a prerequisite for timelines.
- Detection quality depends on telemetry coverage, not on rule count.
- Documentation is part of the investigation, not an afterthought.

### Mitigation and remediation

| Gap | Control |
| --- | --- |
| No process telemetry | Deploy Sysmon with a reviewed configuration |
| Alert fatigue | Tune rules, add context, measure false-positive rate |
| No asset context | Maintain an inventory linked to identity data |
| Slow containment | Pre-approved isolation playbooks |

### References

- TryHackMe — SOC Fundamentals.
- MITRE ATT&CK — technique and detection mapping.
- Microsoft — Sysmon documentation.
- NIST SP 800-61 — incident handling guide.
