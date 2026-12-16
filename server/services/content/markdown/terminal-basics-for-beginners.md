## Your first commands in the terminal

The terminal (or command line) is how you talk to a computer directly. It looks intimidating, but it is just a text interface. Once you learn a few commands, you can do almost anything faster than with a mouse.

This tutorial teaches you the basics — no prior experience needed.

## Learning objectives

By the end of this tutorial you will be able to:

- Open a terminal on your computer.
- Navigate between folders.
- List files and read their contents.
- Run simple commands.

## Prerequisites

None. This is the fourth tutorial in the beginner series.

## Opening a terminal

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

## The prompt explained

The prompt tells you where you are:

| Part | Meaning |
| --- | --- |
| `user` | Your username |
| `computer` | The computer's name |
| `~` | Your home folder |
| `$` | You are a normal user (root users see `#`) |

## Navigation commands

### Where am I?

```bash
pwd
```

`pwd` stands for "print working directory." It shows you the full path of where you are.

**Example output:**

```text
/home/user
```

### List files

```bash
ls
```

`ls` lists the files and folders in the current directory.

**Example output:**

```text
documents  downloads  pictures  notes.txt
```

On Windows, the command is `dir`.

### Go into a folder

```bash
cd documents
```

`cd` stands for "change directory." This moves you into the `documents` folder.

### Go back

```bash
cd ..
```

`..` means "the folder above this one." This moves you up one level.

### Go home

```bash
cd ~
```

`~` is a shortcut for your home folder.

## Reading files

### View a file's contents

```bash
cat notes.txt
```

`cat` prints the entire file to the screen.

**Example output:**

```text
Hello, this is my notes file.
```

### View a file page by page

```bash
less notes.txt
```

`less` lets you scroll through a long file. Press `q` to quit.

## Creating and deleting

### Create a folder

```bash
mkdir new-folder
```

`mkdir` stands for "make directory."

### Create a file

```bash
touch new-file.txt
```

`touch` creates an empty file.

### Delete a file

```bash
rm file.txt
```

`rm` removes a file. **Warning:** This is permanent. There is no recycle bin in the terminal.

### Delete a folder

```bash
rm -r folder
```

`-r` means "recursive" — delete the folder and everything inside it.

**Be very careful with `rm`.** Once you delete something, it is gone.

## Getting help

### See what a command does

```bash
man ls
```

`man` shows the manual page for a command. Press `q` to quit.

### See command options

```bash
ls --help
```

Many commands accept `--help` to show a summary of options.

## Common commands summary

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

## Why this matters for security

Security tools are almost always command-line tools. To use them, you need to be comfortable in the terminal. The more you practice, the faster you will work.

## Common mistakes

- Running `rm` without checking what you are deleting.
- Forgetting that `..` means "up one level" and getting lost.
- Not using `man` or `--help` when a command does not work.

## Practice

Open a terminal and try these:

1. Run `pwd` to see where you are.
2. Run `ls` to see what is there.
3. Create a folder with `mkdir practice`.
4. Go into it with `cd practice`.
5. Create a file with `touch test.txt`.
6. Go back with `cd ..`.
7. Delete the folder with `rm -r practice`.

## Further reading

- "The Linux Command Line" by William Shotts (free online).
- Your terminal's built-in help: `man` or `--help`.
