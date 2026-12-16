import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, Search, X } from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/writeups", label: "Writeups", end: false },
  { to: "/tutorials", label: "Tutorials", end: false },
  { to: "/news", label: "Cyber News", end: false },
  { to: "/about", label: "About", end: false },
];

export function NavBar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="mx-auto flex h- max-w- items-center justify-between gap-4 rounded-full border border-rule bg-ink/85 py-2 pl-4 pr-2 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:pl-5">
          {/* Left — Logo */}
          <Link
            to="/"
            aria-label="Glorison Cyber Journal — home"
            className="shrink-0 transition-opacity hover:opacity-80"
          >
            <Logo />
          </Link>

          {/* Center — Pill nav (desktop) */}
          <nav
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full bg-paper-2 p-1 lg:flex"
            aria-label="Primary"
          >
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-[14.5px] transition-all ${
                    isActive
                      ? "bg-bone font-medium text-ink shadow-sm"
                      : "text-bone-dim hover:bg-paper hover:text-bone"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right — Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <NavLink
              to="/search"
              aria-label="Search the journal"
              className={({ isActive }) =>
                `hidden h-10 items-center gap-2 rounded-full border px-3.5 text- transition-colors sm:flex ${
                  isActive
                    ? "border-signal bg-signal/10 text-signal"
                    : "border-rule text-bone-dim hover:border-bone-dim hover:text-bone"
                }`
              }
            >
              <Search size={15} strokeWidth={2} />
              <span className="hidden xl:block">Search</span>
            </NavLink>

            <NavLink
              to="/search"
              aria-label="Search the journal"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-rule text-bone-dim hover:text-bone sm:hidden"
            >
              <Search size={16} />
            </NavLink>

            <div className="hidden h-10 items-center rounded-full border border-rule px-1 sm:flex">
              <ThemeToggle />
            </div>

            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-bone text-ink transition-transform hover:scale-105 lg:hidden"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>

        {/* Tablet nav — second row, only on md-lg where center pill is hidden */}
        <div className="mx-auto mt-2 hidden max-w- justify-center md:flex lg:hidden">
          <nav className="flex items-center gap-1 rounded-full border border-rule bg-ink/85 p-1 backdrop-blur-xl" aria-label="Primary">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-1.5 text- transition-colors ${
                    isActive ? "bg-bone font-medium text-ink" : "text-bone-dim hover:text-bone"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Mobile full-screen menu */}
      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-ink">
          <div className="flex h- items-center justify-between px-5">
            <Logo />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-bone text-ink"
            >
              <X size={19} />
            </button>
          </div>

          <nav className="flex flex-1 flex-col justify-center px-6" aria-label="Mobile">
            {LINKS.map((link, i) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `group flex items-baseline gap-4 border-b border-rule-soft py-5 ${
                    isActive ? "text-bone" : "text-bone-dim"
                  }`
                }
              >
                <span className="font-mono text- text-signal">0{i + 1}</span>
                <span className="font-serif text- leading-none font-medium tracking-[-0.02em] transition-transform group-hover:translate-x-2">
                  {link.label}
                </span>
                <span className="ml-auto text-ghost transition-transform group-hover:translate-x-1 group-hover:text-signal">
                  ↗
                </span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center justify-between px-6 pb-8">
            <p className="max-w- text- leading-relaxed text-dim">
              Breaking things, understanding why, documenting the process.
            </p>
            <ThemeToggle />
          </div>
        </div>
      )}
    </>
  );
}