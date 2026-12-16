import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Clock } from "lucide-react";
import heroLabImg from "../assets/hero.jpg";
import { articlesApi, assetUrl, errorMessage } from "../services/api";
import type { Article, ArticleSummary, Category, PublicStats } from "../types";
import { usePageMeta } from "../hooks/usePageMeta";
import { articlePath, formatDate, TYPE_LABELS } from "../lib/format";
import { ErrorState, Spinner, SampleBadge } from "../components/ui";

const pillPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-signal px-7 py-3.5 text-base font-semibold text-black transition hover:brightness-110 active:scale-[0.98]";
const pillOutline =
  "inline-flex items-center justify-center gap-2 rounded-full border border-rule px-7 py-3.5 text-base font-medium text-bone transition hover:border-signal hover:text-signal active:scale-[0.98]";

function categoryHref(category: Category) {
  if (category.slug === "tutorials") return "/tutorials";
  if (category.slug === "cybersecurity-news") return "/news";
  return `/writeups?category=${encodeURIComponent(category.slug)}`;
}

export default function Home() {
  const [featured, setFeatured] = useState<Article | null>(null);
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState<PublicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({
    title: "Glorison Cyber Journal",
    description:
      "Breaking things, understanding why, and documenting the process. CTF writeups, security tutorials and vulnerability analysis by Glorison Ouma.",
  });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [featuredArticle, latest, categoryList, archiveStats] = await Promise.all([
          articlesApi.featured(),
          articlesApi.list({ limit: 12 }),
          articlesApi.categories(),
          articlesApi.stats(),
        ]);
        if (!alive) return;
        setFeatured(featuredArticle);
        setArticles(latest.articles ?? []);
        setTotal(latest.pagination?.total ?? 0);
        setCategories(categoryList ?? []);
        setSummary(archiveStats);
      } catch (caught) {
        if (alive) setError(errorMessage(caught));
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);

  const latest = articles.filter((item) => item._id !== featured?._id).slice(0, 6);
  const [lead, ...rest] = latest;
  const totals = summary?.totals ?? { published: total, writeups: 0, tutorials: 0, platforms: 0 };

  const statTiles = [
    { value: totals.published, label: "entries published" },
    { value: totals.writeups, label: "CTF writeups" },
    { value: totals.tutorials, label: "tutorials" },
    { value: totals.platforms, label: "platforms covered" },
  ];

  if (loading)
    return (
      <div className="shell">
        <Spinner label="Loading the journal" />
      </div>
    );
  if (error)
    return (
      <div className="shell">
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      </div>
    );

  return (
    <>
      {/* ── HERO (unchanged apart from the button shape) ── */}
      <header className="shell pt-10 md:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left — text */}
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-signal">The Glorison Cyber Journal</p>
            <h1 className="mt-5 font-serif text-[clamp(2.8rem,6.5vw,5.8rem)] leading-[0.95] tracking-[-0.04em] text-bone">
              I break things
              <br />
              <span className="text-bone-dim">to learn how</span>
              <br />
              they <em className="font-serif italic text-signal">actually</em> work.
            </h1>
            <p className="mt-7 max-w-xl text-base leading-[1.65] text-bone-dim md:text-lg">
              CTF writeups, tutorials and vulnerability analysis — written so you can reproduce every
              step, including the parts where I got it wrong first.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link to="/writeups" className={pillPrimary}>
                Start reading <ArrowRight size={18} />
              </Link>
              <Link
                to="/about"
                className="text-sm text-bone-dim underline decoration-ghost underline-offset-8 hover:text-bone hover:decoration-signal"
              >
                Who writes this?
              </Link>
            </div>
          </div>

          {/* Right — image beside the text */}
          <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:justify-self-end">
            <div className="relative z-10 -mb-4 ml-3 inline-block rounded-xl border border-rule bg-ink px-4 py-3 shadow-lg">
              <p className="font-mono text-xs leading-snug text-bone-dim">
                <span className="text-signal">$</span> whoami
                <br />
                <span className="text-bone">glorison — break, learn, document</span>
              </p>
            </div>

            <figure className="rotate-[2.5deg] rounded-sm bg-paper p-3 pb-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] ring-1 ring-rule transition-transform duration-500 hover:rotate-0">
              <img
                src={heroLabImg}
                alt="Hooded hacker standing in formation on a dark background"
                className="aspect-[4/5] w-full rounded-sm object-cover"
                loading="eager"
              />
              <figcaption className="flex items-center justify-between px-1.5 pt-3 text-xs text-dim">
                <span className="font-mono">fig. 01 — in the lab</span>
                <span className="text-signal">● live</span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Stats — friendly tiles with readable sizes */}
        <div className="mt-16 md:mt-20">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {statTiles.map((tile) => (
              <div key={tile.label} className="rounded-2xl bg-paper px-5 py-5 ring-1 ring-rule md:px-6 md:py-6">
                <p className="font-serif text-4xl leading-none text-bone md:text-5xl">{tile.value}</p>
                <p className="mt-3 text-base text-bone-dim">{tile.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-base text-dim">
            Everything here was tested in authorised labs or on retired targets.
          </p>
        </div>
      </header>

      {/* ── FEATURED ── */}
      {featured && (
        <section className="shell mt-16 md:mt-24">
          <Link
            to={articlePath(featured)}
            className="group block overflow-hidden rounded-[2rem] bg-paper ring-1 ring-rule transition hover:ring-signal"
          >
            <div className="relative overflow-hidden bg-paper-2">
              {featured.coverImage ? (
                <img
                  src={assetUrl(featured.coverImage)}
                  alt=""
                  className="aspect-[16/9] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] md:aspect-[21/9]"
                />
              ) : (
                <div className="aspect-[16/9] w-full bg-paper-2 md:aspect-[21/9]" />
              )}
              <div className="absolute left-4 top-4 flex gap-2 md:left-6 md:top-6">
                <span className="rounded-full bg-bone px-4 py-2 text-sm font-semibold text-black">
                  Featured
                </span>
                {featured.isSample && <SampleBadge />}
              </div>
            </div>

            <div className="grid gap-6 p-6 md:grid-cols-12 md:gap-10 md:p-10">
              <div className="md:col-span-7">
                <p className="text-base text-dim">
                  <span className="font-semibold text-signal">
                    {featured.platform || TYPE_LABELS[featured.articleType]}
                  </span>
                  <span className="mx-2 text-ghost">·</span>
                  {featured.category?.name}
                  <span className="mx-2 text-ghost">·</span>
                  {formatDate(featured.publishedAt, "short")}
                </p>
                <h2 className="mt-3 font-serif text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] tracking-[-0.02em] text-bone transition-colors group-hover:text-signal">
                  {featured.title}
                </h2>
              </div>
              <div className="flex flex-col items-start justify-between gap-6 md:col-span-5">
                <p className="text-lg leading-relaxed text-bone-dim">{featured.excerpt}</p>
                <span className={`${pillPrimary} group-hover:brightness-110`}>
                  Read the writeup
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* ── LATEST ── */}
      <section className="shell mt-20 md:mt-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-[clamp(2rem,4vw,3rem)] leading-none tracking-[-0.02em] text-bone">
              Fresh from the lab
            </h2>
            <p className="mt-3 text-lg text-bone-dim">The newest things I&apos;ve cracked, fixed or finally understood.</p>
          </div>
          <Link to="/writeups" className={pillOutline}>
            See all entries <ArrowRight size={18} />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {lead && (
            <Link
              to={articlePath(lead)}
              className="group flex flex-col justify-between rounded-3xl bg-paper p-7 ring-1 ring-rule transition hover:-translate-y-1 hover:ring-signal md:col-span-2 md:p-10"
            >
              <div>
                <span className="inline-block rounded-full bg-signal px-4 py-1.5 text-sm font-semibold text-black">
                  Newest
                </span>
                <h3 className="mt-5 max-w-3xl font-serif text-[clamp(1.8rem,3.4vw,2.8rem)] leading-[1.1] text-bone transition-colors group-hover:text-signal">
                  {lead.title}
                </h3>
                <p className="mt-4 line-clamp-3 max-w-2xl text-lg leading-relaxed text-bone-dim">{lead.excerpt}</p>
              </div>
              <p className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-dim">
                <span>{lead.platform || lead.category?.name}</span>
                <span className="text-ghost">·</span>
                <span>{formatDate(lead.publishedAt, "short")}</span>
                <span className="text-ghost">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={16} /> {lead.readingTime} min read
                </span>
              </p>
            </Link>
          )}

          {rest.map((article) => (
            <Link
              key={article._id}
              to={articlePath(article)}
              className="group flex flex-col justify-between rounded-3xl bg-paper p-6 ring-1 ring-rule transition hover:-translate-y-1 hover:ring-signal md:p-7"
            >
              <div>
                <p className="text-base font-medium text-signal">
                  {article.platform || TYPE_LABELS[article.articleType]}
                </p>
                <h3 className="mt-2 font-serif text-2xl leading-snug text-bone transition-colors group-hover:text-signal">
                  {article.title}
                </h3>
              </div>
              <div className="mt-6 flex items-center justify-between gap-4 text-base text-dim">
                <span>
                  {formatDate(article.publishedAt, "short")} · {article.readingTime} min
                </span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper-2 text-bone transition group-hover:bg-signal group-hover:text-black">
                  <ArrowUpRight size={18} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── CATEGORIES ── */}
      <section className="shell mt-20 md:mt-28">
        <h2 className="max-w-2xl font-serif text-[clamp(2rem,4vw,3rem)] leading-[1.05] tracking-[-0.02em] text-bone">
          Browse by what you&apos;re trying to break
        </h2>
        <div className="mt-8 flex flex-wrap gap-3">
          {categories.map((category) => (
            <Link
              key={category._id}
              to={categoryHref(category)}
              className="rounded-full border border-rule bg-paper px-6 py-3.5 text-base text-bone-dim transition hover:border-signal hover:bg-signal hover:text-black"
            >
              {category.name}
              <span className="ml-2.5 rounded-full bg-paper-2 px-2.5 py-0.5 text-sm text-dim">
                {category.articleCount ?? 0}
              </span>
            </Link>
          ))}
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {categories.slice(0, 4).map((c) => (
            <Link
              key={c._id}
              to={categoryHref(c)}
              className="group rounded-2xl bg-paper p-6 ring-1 ring-rule transition hover:ring-signal md:p-7"
            >
              <h3 className="font-serif text-xl text-bone transition-colors group-hover:text-signal md:text-2xl">
                {c.name}
              </h3>
              <p className="mt-2 line-clamp-2 text-base leading-relaxed text-bone-dim">{c.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── ABOUT ── */}
      <section className="shell mt-20 mb-8 md:mt-28">
        <div className="rounded-[2rem] bg-paper-2 px-7 py-12 ring-1 ring-rule md:px-14 md:py-16">
          <h2 className="max-w-xl font-serif text-[clamp(2rem,4vw,3.2rem)] leading-[1.08] text-bone">
            A working notebook, kept in public.
          </h2>
          <p className="mt-6 max-w-2xl text-lg leading-[1.7] text-bone-dim">
            If you can&apos;t reproduce it from my notes, the notes aren&apos;t finished. That&apos;s
            the rule here. This journal sits next to my{" "}
            <a
              href="https://glorison.netlify.app/"
              target="_blank"
              rel="noreferrer noopener"
              className="text-bone underline decoration-signal underline-offset-4 hover:text-signal"
            >
              main portfolio
            </a>{" "}
            — same work, less polish, more honest mistakes.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/about" className={pillPrimary}>
              About the journal <ArrowRight size={18} />
            </Link>
            <Link to="/search" className={pillOutline}>
              Search the archive
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}