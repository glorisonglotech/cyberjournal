## Know — Foundations and terminology

SSH (Secure Shell) does more than give you a remote terminal. It can also carry other network traffic inside an encrypted connection. That capability is called SSH tunneling or port forwarding. Testers use it to reach services that are only bound to localhost on a remote host, to pivot through a compromised machine into an internal network, and to protect a plaintext protocol on an untrusted network.

Port forwarding is a network routing feature, not a vulnerability. The same feature is a daily tool for administrators and a common pivot for attackers who have valid credentials. You need to understand which side opens the listener and which side makes the connection. Getting those two directions wrong is the most common beginner mistake.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| Local forwarding (`-L`) | Your machine opens a local port. Connections to it are sent through SSH and forwarded to a target reachable from the SSH server. |
| Remote forwarding (`-R`) | The SSH server opens a port. Connections to it are sent back through SSH and forwarded to a target reachable from your machine. |
| Dynamic forwarding (`-D`) | Your machine opens a local SOCKS proxy. Each connection chooses its destination through the SSH server. |
| Jump host (`-J`) | An SSH connection that first logs in to an intermediate host, then to the final destination from there. |
| `-N` | Do not run a remote shell. Useful when the connection exists only to carry forwarded ports. |
| `-f` | Send SSH to the background after authentication. |
| GatewayPorts | An sshd option that decides whether remotely forwarded ports bind to all interfaces or only localhost. |
| SOCKS proxy | A protocol where the client tells a proxy the destination host and port for each connection. |

## Understand — How it works under the hood

Suppose a database on a remote server listens only on `127.0.0.1:3306`. You cannot reach it directly, but you can SSH to the server. Local forwarding creates a listener on your machine, for example `127.0.0.1:13306`. When a program on your machine connects to `127.0.0.1:13306`, SSH sends the data through the encrypted connection to the remote sshd. The sshd then opens a connection from the server to `127.0.0.1:3306` and relays bytes between the two. From the database's point of view, the connection comes from localhost, so its bind address offers no protection.

Remote forwarding reverses the direction. You ask the remote sshd to listen on a port. When someone connects to that port, the traffic travels back through SSH to your machine and your SSH client connects to the destination you specified. This is how a target that can reach the internet can expose an internal service to your lab machine. Dynamic forwarding turns SSH into a SOCKS proxy: your browser or a tool such as `proxychains` sends each destination through the proxy, and the SSH server resolves and connects to it.

The critical questions for any tunnel are: **Who listens? Where does the connection emerge? What can that endpoint reach?** Once you can answer those three, the syntax is easy.

### How it works, step by step

1. **Authenticate.** The SSH client logs in to the SSH server and establishes an encrypted session.
2. **Request forwarding.** The client asks sshd to allow a local, remote or dynamic forward.
3. **Open a listener.** Either your client or the remote sshd binds to a port, depending on the forward type.
4. **Relay bytes.** A connection to the listener is paired with a new connection from the other end, and SSH carries the data between them.
5. **Close cleanly.** When the client disconnects, forwarded listeners normally close with it.

## Practice — Step-by-step walkthrough

> Use only systems you own or are authorised to test. A tunnel can expose an internal service to the wrong network if you bind it to 0.0.0.0. Bind listeners to localhost unless you have a specific reason and permission.

### Step 1 — Create a local forward

The syntax is:

```text
ssh -L [local-address:]local-port:target-host:target-port user@ssh-server
```

If a lab server runs a web admin panel only on its own localhost port 8080:

```bash
ssh -N -L 127.0.0.1:8080:127.0.0.1:8080 student@10.10.10.5
```

Leave that terminal open. In a second terminal:

```bash
curl -sS -I http://127.0.0.1:8080/
```

```text
HTTP/1.1 200 OK
Server: nginx/1.18.0
```

Your local port 8080 now reaches the remote server's localhost:8080. The target host in the `-L` value is resolved from the SSH server, so it can be a service on the same host or another host the server can reach.

