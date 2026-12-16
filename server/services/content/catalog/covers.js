/**
 * Cover photography for the catalogue.
 *
 * Every entry points at a high-resolution Unsplash CDN image chosen to match
 * the subject of the article. The `u()` helper keeps the URLs consistent:
 * 1600px wide, auto format, cropped to fill the card aspect ratio.
 */
const u = (id) =>
  `https://images.unsplash.com/photo-${id}?q=80&w=1600&auto=format&fit=crop`;

export const COVER_IMAGES = {
  /* ── Learning path ─────────────────────────────────────────────────── */
  "learning-path-for-beginners": u("1516324803-9d2d9d7f1c6"),

  /* ── Absolute beginner foundations ─────────────────────────────────── */
  "what-is-cybersecurity": u("1550751827-4bd374c3f58b"),
  "computer-basics-for-security": u("1518770660439-4636190af475"),
  "web-basics-for-beginners": u("1555066931-4365d14bab8c"),
  "terminal-basics-for-beginners": u("1629654297299-c8506221ca97"),
  "networking-basics-for-security": u("1558494949-ef010cbdcc31"),

  /* ── Original articles ─────────────────────────────────────────────── */
  "tryhackme-cyberheroes": u("1555066931-4365d14bab8c"),
  "htb-twomillion": u("1551288049-bebda4e38f71"),
  "overthewire-bandit-levels-0-10": u("1629654297299-c8506221ca97"),
  "picoctf-forensics-exif-binwalk": u("1504868584819-f8e8b4b6d7e3"),
  "understanding-sql-injection": u("1542831371-29b0f74f9713"),
  "linux-privilege-escalation-introduction": u("1518770660439-4636190af475"),
  "understanding-api-security": u("1551288049-bebda4e38f71"),
  "xz-utils-supply-chain-analysis": u("1558494949-ef010cbdcc31"),
  "reading-cvss-vectors-properly": u("1460925895917-afdab827c52f"),

  /* ── Bug bounty tutorials ─────────────────────────────────────────── */
  "bug-bounty-hunting-introduction": u("1526628953301-3e589a6a8b74"),
  "how-bug-bounty-programs-work": u("1551288049-bebda4e38f71"),
  "reconnaissance-and-information-gathering": u("1544197150-b99a580bb7a8"),
  "subdomain-enumeration": u("1558494949-ef010cbdcc31"),
  "asset-discovery-and-scope-reading": u("1504868584819-f8e8b4b6d7e3"),
  "content-discovery-methodology": u("1555949963-aa79dcee981c"),
  "http-request-response-analysis": u("1542831371-29b0f74f9713"),
  "burp-suite-fundamentals": u("1555066931-4365d14bab8c"),
  "authentication-vulnerabilities": u("1526628953301-3e589a6a8b74"),
  "broken-access-control-and-idor": u("1563013544-824ae1b704d3"),
  "sql-injection-field-guide": u("1542831371-29b0f74f9713"),
  "cross-site-scripting": u("1461749280684-dccba630e2f6"),
  "csrf-testing": u("1526374965328-7f61d4dc18c5"),
  "server-side-request-forgery": u("1558494949-ef010cbdcc31"),
  "file-upload-vulnerabilities": u("1498050108023-c5249f4df085"),
  "business-logic-vulnerabilities": u("1504868584819-f8e8b4b6d7e3"),
  "api-security-testing": u("1551288049-bebda4e38f71"),
  "jwt-vulnerabilities": u("1618005182384-a83a8bd57fbe"),
  "rate-limit-bypass-testing": u("1460925895917-afdab827c52f"),
  "information-disclosure": u("1504868584819-f8e8b4b6d7e3"),
  "vulnerability-validation-and-triage": u("1551288049-bebda4e38f71"),
  "writing-bug-bounty-reports": u("1498050108023-c5249f4df085"),
  "responsible-disclosure": u("1526628953301-3e589a6a8b74"),

  /* ── Web pentesting tutorials ─────────────────────────────────────── */
  "web-penetration-testing-methodology": u("1550751827-4bd374c3f58b"),
  "owasp-wstg-in-practice": u("1555949963-aa79dcee981c"),
  "owasp-top-10-explained": u("1550751827-4bd374c3f58b"),
  "web-application-reconnaissance": u("1544197150-b99a580bb7a8"),
  "port-scanning-and-service-enumeration": u("1558494949-ef010cbdcc31"),
  "directory-enumeration-with-gobuster": u("1555949963-aa79dcee981c"),
  "burp-suite-workflows": u("1555066931-4365d14bab8c"),
  "sqlmap-essentials": u("1542831371-29b0f74f9713"),
  "ffuf-and-fuzzing-workflows": u("1518770660439-4636190af475"),
  "http-fundamentals-for-testers": u("1542831371-29b0f74f9713"),
  "cookie-and-session-security": u("1526374965328-7f61d4dc18c5"),
  "authorisation-testing-matrix": u("1551288049-bebda4e38f71"),
  "web-server-misconfigurations": u("1558494949-ef010cbdcc31"),
  "manual-vulnerability-discovery": u("1504639725590-34d0984388bd"),
  "penetration-test-reporting": u("1498050108023-c5249f4df085"),

  /* ── Tool & scripting tutorials ────────────────────────────────────── */
  "owasp-zap-web-scanning": u("1555066931-4365d14bab8c"),
  "wireshark-network-analysis": u("1544197150-b99a580bb7a8"),
  "netcat-essentials": u("1518770660439-4636190af475"),
  "metasploit-framework-basics": u("1550751827-4bd374c3f58b"),
  "hydra-and-john-password-auditing": u("1526628953301-3e589a6a8b74"),
  "bash-scripting-for-security-automation": u("1629654297299-c8506221ca97"),
  "git-and-github-for-pentesters": u("1516116216624-53e697fedbea"),
  "python-for-security-automation": u("1555949963-aa79dcee981c"),

  /* ── Writeups ─────────────────────────────────────────────────────── */
  "owasp-juice-shop-part-1-lab-and-architecture": u("1551288049-bebda4e38f71"),
  "owasp-juice-shop-part-2-injection-and-authentication": u("1542831371-29b0f74f9713"),
  "owasp-juice-shop-part-3-exposure-and-input-validation": u("1555949963-aa79dcee981c"),
  "owasp-juice-shop-part-4-access-control-config-and-xss": u("1461749280684-dccba630e2f6"),
  "owasp-juice-shop-part-5-crypto-components-and-obscurity": u("1526374965328-7f61d4dc18c5"),
  "tryhackme-linux-fundamentals-part-1": u("1629654297299-c8506221ca97"),
  "tryhackme-owasp-top-10-room": u("1550751827-4bd374c3f58b"),
  "tryhackme-blue-windows-exploitation": u("1563013544-824ae1b704d3"),
  "tryhackme-kenobi": u("1558494949-ef010cbdcc31"),
  "tryhackme-simple-ctf": u("1518770660439-4636190af475"),
  "tryhackme-active-directory-basics": u("1544197150-b99a580bb7a8"),
  "tryhackme-soc-fundamentals": u("1551288049-bebda4e38f71"),
  "htb-starting-point-meow": u("1518770660439-4636190af475"),
  "htb-starting-point-fawn": u("1544197150-b99a580bb7a8"),
  "htb-starting-point-dancing": u("1563013544-824ae1b704d3"),
  "htb-starting-point-archetype": u("1558494949-ef010cbdcc31"),
  "htb-lame": u("1518770660439-4636190af475"),
  "htb-nibbles": u("1555949963-aa79dcee981c"),
  "htb-blue": u("1563013544-824ae1b704d3"),
  "htb-forest": u("1544197150-b99a580bb7a8"),
};
