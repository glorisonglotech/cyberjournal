> [!NOTE]
> **Room notes, not a solution dump.** Values obtained inside the live room
> (credentials, hashes, flags) are redacted, and terminal output shown here is
> illustrative of the pattern you should expect. Work the room yourself to obtain
> the real values — the point of these notes is the reasoning, not the answers.

## Know — Foundations and terminology

Linux Fundamentals Part 1 is a beginner TryHackMe room about using a Linux machine through a shell. It covers logging in over SSH, finding your way around folders, reading files, permissions and running commands. The room matters because almost every later security tool and server runs on Linux. Fluency with the shell is a prerequisite, not an optional extra.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **SSH** | Secure Shell, used to log in to the remote lab machine. |
| **Filesystem tree** | Linux starts at / and has directories such as /home, /etc, /var and /tmp. |
| **Absolute/relative path** | A path starting with / is absolute; one starting from your current folder is relative. |
| **Permission bits** | rwx for owner, group and others, shown by ls -l. |
| **Root user** | UID 0, the administrator with full rights. |
| **Shell command** | A program plus options and arguments, such as ls -la /home. |

### Executive summary

Linux Fundamentals Part 1 is a guided room, and it is easy to finish without
learning anything. Treated as a lab, it establishes the habits that later rooms
assume: reading command output, understanding paths, and knowing how permissions
are represented.

The room covers navigation, file inspection, permissions, and basic process
management. None of it is advanced. All of it is prerequisite knowledge for
privilege escalation, where a misread permission is the difference between a dead
end and root.

### Room information

| Field | Value |
| --- | --- |
| Platform | TryHackMe |
| Room | Linux Fundamentals Part 1 |
| Difficulty | Beginner |
| Operating system | Linux |
| Category | Linux fundamentals |
| Skills | Navigation, file inspection, permissions, processes |

### Objectives

- Move around a filesystem confidently without a GUI.
- Inspect files with `ls`, `file`, `cat`, `head`, `less` and `find`.
- Read and interpret permission bits, ownership and special bits.
- Inspect running processes and understand the parent/child relationship.

### Tools used

| Tool | Purpose |
| --- | --- |
| `ssh` | Connect to the target machine |
| `ls`, `cd`, `pwd` | Navigation |
| `find`, `grep` | Locating content |
| `chmod`, `chown` | Permission changes in the lab |
| `ps`, `top` | Process inspection |

## Understand — How it works under the hood

When you SSH in, the server starts a shell as your user in your home directory. Every command runs with that user's permissions. Paths resolve from your working directory unless they start with /. Files and folders carry an owner, group and permission bits; read, write and execute mean different things for files and directories. Standard commands such as pwd, cd, ls, cat, find and grep let you inspect and process the system. Understanding permissions now explains later privilege escalation: a process can only do what its user is allowed to do.

### How it works, step by step

1. **Connect.** Use the provided SSH command and credentials to reach the lab shell.
2. **Orient.** Run pwd, ls -la and whoami to see where you are and who you are.
3. **Navigate and read.** Use cd, cat, less, find and grep on the room's target files.
4. **Check permissions.** Use ls -l and stat to read owner, group and mode bits.
5. **Record findings.** Note commands and answers in your own words.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Initial reconnaissance

The room provides credentials and a host. Connect and orient yourself before
running anything else:

```bash
ssh <user>@<room-ip>
pwd
whoami
id
uname -a
cat /etc/os-release
```

`id` matters more than `whoami`: it shows group membership, which is where most
Linux privilege paths begin.

> [!TIP]
> Run `id` immediately on every new shell. The groups column tells you what the
> account can already reach.

### Enumeration

#### The filesystem

```bash
ls -la /
ls -la ~
find / -maxdepth 2 -type d 2>/dev/null | sort
```

The `2>/dev/null` habit is deliberate: suppressing permission errors keeps the
useful output readable.

#### File inspection

```bash
file /etc/passwd
head -5 /etc/passwd
less /etc/hosts
```

`file` tells you what something is regardless of its extension. That becomes
important later, when a `.txt` is actually a binary or an archive.

#### Permissions

```bash
ls -l /etc/shadow
stat /usr/bin/passwd
```

Read the mode as three groups: owner, group, other. `r` is 4, `w` is 2, `x` is 1.
A file mode of `4755` means setuid is set — the binary runs with the owner's
privileges. The room does not exploit that, but it introduces the notation.

#### Processes

```bash
ps aux | head
ps -eo pid,ppid,user,cmd --sort=pid | tail -20
```

Note which processes run as root and which are children of `systemd`. The parent
relationship explains why killing some processes restarts them.

### Vulnerability identification

This room has no vulnerability to exploit. The "finding" is knowledge: the
permission model and the process model that later rooms abuse.

If you want to practise identification here, ask of each file you inspect:

- Who owns it?
- Who can write to it?
- Does it run with elevated privileges?
- Is it in a directory anyone can modify?

Those four questions are the core of Linux privilege escalation.

### Exploitation

Not applicable. The room's exercises are guided commands; complete them and note
what each output means.

### Privilege escalation

Not applicable at this stage. However, the room introduces the vocabulary:

| Concept | Why it matters later |
| --- | --- |
| SUID | A binary that runs as its owner |
| Writable directories | A place to plant files |
| Cron jobs | Code that runs as another user on a schedule |
| `sudo -l` | The first command to run after a shell |

### Flags and completion evidence

Room answers are redacted here. In your own notes, record:

- The command that produced each answer.
- The output format (so you can recognise it later).
- One sentence on why the answer was where it was.

## Master — Advanced edge cases, chaining and defense

Strong beginners practise without the walkthrough. Use find with -name, -type, -size and -perm to locate files; use man and --help to learn flags; use grep -r to search text. Understand that execute on a directory lets you enter it, read on a directory lets you list names, and write lets you create or delete entries. Know how sandboxed labs differ from real hosts. After the room, reproduce the tasks on your own VM and explain the output of ls -l, ps aux and cat /etc/passwd.

### Practical Linux habits

- Use normal user accounts and sudo only when needed.
- Set least-privilege file modes; do not make files world-writable.
- Read logs and review permissions regularly instead of only when something breaks.

### Common beginner mistakes

- Using cd with relative paths without checking pwd first.
- Ignoring permission-denied errors instead of reading the ownership and mode.
- Copying room answers without practising commands on a fresh shell.
- Running commands as root out of habit.

### Lessons learned

- `id` before anything else; groups are capability.
- `file` beats trusting extensions.
- Permission bits are arithmetic, not trivia.
- Suppressing stderr makes enumeration output usable.
- A guided room is only useful if you explain each step to yourself.

### Mitigation and remediation

Not applicable to the room. For a real system, the corresponding controls are:

- Least-privilege accounts and groups.
- No world-writable directories in `PATH`.
- Regular review of SUID binaries.
- Logging of privilege changes (`sudo`, `su`).

### References

- TryHackMe — Linux Fundamentals Part 1.
- `man 7 file-hierarchy`, `man 1 chmod`, `man 5 passwd`.
- OverTheWire Bandit — a complementary progression.
