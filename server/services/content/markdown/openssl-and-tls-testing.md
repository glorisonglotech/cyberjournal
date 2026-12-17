## Know — Foundations and terminology

TLS (Transport Layer Security) is the protocol that encrypts and authenticates HTTPS and many other network services. When you see `https://`, the browser performs a TLS handshake before sending HTTP. That handshake proves the server controls a certificate for the hostname, negotiates a protocol version and cipher suite, and derives encryption keys for the session.

Testing TLS means checking whether the certificate is valid and trusted, whether only modern protocol versions are allowed, whether cipher suites are safe, whether the server sends the right chain, and whether the application leaks data through TLS configuration. OpenSSL is the command-line toolkit preinstalled on most Linux systems; `testssl.sh` is a dedicated scanner that wraps many checks.

### Key terms

| Term | What it means in plain English |
| --- | --- |
| TLS handshake | The opening exchange that negotiates version and ciphers, authenticates the server and sets up encryption keys. |
| Certificate | A signed document binding a public key to hostnames and an identity. |
| Certificate authority (CA) | An organisation trusted to sign certificates, such as Let's Encrypt or a corporate CA. |
| Certificate chain | The server certificate plus intermediate certificates that lead to a trusted root. A missing intermediate breaks clients. |
| SNI | Server Name Indication: the hostname sent in the handshake so one IP can serve multiple TLS sites. |
| Cipher suite | The set of algorithms used for key exchange, authentication and encryption. Modern TLS 1.3 suites are simpler and safer. |
| HSTS | Strict-Transport-Security, a response header that tells browsers to use HTTPS for future visits. |
| SAN | Subject Alternative Name: the list of hostnames a certificate is valid for. |

## Understand — How it works under the hood

A TLS client starts with a ClientHello listing supported versions, cipher suites, extensions and usually the SNI hostname. The server replies with ServerHello, chooses a version and cipher, sends its certificate chain and key-exchange data, and proves possession of the private key. For TLS 1.2 and earlier there were several round trips; TLS 1.3 reduces this to one round trip and removes legacy algorithms such as RSA key exchange, CBC-mode ciphers and compression. After the handshake, application data is encrypted and authenticated.

Certificate validation checks the chain to a trusted root, the current time against validity dates, the hostname against SAN entries, and revocation information depending on the client. A certificate can be technically valid yet useless if its SAN does not match the hostname or an intermediate is missing. A server can support TLS 1.3 but still allow TLS 1.0 for old clients, which weakens security. Cipher order, curve preferences and fallback settings decide what an attacker can negotiate.

### How it works, step by step

1. **Connect and send ClientHello.** OpenSSL or the browser connects to the host and port and requests TLS.
2. **Receive certificate and parameters.** The server selects a protocol and cipher and sends its chain.
3. **Validate.** The client checks the chain, hostname, dates and revocation.
4. **Key exchange and Finished.** Both sides derive session keys and verify the handshake.
5. **Application data.** HTTP or another protocol flows inside the encrypted channel.

## Practice — Step-by-step walkthrough

> Use only hosts inside your scope. TLS scans are relatively light but they are still active requests. Test your own lab server or a public site you are authorised to assess. For public certificate checks that send no attack traffic, certificate transparency and TLS handshake checks are generally safe, but follow programme rules.

### Step 1 — Inspect a certificate and chain

```bash
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null
```

Key lines in the output:

```text
CONNECTED(00000003)
depth=2 C = US, O = Internet Security Research Group, CN = ISRG Root X1
depth=1 C = US, O = Let's Encrypt, CN = R10
depth=0 CN = example.com
---
subject=CN = example.com
issuer=C = US, O = Let's Encrypt, CN = R10
Verify return code: 0 (ok)
```

`-servername` sets SNI, which is essential when several sites share an IP. If you omit it, you may see the default virtual host's certificate and draw the wrong conclusion. `Verify return code: 0 (ok)` means the chain verified on your machine; a corporate proxy or missing CA store can change this.

### Step 2 — Check hostname, dates and SANs

```bash
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null |
  openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```

```text
subject=CN = example.com
issuer=C = US, O = Let's Encrypt, CN = R10
notBefore=Dec  1 00:00:00 2026 GMT
notAfter=Mar  1 23:59:59 2027 GMT
X509v3 Subject Alternative Name:
    DNS:example.com, DNS:www.example.com
```

Check that the hostname you tested appears in the SAN list. Common names alone are no longer enough for modern clients. Check whether the certificate is expired or not yet valid.

### Step 3 — Test protocol versions

```bash
openssl s_client -connect example.com:443 -servername example.com -tls1_3 </dev/null 2>&1 | grep -E "Protocol|Cipher|handshake failure"
openssl s_client -connect example.com:443 -servername example.com -tls1_2 </dev/null 2>&1 | grep -E "Protocol|Cipher|handshake failure"
openssl s_client -connect example.com:443 -servername example.com -tls1_1 </dev/null 2>&1 | grep -E "Protocol|Cipher|handshake failure|alert"
```

```text
Protocol: TLSv1.3
Cipher is TLS_AES_256_GCM_SHA384
```

If TLS 1.0 or 1.1 succeeds, that is a finding for most modern applications. OpenSSL 3 may disable old protocols by default or require security level adjustments. A local `handshake failure` can mean the server refused the version or your client refused it; verify with a second tool such as `testssl.sh` or `nmap --script ssl-enum-ciphers`.

### Step 4 — Enumerate cipher suites

```bash
nmap -Pn -p 443 --script ssl-enum-ciphers example.com
testssl.sh --fast https://example.com
```

Example Nmap output:

