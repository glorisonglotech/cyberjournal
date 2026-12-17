import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Clock } from "lucide-react";
import { articlesApi, assetUrl } from "../services/api";
import { useArticles } from "../hooks/useArticles";
import { usePageMeta } from "../hooks/usePageMeta";
import { FilterRow, ResultSummary, type FilterOption } from "../components/ArchiveFilters";
import { EmptyState, ErrorState, PageHeader, Pagination, Spinner, SampleBadge } from "../components/ui";
import { articlePath, difficultyTone, formatDate, TYPE_LABELS } from "../lib/format";
import type { Category, TagItem } from "../types";

const PLATFORMS = [
  "TryHackMe",
  "Hack The Box",
  "PicoCTF",
  "CyLab",
  "OverTheWire",
  "PortSwigger",
  "OWASP Juice Shop",
  "CTF",
];
const DIFFICULTIES = ["Beginner", "Easy", "Intermediate", "Medium", "Advanced", "Hard", "Insane"];
const LIMIT = 8;

export default function Writeups() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);

  const page = Math.max(1, Number(params.get("page")) || 1);
  const platform = params.get("platform") || "";
  const difficulty = params.get("difficulty") || "";
  const category = params.get("category") || "";
  const tag = params.get("tag") || "";

  const { data, loading, error, refetch } = useArticles({
    articleType: "ctf-writeup,tutorial",
    platform,
    difficulty,
    category,
    tag,
    page,
    limit: LIMIT,
  });

  usePageMeta({
    title: "Writeups",
    description:
      "An archive of TryHackMe rooms, Hack The Box machines, CTF challenges and technical laboratory writeups by Glorison.",
  });

  useEffect(() => {
    let alive = true;
    Promise.all([articlesApi.categories(), articlesApi.tags()])
      .then(([categoryList, tagList]) => {
        if (!alive) return;
        setCategories(categoryList);
        setTags(tagList.filter((item) => (item.articleCount ?? 0) > 0).slice(0, 12));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setParams(next);
  };

  const clear = () => setParams({});
  const setPage = (value: number) => {
    const next = new URLSearchParams(params);
    if (value <= 1) next.delete("page");
    else next.set("page", String(value));
    setParams(next);
    window.scrollTo({ top: 220, behavior: "smooth" });
  };

  const categoryOptions: FilterOption[] = categories
    .filter((item) => item.slug !== "cybersecurity-news")
    .map((item) => ({ value: item.slug, label: item.name, count: item.articleCount }));

  const activeFilters = [
    platform && { key: "platform", label: platform },
    difficulty && { key: "difficulty", label: difficulty },
    category && {
      key: "category",
      label: categories.find((item) => item.slug === category)?.name || category,
    },
    tag && { key: "tag", label: `#${tag}` },
  ].filter(Boolean) as Array<{ key: string; label: string }>;

  return (
    <div className="shell pb-16 md:pb-24">
      <PageHeader
        eyebrow="All my lab work"
        title="Writeups"
        intro="Machines rooted, rooms completed and labs worked through, with the dead ends left in, because the path matters more than the flag."
        meta={
          <p className="text-base leading-relaxed text-dim md:text-lg">
            Covering TryHackMe, Hack The Box, PicoCTF, OverTheWire, PortSwigger and more.
          </p>
        }
      />

      <div className="mt-10 rounded-3xl bg-paper px-5 py-3 ring-1 ring-rule md:px-8 md:py-4">
        <FilterRow
          label="Platform"
          value={platform}
          onChange={(value) => update("platform", value)}
          options={PLATFORMS.map((item) => ({ value: item, label: item }))}
        />
        <FilterRow
          label="Difficulty"
          value={difficulty}
          onChange={(value) => update("difficulty", value)}
          options={DIFFICULTIES.map((item) => ({ value: item, label: item }))}
        />
        <FilterRow
          label="Category"
          value={category}
          onChange={(value) => update("category", value)}
          options={categoryOptions}
        />
        {tags.length > 0 && (
          <FilterRow
            label="Tag"
            value={tag}
            onChange={(value) => update("tag", value)}
            options={tags.map((item) => ({
              value: item.name,
              label: item.name,
              count: item.articleCount,
            }))}
          />
        )}
      </div>

      {data && (
        <ResultSummary
          shown={data.articles.length}
          total={data.pagination.total}
          page={data.pagination.page}
          limit={LIMIT}
          activeFilters={activeFilters}
          onClear={clear}
        />
      )}

      {loading && <Spinner label="Fetching archive" />}

      {error && !loading && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <>
          {data.articles.length === 0 ? (
            <EmptyState
              title="Nothing here yet"
              description="No entries match those filters. Try a single platform, or browse the tutorials for the technique you're after."
            >
              <div className="flex flex-wrap justify-center gap-3">
                {activeFilters.length > 0 && (
                  <button type="button" className="btn btn-primary" onClick={clear}>
                    Clear filters
                  </button>
                )}
                <Link to="/tutorials" className="btn btn-ghost">
                  Browse tutorials
                </Link>
              </div>
            </EmptyState>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.articles.map((article) => (
                <Link
                  key={article._id}
                  to={articlePath(article)}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-paper ring-1 ring-rule transition hover:-translate-y-1 hover:ring-signal"
                >
                  {article.coverImage && (
                    <div className="overflow-hidden bg-paper-2">
                      <img
                        src={assetUrl(article.coverImage)}
                        alt=""
                        loading="lazy"
                        className="aspect-[16/7] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-signal px-2.5 py-0.5 text-xs font-semibold text-on-signal">
                          {article.platform || TYPE_LABELS[article.articleType]}
                        </span>
                        {article.difficulty && (
                          <span
                            className={`rounded-full bg-paper-2 px-2.5 py-0.5 text-xs font-semibold ring-1 ring-rule ${difficultyTone(article.difficulty)}`}
                          >
                            {article.difficulty}
                          </span>
                        )}
                        {article.isSample && <SampleBadge />}
                      </div>

                      <h2 className="balance mt-2.5 line-clamp-2 font-serif text-lg leading-snug font-medium tracking-[-0.01em] text-bone transition-colors group-hover:text-signal">
                        {article.title}
                      </h2>

                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-bone-dim">
                        {article.excerpt}
                      </p>
                    </div>

                    <div className="mt-3">
                      {article.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {article.tags.slice(0, 3).map((item) => (
                            <span
                              key={item}
                              className="rounded-full border border-rule px-2.5 py-0.5 text-xs text-dim"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-rule-soft pt-2.5 text-xs text-dim">
                        <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
                          <span>{formatDate(article.publishedAt, "short")}</span>
                          <span className="text-ghost">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} /> {article.readingTime} min
                          </span>
                        </span>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper-2 text-bone transition group-hover:bg-signal group-hover:text-on-signal">
                          <ArrowUpRight size={14} />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-10">
            <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}