### Step 2 — Forward a service on another internal host

If the SSH server can reach `10.10.20.15:3389`, forward it locally:

```bash
ssh -N -L 127.0.0.1:13389:10.10.20.15:3389 student@10.10.10.5
```

The listening side is still your machine. The connection emerges from the SSH server toward `10.10.20.15`. This is a basic pivot into a network you cannot reach directly.

### Step 3 — Create a dynamic SOCKS proxy

When you do not know each internal destination in advance, use dynamic forwarding:

```bash
ssh -N -D 127.0.0.1:1080 student@10.10.10.5
```

Test it with curl:

```bash
curl --socks5-hostname 127.0.0.1:1080 -sS -I http://internal.lab/
```

```text
HTTP/1.1 302 Found
Location: http://internal.lab/login
```

`--socks5-hostname` sends the hostname to the proxy so DNS resolution happens from the SSH server. Use `proxychains4` or browser proxy settings for tools that do not support SOCKS directly.

### Step 4 — Create a remote forward for a callback

Remote forwarding is useful when a target can reach your SSH server but you cannot reach the target's internal service. Syntax:

```text
ssh -R [bind-address:]remote-port:target-host:target-port user@ssh-server
```

On a lab target that has an SSH account, ask the SSH server to open port 9000 that forwards back to your local listener on port 4444:

```bash
# On your machine: start a listener
nc -lvnp 4444

# In another terminal: ask the remote sshd to listen on 127.0.0.1:9000
ssh -N -R 127.0.0.1:9000:127.0.0.1:4444 user@10.10.10.5
```

Traffic sent to `127.0.0.1:9000` on the remote host now arrives at your local listener. If you want the remote listener to accept connections from other interfaces, `-R 0.0.0.0:9000:...` may work only if the server has `GatewayPorts clientspecified` or `yes`; otherwise sshd ignores the bind address and listens on localhost only.

### Step 5 — Jump through an intermediate host

If only the first host is reachable, use `-J`:

```bash
ssh -J student@10.10.10.5 student@10.10.20.15
```

You authenticate to the jump host and then to the final host from the jump host's network position. For a static local forward through the jump:

```bash
ssh -J student@10.10.10.5 -N -L 127.0.0.1:15432:127.0.0.1:5432 student@10.10.20.15
```

Now `127.0.0.1:15432` on your computer reaches PostgreSQL on the final host's localhost.

### Step 6 — Keep tunnels stable

Use `-fN` to background a tunnel, and an exit-on-failure option so stale tunnels do not linger:

```bash
ssh -fN -o ExitOnForwardFailure=yes -L 127.0.0.1:8080:127.0.0.1:8080 student@10.10.10.5
ss -ltnp | grep 8080
```

```text
LISTEN 0 128 127.0.0.1:8080 0.0.0.0:* users:(("ssh",pid=1234,fd=4))
```

Check whether the port is already in use if SSH reports `Address already in use`. Close tunnels with `pkill -f 'ssh -fN'` only when you are sure no other SSH session matches, or kill the recorded PID.

### Step 7 — Choose the right forward for the job

| Goal | Option | Listener side | Connection emerges from |
| --- | --- | --- | --- |
| Reach a remote localhost service from your machine | `-L` | Your machine | SSH server |
| Reach many internal hosts through one SSH server | `-D` | Your machine (SOCKS) | SSH server |
| Let a remote host reach a service on your machine | `-R` | SSH server | Your machine |
| Log in through an intermediate host | `-J` | None | Jump host |

## Master — Advanced edge cases, chaining and defense

### Chaining tunnels and tools

A SOCKS proxy from `-D` can carry web traffic, API calls and some scanning tools. `proxychains4` hooks many Linux programs; `curl --socks5-hostname`, `ffuf -x socks5://127.0.0.1:1080` and browser proxy settings work for HTTP. Scanning through a SOCKS proxy is slower and some tools leak DNS or open raw sockets outside the proxy, so check each tool's proxy support and test with a request to your own listener first.