```text
443/tcp open  https
| ssl-enum-ciphers:
|   TLSv1.2:
|     ciphers:
|       TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384 (ecdh_x25519)
|     cipher preference: server
|   TLSv1.3:
|     ciphers:
|       TLS_AES_256_GCM_SHA384
|_    cipher preference: server
```

Look for weak protocols, export or NULL ciphers, RC4, 3DES, static RSA key exchange and missing forward secrecy. Modern servers should prefer TLS 1.2 with ECDHE and AEAD ciphers and TLS 1.3. `testssl.sh` also checks certificate transparency, OCSP stapling, HSTS, HTTP headers and many implementation bugs.

### Step 5 — Check HTTP behaviour over TLS

```bash
curl -sS -D - -o /dev/null https://example.com/
curl -sS -I http://example.com/
```

```text
HTTP/1.1 200 OK
Strict-Transport-Security: max-age=31536000; includeSubDomains
...
```

Check whether plain HTTP redirects to HTTPS, whether HSTS is present with a sensible max-age, and whether secure cookies carry the `Secure` flag. A redirect is not enough if the first HTTP request exposes a session cookie before redirecting; cookies should be Secure from the start.

### Step 6 — Verify a local lab server end to end

Generate a test certificate and run a local TLS listener:

```bash
openssl req -x509 -newkey rsa:2048 -nodes -keyout lab.key -out lab.crt -days 30 \
  -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
openssl s_server -accept 8443 -cert lab.crt -key lab.key -www
```

In another terminal:

```bash
openssl s_client -connect 127.0.0.1:8443 -servername localhost -CAfile lab.crt </dev/null
curl --cacert lab.crt https://localhost:8443/
```

`Verify return code: 0 (ok)` with `-CAfile lab.crt` confirms your chain works. Without `--cacert`, curl should reject the self-signed certificate. This exercise shows the difference between encryption and trusted authentication.

### Step 7 — Capture the handshake for evidence

```bash
sudo tcpdump -i any -w tls-handshake.pcap 'tcp port 443'
openssl s_client -connect example.com:443 -servername example.com </dev/null
```

Open the pcap in Wireshark, filter `tls.handshake`, and inspect ClientHello and ServerHello. You can see supported versions, SNI, selected cipher and certificate messages. This is useful evidence for a TLS finding and for learning how the handshake really works. Stop the capture after one connection and protect the file.

## Master — Advanced edge cases, chaining and defense

### Certificate edge cases

- **Missing intermediate.** Some browsers cache intermediates and hide the problem; mobile clients fail. Check with a clean client or `testssl.sh`. The fix is to serve the full chain, not just the leaf.
- **Wrong hostname or SAN.** A certificate for `example.com` does not cover `api.example.com` unless listed. Wildcards cover only one label (`*.example.com` covers `api.example.com` but not `a.b.example.com`).
- **Expired or not-yet-valid certificates.** Check dates in UTC and consider clock skew on embedded devices.
- **Revocation.** OCSP and CRLs are inconsistently enforced. OCSP stapling improves privacy and reliability. Short-lived certificates reduce revocation risk.
- **SNI and IP-based sites.** A server with many virtual hosts may present different certificates per SNI. Test each hostname separately.
- **Self-signed certificates in production.** Sometimes internal services use private CAs. Treat as an inventory and trust-management issue, not automatically critical.

### Protocol and configuration edge cases

- **TLS 1.0/1.1.** Deprecated by major browsers and standards. Still common on legacy appliances. Report with business context.
- **Renegotiation and compression.** Insecure renegotiation and TLS compression (CRIME) are legacy issues; scanners detect them. Do not exploit compression attacks outside a lab.
- **Downgrade and fallback.** POODLE and downgrade attacks rely on old protocol support. Disabling SSLv3 and TLS 1.0/1.1 removes the root cause.
- **HSTS pitfalls.** HSTS without `includeSubDomains` leaves subdomains exposed; a short max-age gives weak protection. Preload requires commitment and is hard to undo.
- **Mixed content.** An HTTPS page loading HTTP scripts or styles can be blocked or leak data. Check the browser console and CSP `upgrade-insecure-requests`.

### Defensive configuration

Use a modern TLS terminator or server configuration with TLS 1.2 and TLS 1.3 only, ECDHE key exchange, AEAD ciphers, strong curves and no compression. Serve the full certificate chain, automate renewal, monitor expiry, enable OCSP stapling where supported, redirect HTTP to HTTPS, set HSTS after verifying all subdomains support HTTPS, and mark cookies `Secure`. Keep OpenSSL and the web server patched, and test with `testssl.sh` after every configuration change.

### Common beginner mistakes

- Testing without SNI and blaming the target for showing the wrong certificate.
- Testing an IP address when the certificate is issued to a hostname.
- Treating a local OpenSSL handshake failure as proof the server supports or rejects a protocol, without cross-checking.
- Reporting self-signed certificates on lab systems as critical.
- Ignoring certificate expiry because the browser loaded the site from cache.
- Scanning third-party TLS endpoints outside the programme scope.

### Practice lab

1. Run `openssl s_client` against a public site with and without `-servername` where it serves multiple virtual hosts, and compare certificates.
2. Extract subject, issuer, dates and SANs for two sites and check hostname validity.
3. Test TLS 1.2 and TLS 1.3 explicitly, then run `nmap --script ssl-enum-ciphers` and compare.
4. Create the self-signed local server from Step 6 and verify trust with and without `--cacert`.
5. Capture one handshake in Wireshark and identify ClientHello, ServerHello and Certificate messages.
6. Write a short remediation note for a server that allows TLS 1.0 and has a missing intermediate.

### Further reading

- OpenSSL documentation: https://docs.openssl.org/
- testssl.sh: https://testssl.sh/
- Mozilla SSL Configuration Generator: https://ssl-config.mozilla.org/
- OWASP Transport Layer Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html
