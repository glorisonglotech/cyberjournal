## Why capture your own traffic

Every tool you run — nmap, sqlmap, a browser, a script — generates packets. If
you cannot see them, you are guessing. Wireshark shows you exactly what left
your machine: credentials in cleartext, tokens in headers, and protocol
behaviour you did not expect.

This tutorial covers the capture and display filters that matter for security
work, and how to pull evidence out of a capture.

## Learning objectives

- Capture traffic on the right interface with the right filter.
- Read a TCP stream instead of individual packets.
- Extract credentials and tokens from common protocols.
- Export evidence for a report.

## Prerequisites

- Wireshark installed (or `tshark` for the command line).
- A lab target you control.
- Permission to capture on the network you are testing.

## Step 1 — Choose the interface

Open Wireshark. You will see a list of interfaces. Pick the one carrying your
traffic to the target:

- Ethernet or Wi-Fi for a local lab.
- The VPN interface (often `tun0` or `utun`) for a remote lab.

If you pick the wrong interface, you will capture nothing useful. When in
doubt, start a capture on the VPN interface and generate some traffic; if you
see packets, you are on the right one.

## Step 2 — Capture filters vs display filters

There are two kinds of filters, and confusing them is the most common beginner
mistake.

| Type | Where it goes | What it does |
| --- | --- | --- |
| Capture filter | Before you start | Drops packets at capture time; you cannot recover them |
| Display filter | After capture | Hides packets from view; the data is still there |

Use a capture filter only when you know exactly what you want and the traffic
is heavy. For learning, capture everything and filter on display.

Capture filter examples:

```text
host 10.10.10.5
tcp port 80 or tcp port 443
not port 22
```

Display filter examples:

```text
http
ip.addr == 10.10.10.5
tcp.port == 8080
http.request.method == "POST"
```

## Step 3 — Capture a login

1. Start Wireshark on the correct interface with no capture filter.
2. In the browser, log in to the lab application.
3. Stop the capture.
4. Apply the display filter `http`.

You should see the login request and response. Right-click the request →
**Follow → HTTP Stream**. This reassembles the request and response into one
readable view.

Look for:

- The `Authorization` header (Basic or Bearer token).
- Form fields in a POST body.
- Cookies set by the server.

If the login is over HTTPS, the body is encrypted and you will only see the
TLS handshake. For that, you need the session keys (see "Decrypting HTTPS"
below) or you need to test over HTTP in a lab.

## Step 4 — Extract credentials

Wireshark can find cleartext credentials automatically:

1. Apply the display filter `http.request.method == "POST"`.
2. Look for `Authorization: Basic ...` headers.
3. Right-click the value → **Apply as Filter → Selected**.

To decode a Basic auth header manually:

```bash
echo 'dXNlcjpwYXNz' | base64 -d
```

For form-based logins, the credentials are in the POST body as
`username=...&password=...`. They are usually URL-encoded; decode them before
reporting.

## Step 5 — Follow a TCP stream

When you need to see a full conversation (a shell, a file transfer, a protocol
exchange):

1. Right-click any packet in the stream → **Follow → TCP Stream**.
2. Wireshark shows the client-to-server and server-to-client data together.
3. Use **Save As** to export the stream as raw text or hex.

This is how you recover a file transferred over netcat, or read a reverse
shell's commands.

## Step 6 — Decrypting HTTPS (lab only)

To see inside HTTPS you need the session keys. The easiest way in a lab:

1. Set the `SSLKEYLOGFILE` environment variable before launching the browser.
2. Capture the traffic in Wireshark.
3. In Wireshark: **Edit → Preferences → Protocols → TLS → (Pre)-Master-Secret
   log filename** and point it at the key log file.

This only works for traffic you generate yourself. You cannot decrypt someone
else's HTTPS without their keys, which is the point.

## Step 7 — Export evidence

For a report you need more than a screenshot of packets:

- **File → Export Specified Packets** to save a filtered `.pcap`.
- **File → Export Objects → HTTP** to extract files transferred over HTTP.
- Screenshot the Follow Stream view with the credentials visible (redact
  anything that is not yours).

## Common mistakes

- Using a capture filter when you meant a display filter, and losing packets
  you needed later.
- Capturing on the wrong interface and seeing only your own noise.
- Trying to read HTTPS bodies without session keys.
- Reporting a cleartext credential without noting the protocol and port.
- Leaving a capture running for hours and filling the disk.

## Practice lab

1. Capture traffic on the VPN interface while logging in to a lab app over
   HTTP.
2. Apply `http` and find the login request.
3. Follow the HTTP stream and extract the credentials.
4. Repeat with a POST form login and decode the body.
5. Export the filtered packets as a `.pcap` and attach it to your notes.

## Further reading

- Wireshark User's Guide — https://www.wireshark.org/docs/wsug_html/
- Wireshark display filter reference — https://www.wireshark.org/docs/dfref/
- `tshark` man page for command-line captures.
