## How computers talk to each other

Computers connect through networks. Understanding how that works is essential for cybersecurity because many attacks happen over the network. This tutorial explains the basics: IP addresses, ports, DNS and how data moves.

## Learning objectives

By the end of this tutorial you will understand:

- What an IP address is and how it identifies a computer.
- What a port is and how services use them.
- What DNS is and how it turns names into addresses.
- How data moves in packets.

## Prerequisites

None. This is the fifth tutorial in the beginner series.

## What is a network?

A network is two or more computers connected so they can communicate. The internet is a global network of networks.

When you visit a website, your computer sends data through the internet to a server, and the server sends data back.

## IP addresses

An IP address is like a phone number for a computer. It identifies the computer on the network.

### IPv4 vs IPv6

| Type | Example | Notes |
| --- | --- | --- |
| **IPv4** | `192.168.1.1` | Older, still widely used |
| **IPv6** | `2001:0db8:85a3::8a2e:0370:7334` | Newer, supports more devices |

### Private vs public IP addresses

| Type | Example | What it means |
| --- | --- | --- |
| **Private** | `192.168.1.10` | Inside your home or office network |
| **Public** | `203.0.113.45` | Visible on the internet |

Your router has a public IP address. Your devices have private IP addresses. The router translates between them.

## Ports

A port is like a door on a computer. Each service uses a specific port.

| Port | Service | What it is for |
| --- | --- | --- |
| **80** | HTTP | Unencrypted web traffic |
| **443** | HTTPS | Encrypted web traffic |
| **22** | SSH | Remote login |
| **53** | DNS | Domain name resolution |
| **3389** | RDP | Remote desktop (Windows) |

### How ports work

When you connect to a website, your browser connects to port 80 or 443 on the server. The server knows which service to use based on the port.

**Example:** `http://example.com` connects to port 80. `https://example.com` connects to port 443.

## DNS (Domain Name System)

DNS is like the phonebook of the internet. It turns domain names into IP addresses.

### How DNS works

1. You type `example.com` in your browser.
2. Your computer asks a DNS server: "What is the IP address of `example.com`?"
3. The DNS server replies: `93.184.216.34`.
4. Your browser connects to that IP address.

Without DNS, you would have to remember IP addresses like `93.184.216.34` instead of names like `example.com`.

### DNS records

| Record type | What it does | Example |
| --- | --- | --- |
| **A** | Maps a name to an IPv4 address | `example.com → 93.184.216.34` |
| **AAAA** | Maps a name to an IPv6 address | `example.com → 2606:2800:220:1:248:1893:25c8:1946` |
| **CNAME** | Alias for another name | `www.example.com → example.com` |
| **MX** | Mail server for a domain | `example.com → mail.example.com` |

## Packets

Data travels over the network in small chunks called packets. Think of a letter being sent in an envelope.

### How packets work

1. Your computer breaks data into packets.
2. Each packet has a destination IP address and port.
3. Packets travel through routers to the destination.
4. The destination reassembles the packets into the original data.

### Why packets matter

- Packets can be intercepted (packet sniffing).
- Packets can be blocked (firewalls).
- Packets can be spoofed (sending fake packets).

## Firewalls

A firewall is a security device that controls which packets are allowed through.

### How firewalls work

A firewall has rules like:
- Allow traffic on port 80 (web).
- Block traffic on port 22 (SSH) from outside the network.
- Allow traffic from a specific IP address.

**Why this matters:** Firewalls are a first line of defence. Misconfigured firewalls are a common security issue.

## Common networking commands

| Command | What it does | Example |
| --- | --- | --- |
| `ping` | Check if a computer is reachable | `ping example.com` |
| `traceroute` | Show the path packets take | `traceroute example.com` |
| `nslookup` | Look up a DNS record | `nslookup example.com` |
| `netstat` | Show open ports and connections | `netstat -an` |

## What this means for security

Understanding networking is critical because:

- Many attacks happen over the network (phishing, man-in-the-middle, DDoS).
- You need to understand ports to know which services are exposed.
- DNS misconfigurations can lead to vulnerabilities.
- Firewalls protect networks, but only if configured correctly.

## Common mistakes

- Confusing private and public IP addresses.
- Not understanding that ports are specific to services.
- Assuming DNS is always correct (it can be poisoned).
- Forgetting that packets can be intercepted.

## Practice

No tools needed. Answer these questions:

1. What is the difference between a private and a public IP address?
2. What port does HTTPS use?
3. What does DNS do?
4. What is a packet?
5. What is a firewall?

## Further reading

- "Computer Networking: A Top-Down Approach" by Kurose and Ross (more advanced).
- "Network Warrior" by Gary Donahue (practical guide).
