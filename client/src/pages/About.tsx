import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";
import { OwlMark } from "../components/Logo";

const SOCIALS = [
  { href: "https://github.com/glorisonglotech", label: "GitHub" },
  { href: "https://www.linkedin.com/in/glorison-ouma-4093073b2/", label: "LinkedIn" },
  { href: "https://x.com/glorison01", label: "X / Twitter" },
];

const RULES = [
  {
    title: "I reproduce before I publish.",
    body: "A step that only worked once, by accident, isn't a technique. I finish the lab and re-run the steps from a clean state first.",
  },
  {
    title: "I name the root cause.",
    body: "Every finding ends with the design decision that allowed it, and a fix that removes the whole class of bug, not just one instance.",
  },
  {
    title: "I stay in scope.",
    body: "Testing happens in authorised labs or against retired targets. No live system is touched for content, and the method matters more than the flag.",
  },
];

const H2 = "font-serif text-[clamp(1.9rem,3vw,2.5rem)] leading-tight font-medium text-bone";
const PROSE = "mt-5 space-y-5 text-lg leading-relaxed text-bone-dim md:text-xl md:leading-relaxed";
const LINK =
  "text-bone underline decoration-signal decoration-1 underline-offset-[5px] transition-colors hover:text-signal";
const pillPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-signal px-7 py-3.5 text-base font-semibold text-on-signal transition hover:bg-signal-hot active:scale-[0.98]";
const pillOutline =
  "inline-flex items-center justify-center gap-2 rounded-full border border-rule px-7 py-3.5 text-base font-medium text-bone transition hover:border-signal hover:text-signal active:scale-[0.98]";

export default function About() {
  usePageMeta({
    title: "About",
    description:
      "Glorison Cyber Journal is a personal security research publication documenting CTF writeups, tutorials and vulnerability analysis.",
  });

  return (
    <div className="shell">
      <div className="grid gap-14 py-12 md:py-20 lg:grid-cols-12 lg:gap-16">
        {/* Profile panel stays in view while the story scrolls */}
        <aside className="self-start rounded-3xl bg-paper-2 p-7 ring-1 ring-rule md:p-9 lg:sticky lg:top-8 lg:col-span-4">
          <OwlMark size={64} />
          <h1 className="mt-7 font-serif text-[clamp(2.2rem,3.4vw,2.9rem)] leading-[1.1] font-medium tracking-[-0.025em] text-bone">
            Hi, I&apos;m Glorison.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-bone-dim">
            Cybersecurity analyst and penetration tester based in Kenya (UTC+3), focused on web and
            API security, Linux privilege escalation, and detection.
          </p>
          <p className="mt-6 text-base">
            <a
              href="https://glorison.netlify.app/"
              target="_blank"
              rel="noreferrer noopener"
              className={`${LINK} break-words`}
            >
              glorison.netlify.app
            </a>
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-base">
            {SOCIALS.map((social) => (
              <li key={social.href}>
                <a href={social.href} target="_blank" rel="noreferrer noopener" className={LINK}>
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <div className="lg:col-span-8">
          <p className="balance font-serif text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.25] text-bone">
            This is my journal, written from the lab: the commands that worked, the assumptions that
            didn&apos;t, and the fix that followed.
          </p>

          <section className="mt-16">
            <h2 className={H2}>Why I write it</h2>
            <div className={PROSE}>
              <p>
                Most security knowledge is lost between the shell and the report. A machine is
                rooted, a finding is escalated, and the reasoning disappears into terminal
                scrollback. I want to keep that reasoning: the enumeration order, the dead ends,
                the moment a vulnerability stopped being abstract.
              </p>
              <p>
                It&apos;s also my own reference library. When I meet a similar service or a
                familiar misconfiguration, I want notes precise enough to reuse, not a summary
                written from memory months later.
              </p>
            </div>
          </section>

          <section className="mt-16">
            <h2 className={H2}>What I work on</h2>
            <div className={PROSE}>
              <p>
                Mostly web application security, API security and access control, Linux privilege
                escalation, reconnaissance, and SOC analysis and detection — pairing findings with
                practical remediation code.
              </p>
              <p>
                You&apos;ll find me practising on TryHackMe, Hack The Box, PortSwigger Web
                Security Academy, OverTheWire, and picoCTF.
              </p>
            </div>
          </section>

          <section className="mt-16">
            <h2 className={H2}>My rules</h2>
            <div className="mt-6 grid gap-4">
              {RULES.map((rule) => (
                <div key={rule.title} className="rounded-2xl bg-paper p-6 ring-1 ring-rule md:p-7">
                  <h3 className="font-serif text-xl font-medium text-bone md:text-2xl">{rule.title}</h3>
                  <p className="mt-2 text-lg leading-relaxed text-bone-dim">{rule.body}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-lg leading-relaxed text-bone-dim">
              Sample entries are labelled as such, and news analysis always links to its primary
              source.
            </p>
          </section>

          <section className="mt-16 rounded-3xl bg-paper-2 p-7 ring-1 ring-rule md:p-10">
            <h2 className={H2}>Ready to dig in?</h2>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-bone-dim">
              Start with the latest writeups, or search the archive for the thing you&apos;re stuck on.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <Link to="/writeups" className={pillPrimary}>
                Start reading <ArrowRight size={18} />
              </Link>
              <Link to="/search" className={pillOutline}>
                Search the archive
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}