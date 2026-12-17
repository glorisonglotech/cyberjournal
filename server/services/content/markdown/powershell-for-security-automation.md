## Know — Foundations and terminology

PowerShell is Microsoft's command-line shell and scripting language for Windows, and it also runs on Linux and macOS. Unlike older Windows shells that pass plain text, PowerShell passes objects with named properties. That makes it powerful for security work: you can query users, processes, services, network connections and event logs, filter them, and send the results to another command without parsing columns of text.

Security testers meet PowerShell in two places. On Windows targets, it is the main way to enumerate the system and automate checks. In defensive work, PowerShell logging and script-block auditing are a major source of evidence. Attackers also abuse PowerShell, which is why execution policy, logging and constrained language mode matter.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| Cmdlet | A built-in PowerShell command with a Verb-Noun name, such as `Get-Process` or `Get-ChildItem`. |
| Pipeline (`|`) | Passes objects from one command to the next. The next command receives structured objects, not formatted text. |
| Object property | A named field on an object, such as `Name`, `Id` or `Path`. `Select-Object` chooses properties. |
| Provider | A virtual drive such as `C:` or `HKLM:` that PowerShell commands can browse like a filesystem. |
| Execution policy | A client-side setting that controls whether scripts may run. It is not a security boundary. |
| `-EncodedCommand` | Runs a Base64-encoded UTF-16LE command string. Legitimate for some automation, commonly abused for obfuscation. |
| Script block logging | A Windows logging feature that records PowerShell code, including decoded script blocks, for defenders. |

## Understand — How it works under the hood

PowerShell parses a command line into tokens and arguments. Cmdlets accept parameters and return .NET objects. The pipeline passes those objects live, so `Get-Process | Where-Object CPU -gt 20 | Sort-Object CPU -Descending` filters and sorts by real numeric properties. `Format-Table` or `ConvertTo-Json` only changes presentation at the end. This object model is why PowerShell scripts are less brittle than parsing text with `findstr` or `awk`.

On Windows, PowerShell runs under the user's token. If you start it as Administrator or SYSTEM, it inherits those rights. Execution policy defaults to `Restricted` on client Windows and `RemoteSigned` on servers, but it can be bypassed with `-ExecutionPolicy Bypass` for a single process, so it prevents accidents rather than attacks. Constrained Language Mode and AppLocker can restrict what a session may do. PowerShell can also load .NET classes, call Win32 APIs through `Add-Type` and interact with WMI/CIM, which is why it is both a powerful administrative tool and a common attacker tool.

### How it works, step by step

1. **Start a session.** `powershell.exe` on Windows or `pwsh` on modern cross-platform installs.
2. **Discover commands.** `Get-Command`, `Get-Help` and `Get-Member` explain available cmdlets, parameters and object properties.
3. **Collect objects.** Query processes, services, users, files or logs with `Get-*` cmdlets.
4. **Filter and shape.** Use `Where-Object`, `Select-Object`, `Sort-Object` and `ForEach-Object` in the pipeline.
5. **Export or act.** Write JSON, CSV or HTML for reports, or pass objects to actions such as `Stop-Process` only when authorised.

## Practice — Step-by-step walkthrough

> Run these examples on your own Windows lab VM. Some commands read event logs or services and require Administrator rights. Read destructive commands before running them.

### Step 1 — Explore the shell and help

```powershell
$PSVersionTable
Get-Command Get-Process | Format-List Name, CommandType, Source
Get-Help Get-ChildItem -Examples
```

```text
Name        : Get-Process
CommandType : Cmdlet
Source      : Microsoft.PowerShell.Management
```

`Get-Help` with `-Online` opens official documentation. `Get-Member` shows the properties and methods of an object returned by a command.

### Step 2 — List files and inspect objects

```powershell
Get-ChildItem C:\Windows\System32\drivers\etc
Get-Content C:\Windows\System32\drivers\etc\hosts
Get-ChildItem C:\Users -Recurse -Filter *.kdbx -ErrorAction SilentlyContinue |
  Select-Object FullName, Length, LastWriteTime
```

