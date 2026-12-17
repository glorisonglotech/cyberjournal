## Know — Foundations and terminology

A terminal is a text interface to the operating system. You type a command, the shell reads it, runs a program and shows output. It feels less friendly than a mouse, but it can repeat a task on a thousand files, save exact steps and work on remote servers without a graphical desktop. Most security tools are designed for the terminal first.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **Shell** | The program that reads your commands and starts other programs, commonly bash or zsh. |
| **Command** | A program name plus options and arguments, such as ls -la /etc. |
| **Working directory** | The folder your shell currently stands in, shown by pwd. |
| **Pipe** | Connects one command's output to another command's input with the | symbol. |
| **Redirect** | Sends output to a file with > or appends it with >>. |
| **Standard streams** | stdin (input), stdout (normal output) and stderr (errors), numbered 0, 1 and 2. |

### Your first commands in the terminal

The terminal (or command line) is how you talk to a computer directly. It looks intimidating, but it is just a text interface. Once you learn a few commands, you can do almost anything faster than with a mouse.

This tutorial teaches you the basics — no prior experience needed.

### Learning objectives

By the end of this tutorial you will be able to:

- Open a terminal on your computer.
- Navigate between folders.
- List files and read their contents.
- Run simple commands.

### Prerequisites

None. This is the fourth tutorial in the beginner series.

## Understand — How it works under the hood

When you press Enter, the shell expands variables and wildcards, splits the line into words, finds the program on PATH and asks the kernel to run it. The process starts with your user ID and permissions. Output goes to stdout, which normally appears on the terminal; errors go to stderr. Pipes and redirects change where those streams point, so commands can cooperate without temporary files. This model explains common surprises: a wildcard can expand to more files than expected, spaces split arguments unless quoted, and an error message may not appear in a pipe because stderr bypasses stdout.

### How it works, step by step

1. **Open a terminal.** You get a prompt showing your user, host and current directory.
2. **Find your place.** pwd prints the working directory; ls lists its files.
3. **Move and read.** cd changes directory; cat, less and head show file contents.
4. **Run and combine.** Commands accept flags and arguments; pipes feed output into the next tool.
5. **Inspect the result.** Check exit status and error output before trusting the result.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### Opening a terminal

| Operating system | How to open it |
| --- | --- |
| **Windows** | Press `Win + R`, type `cmd`, or search "Command Prompt" or "PowerShell" |
| **macOS** | Open "Terminal" from Applications → Utilities, or search "Terminal" |
| **Linux** | Press `Ctrl + Alt + T`, or search "Terminal" |

When you open it, you will see a prompt like this:

```text
user@computer:~$
```

This is waiting for you to type a command.

### The prompt explained

The prompt tells you where you are:

| Part | Meaning |
| --- | --- |
| `user` | Your username |
| `computer` | The computer's name |
| `~` | Your home folder |
| `$` | You are a normal user (root users see `#`) |

### Navigation commands

#### Where am I?

```bash
pwd
```

`pwd` stands for "print working directory." It shows you the full path of where you are.

**Example output:**

```text
/home/user
```

#### List files

```bash
ls
```

`ls` lists the files and folders in the current directory.

**Example output:**

```text
documents  downloads  pictures  notes.txt
```

On Windows, the command is `dir`.

#### Go into a folder

```bash
cd documents
```

`cd` stands for "change directory." This moves you into the `documents` folder.

#### Go back

```bash
cd ..
```

`..` means "the folder above this one." This moves you up one level.

#### Go home

```bash
cd ~
```

`~` is a shortcut for your home folder.

### Reading files

#### View a file's contents

```bash
cat notes.txt
```

`cat` prints the entire file to the screen.

**Example output:**

```text
Hello, this is my notes file.
```

#### View a file page by page

```bash
less notes.txt
```

`less` lets you scroll through a long file. Press `q` to quit.

### Creating and deleting

#### Create a folder

```bash
mkdir new-folder
```

`mkdir` stands for "make directory."

#### Create a file

```bash
touch new-file.txt
```

`touch` creates an empty file.

#### Delete a file

```bash
rm file.txt
```

`rm` removes a file. **Warning:** This is permanent. There is no recycle bin in the terminal.

#### Delete a folder

```bash
rm -r folder
```

`-r` means "recursive" — delete the folder and everything inside it.

**Be very careful with `rm`.** Once you delete something, it is gone.

### Getting help

#### See what a command does

```bash
man ls
```

`man` shows the manual page for a command. Press `q` to quit.

#### See command options

```bash
ls --help
```

Many commands accept `--help` to show a summary of options.

### Common commands summary

| Command | What it does |
| --- | --- |
| `pwd` | Show where you are |
| `ls` | List files |
| `cd folder` | Go into a folder |
| `cd ..` | Go back one level |
| `cd ~` | Go to your home folder |
| `cat file` | Show a file's contents |
| `mkdir folder` | Create a folder |
| `touch file` | Create an empty file |
| `rm file` | Delete a file |
| `rm -r folder` | Delete a folder |

### Why this matters for security

Security tools are almost always command-line tools. To use them, you need to be comfortable in the terminal. The more you practice, the faster you will work.

## Master — Advanced edge cases, chaining and defense

Advanced users treat the terminal as a reproducible workspace. They inspect manuals with man and --help, use tab completion and history, and understand quoting, globbing and exit codes. They save a command's output with tee, search it with grep, select fields with cut or awk and repeat commands over lists with while read or xargs. They know that Ctrl+C interrupts, Ctrl+D ends input and Ctrl+Z suspends, and that piping into a pager stops output from scrolling. These habits make later work in Nmap, Git, Bash and remote shell sessions far less error-prone.

### Safe terminal habits

- Read a command before running it, especially with sudo, rm or wildcards.
- Use a non-root account for daily work and keep backups of files you modify.
- Quote variables and paths that may contain spaces or special characters.

### Common mistakes

- Running `rm` without checking what you are deleting.
- Forgetting that `..` means "up one level" and getting lost.
- Not using `man` or `--help` when a command does not work.

### Practice

Open a terminal and try these:

1. Run `pwd` to see where you are.
2. Run `ls` to see what is there.
3. Create a folder with `mkdir practice`.
4. Go into it with `cd practice`.
5. Create a file with `touch test.txt`.
6. Go back with `cd ..`.
7. Delete the folder with `rm -r practice`.

### Further reading

- "The Linux Command Line" by William Shotts (free online).
- Your terminal's built-in help: `man` or `--help`.
