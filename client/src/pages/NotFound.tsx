import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";

const pillPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-signal px-7 py-3.5 text-base font-semibold text-on-signal transition hover:bg-signal-hot active:scale-[0.98]";
const pillOutline =
  "inline-flex items-center justify-center gap-2 rounded-full border border-rule px-7 py-3.5 text-base font-medium text-bone transition hover:border-signal hover:text-signal active:scale-[0.98]";

export default function NotFound() {
  usePageMeta({
    title: "404 — Not found",
    description: "That page is not in the journal.",
  });

  return (
    <div className="shell py-16 md:py-24">
      <div className="max-w-2xl">
        <p className="font-serif text-[clamp(5rem,16vw,9rem)] leading-none font-medium tracking-[-0.04em] text-signal">
          404
        </p>

        <h1 className="mt-4 font-serif text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] font-medium tracking-[-0.03em] text-bone">
          Oops, I can&apos;t find that page.
        </h1>

        <p className="mt-6 max-w-lg text-lg leading-relaxed text-bone-dim md:text-xl md:leading-relaxed">
          It may have moved, been renamed, or still be a draft. The archive is a good place to pick
          the trail back up.
        </p>

        <p className="mt-6 inline-block max-w-full truncate rounded-2xl bg-paper px-5 py-3 text-base text-dim ring-1 ring-rule">
          You asked for{" "}
          <span className="font-mono text-bone-dim">{window.location.pathname}</span>
        </p>

        <div className="mt-9 flex flex-wrap gap-4">
          <Link to="/writeups" className={pillPrimary}>
            Open the archive <ArrowRight size={18} />
          </Link>
          <Link to="/" className={pillOutline}>
            <ArrowLeft size={18} /> Back home
          </Link>
        </div>
      </div>
    </div>
  );
}