`-ErrorAction SilentlyContinue` suppresses access-denied noise. `Select-Object` chooses properties rather than cutting text, so spaces in names do not break later steps.

### Step 3 — Enumerate local users, groups and administrators

```powershell
Get-LocalUser | Select-Object Name, Enabled, LastLogon
Get-LocalGroup | Select-Object Name
Get-LocalGroupMember -Group "Administrators"
Get-LocalGroupMember -Group "Remote Desktop Users" -ErrorAction SilentlyContinue
```

```text
Name       Enabled LastLogon
----       ------- ---------
Administrator False
student     True    17/12/2026 09:14:22
```

Local group membership is a common privilege-escalation clue. On a domain-joined system, `whoami /groups` and `net group "Domain Admins" /domain` (with domain credentials) show domain context.

### Step 4 — Inspect processes, services and network connections

```powershell
Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name, Id, CPU, Path
Get-Service | Where-Object Status -eq "Running" | Select-Object Name, DisplayName
Get-NetTCPConnection -State Listen | Sort-Object LocalPort |
  Select-Object LocalAddress, LocalPort, OwningProcess
Get-NetTCPConnection -State Established | Select-Object LocalAddress, LocalPort, RemoteAddress, RemotePort, OwningProcess
```

Join process and connection data:

```powershell
Get-NetTCPConnection -State Listen |
  Select-Object LocalAddress, LocalPort, OwningProcess,
    @{Name="Process";Expression={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}},
    @{Name="Path";Expression={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).Path}}
```

This is useful on a Windows host where you need to know which binary listens on a port. It is read-only; do not stop services in a client environment without approval.

### Step 5 — Search files and registry for clues

```powershell
Get-ChildItem C:\ -Recurse -Include *.config,*.xml,*.txt,*.ps1 -ErrorAction SilentlyContinue |
  Select-String -Pattern "password|passwd|secret|api[_-]?key" -SimpleMatch:$false |
  Select-Object Path, LineNumber, Line -First 30
```

Filter carefully; recursive searches are slow and can touch many files. For targeted checks:

```powershell
Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run"
Get-ItemProperty "HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run"
Get-ScheduledTask | Where-Object State -eq "Ready" |
  Select-Object TaskName, TaskPath, @{n="Action";e={$_.Actions.Execute}}
```

For defence, Run keys and scheduled tasks are common persistence locations and should be reviewed against a known-good baseline.

### Step 6 — Read event logs and export findings

```powershell
Get-WinEvent -LogName Security -MaxEvents 20 |
  Select-Object TimeCreated, Id, ProviderName, @{n="Message";e={$_.Message.Substring(0,[Math]::Min(120,$_.Message.Length))}}
Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-PowerShell/Operational"; Id=4104} -MaxEvents 5 |
  Select-Object TimeCreated, Id, Message
```

Event ID 4104 is script block logging. If it is enabled, it records PowerShell code that was executed, which is valuable for both blue teams and post-compromise investigation.

Export structured data:

```powershell
$report = Get-LocalUser | Select-Object Name, Enabled, LastLogon
$report | ConvertTo-Json | Set-Content .\local-users.json
$report | Export-Csv .\local-users.csv -NoTypeInformation
```

`ConvertTo-Json` and `Export-Csv` produce data that other tools can parse. Avoid `Out-File` on raw objects unless you want a human-readable table.

### Step 7 — Write a small script with parameters and error handling

```powershell
param(
  [Parameter(Mandatory)][string[]]$ComputerName,
  [string]$OutputPath = ".\service-report.csv"
)
$results = foreach ($name in $ComputerName) {
  try {
    Get-Service -ComputerName $name -ErrorAction Stop |
      Select-Object @{n="Computer";e={$name}}, Name, Status, DisplayName
  } catch {
    [pscustomobject]@{ Computer = $name; Name = "ERROR"; Status = "Unreachable"; DisplayName = $_.Exception.Message }
  }
}
$results | Export-Csv -Path $OutputPath -NoTypeInformation
```

Run it with:

