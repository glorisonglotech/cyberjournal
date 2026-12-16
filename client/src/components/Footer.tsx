import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { OwlMark } from "./Logo";

const SECTIONS = [
  { to: "/writeups", label: "Writeups" },
  { to: "/tutorials", label: "Tutorials" },
  { to: "/news", label: "Cyber News" },
  { to: "/about", label: "About" },
  { to: "/search", label: "Search" },
];

const ELSEWHERE = [
  { href: "https://glorison.netlify.app/", label: "Portfolio" },
  { href: "https://github.com/glorisonglotech", label: "GitHub" },
  {
    href: "https://www.linkedin.com/in/glorison-ouma-4093073b2/",
    label: "LinkedIn",
  },
  { href: "https://x.com/glorison01", label: "X / Twitter" },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 rounded-t-[2rem] border-t border-rule bg-paper-2 md:mt-28 md:rounded-t-[3rem]">
      {/* ── Top — friendly ending ── */}
      <div className="shell border-b border-rule py-12 md:py-16">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-base font-medium text-signal">Thanks for stopping by</p>
            <h2 className="mt-4 font-serif text-[clamp(2.2rem,5vw,3.8rem)] leading-[0.98] font-medium tracking-[-0.03em] text-bone">
              Break. Learn.
              <br />
              <span className="text-signal">Document.</span>
            </h2>
          </div>

          <Link
            to="/writeups"
            className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-signal px-7 py-3.5 text-base font-semibold text-on-signal transition hover:bg-signal-hot active:scale-[0.98]"
          >
            Start reading
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {/* ── Middle — sitemap ── */}
      <div className="shell grid gap-12 py-14 md:grid-cols-12 md:gap-8 md:py-16">
        <div className="md:col-span-6 md:pr-10">
          <div className="flex items-center gap-4">
            <OwlMark size={44} />
            <span className="font-serif text-xl leading-[1.15] font-medium tracking-[-0.01em] text-bone">
              Glorison
              <br />
              Cyber Journal
            </span>
          </div>
          <p className="mt-6 max-w-sm font-serif text-lg leading-snug text-bone-dim">
            Breaking things, understanding why, and documenting the process.
          </p>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-dim">
            Notes from authorised labs and retired targets, written in Eldoret and Nairobi, Kenya.
          </p>
        </div>

        <div className="md:col-span-3">
          <h2 className="text-lg font-semibold text-bone">Sections</h2>
          <ul className="mt-5 space-y-3.5">
            {SECTIONS.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="link-underline text-base text-bone-dim transition-colors hover:text-bone"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-3">
          <h2 className="text-lg font-semibold text-bone">Elsewhere</h2>
          <ul className="mt-5 space-y-3.5">
            {ELSEWHERE.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group inline-flex items-center gap-1.5 text-base text-bone-dim transition-colors hover:text-bone"
                >
                  <span className="link-underline">{item.label}</span>
                  <ArrowUpRight
                    size={16}
                    className="text-ghost transition-colors group-hover:text-signal"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="border-t border-rule">
        <div className="shell flex flex-col justify-between gap-2 py-6 text-sm text-dim md:flex-row md:items-center md:text-base">
          <p>© {year} Glorison Ouma · Lab notes for education</p>
          <p>
            Made by{" "}
            <a
              href="https://glorison.netlify.app/"
              target="_blank"
              rel="noreferrer noopener"
              className="text-bone-dim underline decoration-ghost underline-offset-4 transition-colors hover:text-signal"
            >
              Glorison
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}