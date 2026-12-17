## Know — Foundations and terminology

A computer is a machine that stores data and follows instructions from software. Security work is mostly about knowing where data lives, who can read it, which program runs it and which account controls that program. Before you scan a network or test a website, you need the building blocks: files and folders, processes, memory, user accounts and permissions.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Operating system (OS)** | The main software that manages hardware, files, processes and users, such as Windows, Linux or macOS. |
| **Process** | A running program with its own memory, user and process ID (PID). |
| **File permission** | A rule saying which user or group may read, write or execute a file. |
| **Absolute vs relative path** | An absolute path starts at the filesystem root, such as /etc/passwd; a relative path starts from your current folder. |
| **User account** | A named identity with rights and ownership. Root or Administrator can change the whole system. |
| **Environment variable** | A named value, such as PATH, that programs and shells read at run time. |

### What a computer actually is

Before you can secure a computer, you need to understand what a computer is. This tutorial explains the basics of files, folders, processes and operating systems — the foundations of everything you will do in cybersecurity.

### Learning objectives

By the end of this tutorial you will understand:

- What an operating system does.
- What files and folders are and how they are organised.
- What processes are and why they matter.
- What user accounts and permissions are.

### Prerequisites

None. This is the second tutorial after "What is cybersecurity?"

## Understand — How it works under the hood

When you start a program, the OS creates a process, assigns it a user, loads its code into memory and gives it access to files allowed by that user's permissions. The shell is another process. Commands you type are split into arguments, looked up on PATH and executed with your rights. On Linux everything is a file, including devices and many network settings, so directory permissions and ownership matter everywhere. When an attacker gets code execution, the exploit runs with the rights of the vulnerable process. Privilege escalation is the search for a path from those rights to a stronger account.

### How it works, step by step

1. **Boot.** The OS starts, mounts filesystems and launches background services.
2. **Log in.** The system creates a user session and applies group and permission rules.
3. **Run a program.** The shell finds the program on PATH and asks the OS to create a process.
4. **File access.** The OS checks the process user against the file's owner, group and mode bits.
5. **Log or deny.** Allowed actions happen; denied actions return an error such as Permission denied.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is an operating system?

An operating system (OS) is the software that runs your computer. It manages everything: hardware, software, files and security.

Common operating systems:

| OS | Where you see it |
| --- | --- |
| **Windows** | Most personal computers |
| **macOS** | Apple computers |
| **Linux** | Servers, many security tools |
| **Android** | Phones |
| **iOS** | iPhones |

In cybersecurity, you will mostly work with Linux because it is what servers run and what security tools are built for.

### Files and folders

A **file** is a piece of data: a document, a photo, a program, a configuration. A **folder** (or directory) is a container that holds files and other folders.

#### The file system

The file system is the tree of folders and files on your computer. It starts at the **root** and branches out.

On Linux and macOS, the root is `/`. On Windows, it is a drive letter like `C:\`.

**Example structure:**

```text
/
├── home/
│   └── user/
│       ├── documents/
│       │   └── notes.txt
│       └── downloads/
│           └── image.jpg
└── etc/
    └── config
```

#### Paths

A **path** tells you where a file is in the tree.

| Path type | Example | Meaning |
| --- | --- | --- |
| **Absolute** | `/home/user/documents/notes.txt` | Starts from root |
| **Relative** | `documents/notes.txt` | Starts from where you are now |

#### File extensions

The part after the dot in a filename tells you what kind of file it is.

| Extension | What it is |
| --- | --- |
| `.txt` | Plain text |
| `.jpg`, `.png` | Image |
| `.pdf` | Document |
| `.exe` | Windows program |
| `.sh` | Shell script (Linux) |
| `.js` | JavaScript code |

### Processes

A **process** is a running program. When you open a web browser, it becomes a process. When you run a command, it becomes a process.

#### Why processes matter in security

- A malicious program is a process you do not want running.
- Some processes run with high privileges and can do more damage if compromised.
- You can stop suspicious processes to protect your system.

**Example:** If you see a process called `evil-malware.exe` running, you would want to stop it.

### User accounts and permissions

A **user account** is an identity on the system. Each account has permissions: what it is allowed to do.

| Permission level | What it can do |
| --- | --- |
| **Administrator / root** | Can do anything: install software, change settings, delete files |
| **Standard user** | Can use applications but cannot change system settings |
| **Guest** | Very limited access |

#### Why this matters

- Never run as administrator unless you need to. If malware runs as administrator, it can destroy your system.
- In Linux, the `root` account is the administrator. Use a normal account for daily work.

### Memory and storage

There are two places computers store data:

| Type | What it is | What happens when power is off |
| --- | --- | --- |
| **RAM (memory)** | Fast, temporary storage for running programs | Data is lost |
| **Disk (storage)** | Slower, permanent storage for files | Data stays |

**Why this matters:** When you save a file, it goes to disk. When you run a program, it loads into RAM. Security tools often look at what is in memory to find malware.

### Common file locations

On Linux and macOS, certain folders have specific purposes:

| Folder | Purpose |
| --- | --- |
| `/home/user` | Your personal files |
| `/etc` | System configuration files |
| `/bin`, `/usr/bin` | Programs |
| `/tmp` | Temporary files (deleted on reboot) |

On Windows:

| Folder | Purpose |
| --- | --- |
| `C:\Users\YourName` | Your personal files |
| `C:\Windows` | System files |
| `C:\Program Files` | Installed programs |

## Master — Advanced edge cases, chaining and defense

Advanced operators connect these basics to real systems. On Linux they inspect processes with ps, files opened by a process with lsof and running services with systemctl; on Windows they use Task Manager, Get-Process and Get-Service. They know that a readable environment file or backup can expose credentials, that world-writable scripts run by a scheduled job can become privilege escalation, and that deleted files may still exist in memory or backups. Strong defenders apply least privilege to services, keep sensitive files out of web roots and separate accounts by function.

### Defense and remediation

- Give each service a dedicated low-privilege account and remove write access to its code and configuration.
- Patch the OS and remove unused services, default accounts and old files.
- Enable full-disk encryption and backups so a stolen laptop or deleted file does not become a data loss event.

### Common mistakes

- Running as administrator all the time.
- Storing sensitive files in temporary folders.
- Not understanding the difference between RAM and disk.
- Ignoring unknown processes running on your system.

### Practice

No tools needed. Answer these questions:

1. What is the difference between a file and a folder?
2. What is the root of the file system on Linux? On Windows?
3. What is a process?
4. Why should you not run as administrator all the time?
5. What happens to data in RAM when the power is turned off?

### Further reading

- "Computer Systems: A Programmer's Perspective" by Bryant and O'Hallaron (more advanced).
- Your operating system's documentation (Windows, macOS, Linux).
