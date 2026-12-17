## Know — Foundations and terminology

A network lets computers exchange data. Security testing often asks three questions: which machines exist, which services listen on them, and what can a client reach that it should not. To answer those, you need IP addresses, ports, protocols, DNS and the idea of a packet.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| **IP address** | A numeric address identifying an interface on a network, such as 10.10.10.5 for IPv4 or a longer hex form for IPv6. |
| **Port** | A 16-bit number that identifies a service on a host; for example 443 is usually HTTPS and 22 is SSH. |
| **Protocol** | The agreed rules for a conversation, such as TCP, UDP, HTTP, DNS or TLS. |
| **TCP vs UDP** | TCP sets up a connection and retransmits lost data; UDP sends datagrams without a handshake. |
| **DNS** | The system that translates names such as example.com into IP addresses. |
| **Packet** | A small unit of data with headers and a payload, sent across the network. |

### How computers talk to each other

Computers connect through networks. Understanding how that works is essential for cybersecurity because many attacks happen over the network. This tutorial explains the basics: IP addresses, ports, DNS and how data moves.

### Learning objectives

By the end of this tutorial you will understand:

- What an IP address is and how it identifies a computer.
- What a port is and how services use them.
- What DNS is and how it turns names into addresses.
- How data moves in packets.

### Prerequisites

None. This is the fifth tutorial in the beginner series.

## Understand — How it works under the hood

When a browser connects to a server, it first asks DNS for the IP address. TCP then performs a handshake: the client sends SYN, the server replies SYN-ACK and the client sends ACK. Only then can application data such as an HTTP request flow. TCP tracks sequence numbers so missing pieces can be resent; UDP skips this and suits DNS queries, voice and some scanning. A listening service is identified by IP, port and protocol. Firewalls and security groups decide which packets may pass, and NAT rewrites addresses at the edge. Packet capture shows the real conversation rather than what a tool's summary claims.

### How it works, step by step

1. **Name lookup.** The client asks DNS for an IP address.
2. **Route.** The OS chooses a gateway and sends packets toward the destination.
3. **Transport handshake.** For TCP, client and server exchange SYN, SYN-ACK and ACK.
4. **Service exchange.** Application data moves on the agreed port, using protocols such as HTTP or TLS.
5. **Tear down.** The connection closes; firewalls and logs record what happened.

## Practice — Step-by-step walkthrough

> Work only in an authorised lab or within a written scope. Use test accounts and test data, keep the request rate low, and stop once you have enough evidence to prove the point.

### What is a network?

A network is two or more computers connected so they can communicate. The internet is a global network of networks.

When you visit a website, your computer sends data through the internet to a server, and the server sends data back.

### IP addresses

An IP address is like a phone number for a computer. It identifies the computer on the network.

#### IPv4 vs IPv6

| Type | Example | Notes |
| --- | --- | --- |
| **IPv4** | `192.168.1.1` | Older, still widely used |
| **IPv6** | `2001:0db8:85a3::8a2e:0370:7334` | Newer, supports more devices |

#### Private vs public IP addresses

| Type | Example | What it means |
| --- | --- | --- |
| **Private** | `192.168.1.10` | Inside your home or office network |
| **Public** | `203.0.113.45` | Visible on the internet |

Your router has a public IP address. Your devices have private IP addresses. The router translates between them.

### Ports

A port is like a door on a computer. Each service uses a specific port.

| Port | Service | What it is for |
| --- | --- | --- |
| **80** | HTTP | Unencrypted web traffic |
| **443** | HTTPS | Encrypted web traffic |
| **22** | SSH | Remote login |
| **53** | DNS | Domain name resolution |
| **3389** | RDP | Remote desktop (Windows) |

#### How ports work

When you connect to a website, your browser connects to port 80 or 443 on the server. The server knows which service to use based on the port.

**Example:** `http://example.com` connects to port 80. `https://example.com` connects to port 443.

### DNS (Domain Name System)

DNS is like the phonebook of the internet. It turns domain names into IP addresses.

#### How DNS works

1. You type `example.com` in your browser.
2. Your computer asks a DNS server: "What is the IP address of `example.com`?"
3. The DNS server replies: `93.184.216.34`.
4. Your browser connects to that IP address.

Without DNS, you would have to remember IP addresses like `93.184.216.34` instead of names like `example.com`.

#### DNS records

| Record type | What it does | Example |
| --- | --- | --- |
| **A** | Maps a name to an IPv4 address | `example.com → 93.184.216.34` |
| **AAAA** | Maps a name to an IPv6 address | `example.com → 2606:2800:220:1:248:1893:25c8:1946` |
| **CNAME** | Alias for another name | `www.example.com → example.com` |
| **MX** | Mail server for a domain | `example.com → mail.example.com` |

### Packets

Data travels over the network in small chunks called packets. Think of a letter being sent in an envelope.

#### How packets work

1. Your computer breaks data into packets.
2. Each packet has a destination IP address and port.
3. Packets travel through routers to the destination.
4. The destination reassembles the packets into the original data.

#### Why packets matter

- Packets can be intercepted (packet sniffing).
- Packets can be blocked (firewalls).
- Packets can be spoofed (sending fake packets).

### Firewalls

A firewall is a security device that controls which packets are allowed through.

#### How firewalls work

A firewall has rules like:
- Allow traffic on port 80 (web).
- Block traffic on port 22 (SSH) from outside the network.
- Allow traffic from a specific IP address.

**Why this matters:** Firewalls are a first line of defence. Misconfigured firewalls are a common security issue.

### Common networking commands

| Command | What it does | Example |
| --- | --- | --- |
| `ping` | Check if a computer is reachable | `ping example.com` |
| `traceroute` | Show the path packets take | `traceroute example.com` |
| `nslookup` | Look up a DNS record | `nslookup example.com` |
| `netstat` | Show open ports and connections | `netstat -an` |

### What this means for security

Understanding networking is critical because:

- Many attacks happen over the network (phishing, man-in-the-middle, DDoS).
- You need to understand ports to know which services are exposed.
- DNS misconfigurations can lead to vulnerabilities.
- Firewalls protect networks, but only if configured correctly.

## Master — Advanced edge cases, chaining and defense

Experienced testers combine layers instead of treating ports as isolated facts. They know that a port open on localhost may be hidden from the network, that a reverse proxy can make one IP host many sites through the Host header, and that DNS records such as A, AAAA, CNAME, MX and TXT expose different infrastructure. They read TTL values, NAT behaviour and firewall responses carefully because filtered and closed ports look different. They also know encapsulation: ARP on a local network, IP across networks, and the TCP or UDP segment inside. Wireshark, tcpdump and Nmap become much clearer once you can picture the layers.

### Defense and remediation

- Close unused ports and bind internal services to localhost or a private interface.
- Use network segmentation and default-deny firewall rules so one compromised host cannot reach everything.
- Monitor DNS and outbound connections, since malware and data theft also need network traffic.

### Common mistakes

- Confusing private and public IP addresses.
- Not understanding that ports are specific to services.
- Assuming DNS is always correct (it can be poisoned).
- Forgetting that packets can be intercepted.

### Practice

No tools needed. Answer these questions:

1. What is the difference between a private and a public IP address?
2. What port does HTTPS use?
3. What does DNS do?
4. What is a packet?
5. What is a firewall?

### Further reading

- "Computer Networking: A Top-Down Approach" by Kurose and Ross (more advanced).
- "Network Warrior" by Gary Donahue (practical guide).