```powershell
.\service-report.ps1 -ComputerName localhost -OutputPath .\services.csv
```

Use `Get-Help .\service-report.ps1 -Detailed` to see the parameter help. If script execution is blocked on your lab, start a process with `-ExecutionPolicy Bypass` for that session only; do not change machine-wide policy without permission.

## Master — Advanced edge cases, chaining and defense

### Object-first thinking

Most PowerShell mistakes come from treating output as text. `Select-Object -ExpandProperty Name` returns strings, while `Select-Object Name` returns objects with a Name property. `Where-Object` can use simplified syntax (`Where-Object Status -eq "Running"`) or script blocks (`Where-Object { $_.Status -eq "Running" }`). When a property is an array, use `ForEach-Object` or calculated properties rather than splitting formatted tables.

For remote work, `Invoke-Command -ComputerName host -ScriptBlock { ... }` uses WinRM, and `Enter-PSSession` gives an interactive remote session. Both require credentials and firewall rules. Credentials should come from `Get-Credential` or a secure secret store, never hardcoded in a script. For post-exploitation labs, PowerView and BloodHound collectors use these same primitives; run them only on authorised hosts and remove generated data afterwards.

### Edge cases and common traps

- **Execution policy is not a security boundary.** Attackers use `-ExecutionPolicy Bypass`, download-and-execute and `-EncodedCommand`. Defenders need logging, constrained language mode and application control.
- **Encoded commands.** Decode with `[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String($s))`; the encoding is UTF-16LE. Base64 is not encryption.
- **Profiles and modules.** A user profile (`$PROFILE`) or module can run code when PowerShell starts. Check profile files during investigation and avoid loading untrusted modules with `Import-Module`.
- **Constrained Language Mode.** If `$ExecutionContext.SessionState.LanguageMode` returns `ConstrainedLanguage`, many .NET methods and Add-Type calls are blocked. Do not look for bypasses outside an authorised lab.
- **32-bit vs 64-bit.** On 64-bit Windows, a 32-bit PowerShell process sees a different registry view and System32 redirect. Check `[Environment]::Is64BitProcess`.
- **Credential exposure.** `ConvertTo-SecureString -AsPlainText` and command-line passwords can leak through transcripts, history and process lists. Use the credential manager or a vault for real secrets.
- **Logging.** Transcription (`Start-Transcript`) records console output, but it may miss objects or secrets; use it for audit notes, not as a security control.

### Defensive view

Enable PowerShell script block logging (Event ID 4104) and module logging, centralise Windows event logs and alert on encoded commands, download-and-execute patterns, suspicious `Add-Type` use and execution from temp folders. Use AppLocker or WDAC with Constrained Language Mode for non-admin users. Remove unnecessary local administrator rights, rotate credentials and audit scheduled tasks and Run keys. Offensive testers should expect these controls to create evidence and mention detection opportunities in reports.

### Common beginner mistakes

- Piping to `Format-Table` early, then trying to filter formatted text instead of objects.
- Using `-ErrorAction SilentlyContinue` everywhere and hiding real failures.
- Hardcoding passwords in scripts or passing them on the command line.
- Running recursive searches across entire drives and slowing the host.
- Assuming a script works on both Windows PowerShell 5.1 and PowerShell 7; test the target version.
- Changing machine-wide execution policy on a client system instead of using a scoped process flag.

### Practice lab

1. On a lab VM, list local users, administrators and running services, and export them to CSV and JSON.
2. Join listening ports with process names and paths, then explain each listening service.
3. Search a small test folder for a planted secret and record only file paths and line numbers.
4. Read the last ten Security log events and one PowerShell 4104 event if logging is enabled.
5. Write a parameterised script that accepts a computer name and writes a service report to a chosen path, with error handling for unreachable hosts.

### Further reading

- PowerShell documentation: https://learn.microsoft.com/powershell/
- about_Execution_Policies: https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_execution_policies
- about_Automatic_Variables and about_Operators: https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/
- MITRE ATT&CK PowerShell techniques: https://attack.mitre.org/techniques/T1059/001/
