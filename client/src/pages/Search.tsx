import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Clock, Search as SearchIcon, X } from "lucide-react";
import { articlesApi, assetUrl, errorMessage } from "../services/api";
import { useDebounced } from "../hooks/useArticles";
import { usePageMeta } from "../hooks/usePageMeta";
import { ErrorState, SampleBadge, Spinner } from "../components/ui";
import { articlePath, formatDate, TYPE_LABELS } from "../lib/format";
import type { Category, SearchResponse, TagItem } from "../types";

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const initial = params.get("q") || "";
  const [query, setQuery] = useState(initial);
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounced = useDebounced(query, 300);
  const inputRef = useRef<HTMLInputElement>(null);

  usePageMeta({
    title: "Search",
    description:
      "Search the Glorison Cyber Journal archive by title, technique, platform, tool or tag.",
  });

  useEffect(() => {
    inputRef.current?.focus();
    Promise.all([articlesApi.categories(), articlesApi.tags()])
      .then(([categoryList, tagList]) => {
        setCategories(categoryList);
        setTags(tagList.filter((tag) => (tag.articleCount ?? 0) > 0).slice(0, 14));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const next = new URLSearchParams(params);
    if (debounced.trim()) next.set("q", debounced.trim());
    else next.delete("q");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    let alive = true;
    const term = debounced.trim();

    if (term.length < 2) {
      setResults(null);
      setError(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    articlesApi
      .search(term)
      .then((response) => {
        if (alive) setResults(response);
      })
      .catch((caught) => {
        if (alive) setError(errorMessage(caught));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [debounced]);

  return (
    <div className="shell pb-16 md:pb-24">
      <header className="pt-12 pb-4 md:pt-16">
        <p className="text-base font-medium text-signal">Looking for something?</p>
        <h1 className="mt-3 font-serif text-[clamp(2.4rem,5vw,3.8rem)] leading-[1.02] font-medium tracking-[-0.03em] text-bone">
          Search the journal
        </h1>

        <div className="relative mt-8 max-w-3xl">
          <SearchIcon
            size={22}
            className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-faint"
            strokeWidth={1.8}
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try “sql injection”, “linux” or “tryhackme”"
            aria-label="Search the journal"
            className="w-full rounded-full border border-rule bg-paper py-4 pr-14 pl-14 text-lg text-bone shadow-sm transition placeholder:text-faint focus:border-signal focus:outline-none focus:ring-4 focus:ring-signal/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-paper-2 text-dim transition-colors hover:bg-signal hover:text-on-signal"
              aria-label="Clear search"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <p className="mt-4 text-base text-dim">
          I search article text, tags, platforms, tools and categories. Type at least two characters.
        </p>
      </header>

      <div className="min-h-[40vh] pt-8">
        {loading && <Spinner label="Searching the archive" />}
        {error && !loading && <ErrorState message={error} />}

        {!loading && !error && results && (
          <>
            <p className="text-lg text-bone-dim">
              <span className="font-semibold text-bone">
                {results.total} result{results.total === 1 ? "" : "s"}
              </span>{" "}
              for “{results.term}”
            </p>

            {results.articles.length === 0 ? (
              <div className="mt-6 rounded-3xl bg-paper px-6 py-12 text-center ring-1 ring-rule md:py-16">
                <h2 className="font-serif text-2xl font-medium text-bone md:text-3xl">
                  Nothing matches that yet
                </h2>
                <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed text-bone-dim">
                  Try a broader technique (injection, privesc), a platform name, or a tool you
                  remember being mentioned.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-2.5">
                  {["sql", "linux", "api", "tryhackme"].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="chip"
                      onClick={() => setQuery(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.articles.map((article) => (
                  <Link
                    key={article._id}
                    to={articlePath(article)}
                    className="group flex flex-col overflow-hidden rounded-3xl bg-paper ring-1 ring-rule transition hover:-translate-y-1 hover:ring-signal"
                  >
                    {article.coverImage && (
                      <div className="overflow-hidden bg-paper-2">
                        <img
                          src={assetUrl(article.coverImage)}
                          alt=""
                          loading="lazy"
                          className="aspect-[2/1] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-signal px-3 py-1 text-sm font-semibold text-on-signal">
                            {article.platform || TYPE_LABELS[article.articleType]}
                          </span>
                          {article.isSample && <SampleBadge />}
                        </div>

                        <h2 className="balance mt-3 font-serif text-xl leading-snug font-medium tracking-[-0.01em] text-bone transition-colors group-hover:text-signal">
                          {article.title}
                        </h2>

                        <p className="mt-2 line-clamp-2 text-base leading-relaxed text-bone-dim">
                          {article.excerpt}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-rule-soft pt-3 text-sm text-dim">
                        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>{formatDate(article.publishedAt, "short")}</span>
                          <span className="text-ghost">·</span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock size={14} /> {article.readingTime} min
                          </span>
                        </span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper-2 text-bone transition group-hover:bg-signal group-hover:text-on-signal">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}

        {!loading && !error && !results && (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl bg-paper p-6 ring-1 ring-rule md:p-8">
              <h2 className="font-serif text-2xl font-medium text-bone">Browse sections</h2>
              <ul className="mt-4 space-y-2">
                {categories.map((category) => (
                  <li key={category._id}>
                    <Link
                      to={
                        category.slug === "tutorials"
                          ? "/tutorials"
                          : category.slug === "cybersecurity-news"
                            ? "/news"
                            : `/writeups?category=${category.slug}`
                      }
                      className="group flex items-center justify-between rounded-2xl px-4 py-3 text-lg text-bone-dim transition hover:bg-paper-2 hover:text-bone"
                    >
                      <span>{category.name}</span>
                      <span className="rounded-full bg-paper-2 px-3 py-0.5 text-base text-dim transition group-hover:bg-signal group-hover:text-on-signal">
                        {category.articleCount ?? 0}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-paper p-6 ring-1 ring-rule md:p-8">
              <h2 className="font-serif text-2xl font-medium text-bone">Popular tags</h2>
              <div className="mt-5 flex flex-wrap gap-2.5">
                {tags.map((tag) => (
                  <button
                    key={tag._id}
                    type="button"
                    className="chip"
                    onClick={() => setQuery(tag.name)}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>

              <p className="mt-8 border-t border-rule pt-5 text-lg leading-relaxed text-bone-dim">
                Looking for a specific machine? Search the platform name, or open{" "}
                <Link
                  to="/writeups"
                  className="text-bone underline decoration-signal underline-offset-4 transition-colors hover:text-signal"
                >
                  the archive
                </Link>{" "}
                and filter by platform and difficulty.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}