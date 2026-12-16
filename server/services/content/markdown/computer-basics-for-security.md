## What a computer actually is

Before you can secure a computer, you need to understand what a computer is. This tutorial explains the basics of files, folders, processes and operating systems — the foundations of everything you will do in cybersecurity.

## Learning objectives

By the end of this tutorial you will understand:

- What an operating system does.
- What files and folders are and how they are organised.
- What processes are and why they matter.
- What user accounts and permissions are.

## Prerequisites

None. This is the second tutorial after "What is cybersecurity?"

## What is an operating system?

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

## Files and folders

A **file** is a piece of data: a document, a photo, a program, a configuration. A **folder** (or directory) is a container that holds files and other folders.

### The file system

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

### Paths

A **path** tells you where a file is in the tree.

| Path type | Example | Meaning |
| --- | --- | --- |
| **Absolute** | `/home/user/documents/notes.txt` | Starts from root |
| **Relative** | `documents/notes.txt` | Starts from where you are now |

### File extensions

The part after the dot in a filename tells you what kind of file it is.

| Extension | What it is |
| --- | --- |
| `.txt` | Plain text |
| `.jpg`, `.png` | Image |
| `.pdf` | Document |
| `.exe` | Windows program |
| `.sh` | Shell script (Linux) |
| `.js` | JavaScript code |

## Processes

A **process** is a running program. When you open a web browser, it becomes a process. When you run a command, it becomes a process.

### Why processes matter in security

- A malicious program is a process you do not want running.
- Some processes run with high privileges and can do more damage if compromised.
- You can stop suspicious processes to protect your system.

**Example:** If you see a process called `evil-malware.exe` running, you would want to stop it.

## User accounts and permissions

A **user account** is an identity on the system. Each account has permissions: what it is allowed to do.

| Permission level | What it can do |
| --- | --- |
| **Administrator / root** | Can do anything: install software, change settings, delete files |
| **Standard user** | Can use applications but cannot change system settings |
| **Guest** | Very limited access |

### Why this matters

- Never run as administrator unless you need to. If malware runs as administrator, it can destroy your system.
- In Linux, the `root` account is the administrator. Use a normal account for daily work.

## Memory and storage

There are two places computers store data:

| Type | What it is | What happens when power is off |
| --- | --- | --- |
| **RAM (memory)** | Fast, temporary storage for running programs | Data is lost |
| **Disk (storage)** | Slower, permanent storage for files | Data stays |

**Why this matters:** When you save a file, it goes to disk. When you run a program, it loads into RAM. Security tools often look at what is in memory to find malware.

## Common file locations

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

## Common mistakes

- Running as administrator all the time.
- Storing sensitive files in temporary folders.
- Not understanding the difference between RAM and disk.
- Ignoring unknown processes running on your system.

## Practice

No tools needed. Answer these questions:

1. What is the difference between a file and a folder?
2. What is the root of the file system on Linux? On Windows?
3. What is a process?
4. Why should you not run as administrator all the time?
5. What happens to data in RAM when the power is turned off?

## Further reading

- "Computer Systems: A Programmer's Perspective" by Bryant and O'Hallaron (more advanced).
- Your operating system's documentation (Windows, macOS, Linux).