Nested tunnels sometimes need careful host resolution. `-L` resolves the target from the SSH server; `-R` resolves the target from your client. If a forward connects but the service refuses, you may be pointing at the wrong host's localhost. Use `ssh -v` to see forward requests and failures. `-o ExitOnForwardFailure=yes` stops the connection if the forward cannot be set up.

### SSH options that matter during testing

- `-o PreferredAuthentications=publickey,password` avoids hanging on unsupported methods.
- `-o IdentitiesOnly=yes -i key.pem` uses only the specified key, which helps when an agent holds many keys.
- `-o StrictHostKeyChecking=accept-new` accepts a new host key once without disabling protection for changed keys.
- `-v`, `-vv`, `-vvv` increase debug output; the first two levels usually show authentication and forwarding errors.
- `-M -S /tmp/control` and `-O forward` create a multiplexed master connection so you can add forwards without re-authenticating. Check `man ssh` for `ControlMaster` and `ControlPath`.
- `LocalCommand` and `PermitLocalCommand` can run a command after connecting; treat them as powerful and avoid untrusted config files.

### Common edge cases

- **Forwarded port bound to all interfaces.** `-L 8080:...` without `127.0.0.1` may listen on `0.0.0.0`, exposing the tunnel to your LAN. Use `-L 127.0.0.1:8080:...`.
- **Remote listener not reachable from other hosts.** This is usually `GatewayPorts no` on sshd. You can still use it from the remote host itself; making it public requires server configuration and permission.
- **DNS leaks.** SOCKS5 with hostname resolution at the proxy (`--socks5-hostname`, `socks5h://`) avoids leaking names through your local resolver. Tools that resolve locally leak queries.
- **Authentication hangs.** Some servers or networks block password auth or try many methods. Verbose mode shows where it stalls.
- **Port collisions.** A local service may already use the port. Pick another local port; the remote port stays unchanged.
- **Tunnels that persist after a crash.** Use one terminal per tunnel or store the SSH PID and clean up. Do not leave forwards into a client network after the engagement.

### Defensive view

SSH forwarding is legitimate, so blocking it outright may break administration. Defenders should restrict who can log in to servers that can reach sensitive internal networks, use jump hosts and bastion hosts with logging and session recording, and apply network segmentation so a web server cannot reach databases or management interfaces. On sshd, set `AllowTcpForwarding no` for accounts that do not need it, keep `GatewayPorts no`, and consider `PermitOpen` allow-lists. Monitor for unusual long-lived SSH sessions, unexpected listeners and outbound connections from servers to internal ranges.

### Common beginner mistakes

- Reversing `-L` and `-R`. Remember: local forward listens locally; remote forward listens remotely.
- Forgetting that `-L` target addresses are resolved from the SSH server, not your machine.
- Binding a tunnel to `0.0.0.0` and exposing an internal service to the network.
- Using a tool that ignores proxy settings and thinking all traffic goes through the tunnel.
- Leaving background tunnels open after the test and losing track of which ports are forwarded.
- Using `StrictHostKeyChecking=no` permanently instead of accepting a known lab key once.

### Practice lab

1. On a local lab, start a web server bound only to `127.0.0.1:8080` on one VM. Reach it from your host using an SSH `-L` tunnel.
2. Create a SOCKS proxy with `-D` and fetch an internal page with `curl --socks5-hostname` and with a browser configured to use the proxy.
3. Create an `-R` forward so a second lab host can connect to a listener on your machine.
4. Use `-J` to reach a host that is only reachable from a jump host.
5. Run `ss -ltnp` and `ssh -v` and explain every listener and forward request.

### Further reading

- OpenSSH manual: https://www.openssh.com/manual.html
- `man ssh`, `man ssh_config`, `man sshd_config`
- SSH tunneling guide from the OpenSSH cookbook: https://www.openssh.com/cookbook.html
