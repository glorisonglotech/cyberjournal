import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Clock } from "lucide-react";
import { useArticles } from "../hooks/useArticles";
import { usePageMeta } from "../hooks/usePageMeta";
import { FilterRow } from "../components/ArchiveFilters";
import { EmptyState, ErrorState, PageHeader, Pagination, Spinner, SampleBadge } from "../components/ui";
import { articlePath, difficultyTone } from "../lib/format";

const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];
const LIMIT = 8;

export default function Tutorials() {
  const [params, setParams] = useSearchParams();
  const difficulty = params.get("difficulty") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const { data, loading, error, refetch } = useArticles({
    articleType: "tutorial",
    difficulty,
    page,
    limit: LIMIT,
    sort: "reading",
  });

  usePageMeta({
    title: "Tutorials",
    description:
      "A technical learning library: SQL injection, API security, Linux privilege escalation, reconnaissance and security tooling.",
  });

  const update = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set("difficulty", value);
    else next.delete("difficulty");
    next.delete("page");
    setParams(next);
  };

  const setPage = (value: number) => {
    const next = new URLSearchParams(params);
    if (value <= 1) next.delete("page");
    else next.set("page", String(value));
    setParams(next);
  };

  return (
    <div className="shell pb-16 md:pb-24">
      <PageHeader
        eyebrow="Learn with me"
        title="Tutorials"
        intro="Long-form teaching written for the person one step behind me: start from the concept, prove it in a lab, then fix it properly in code."
        meta={
          <p className="text-base leading-relaxed text-dim md:text-lg">
            Linux, networking, web security, APIs, authentication, recon and SOC work.
          </p>
        }
      />

      <div className="mt-10 rounded-3xl bg-paper px-5 py-3 ring-1 ring-rule md:px-8 md:py-4">
        <FilterRow
          label="Level"
          value={difficulty}
          onChange={update}
          options={DIFFICULTIES.map((item) => ({ value: item, label: item }))}
        />
      </div>

      {loading && <Spinner label="Opening the library" />}
      {error && !loading && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <>
          {data.articles.length === 0 ? (
            <div className="py-10">
              <EmptyState
                title="No tutorials at that level yet"
                description="Try another level, or browse the archive for a writeup that covers the same technique in practice."
              >
                <Link to="/writeups" className="btn btn-primary">
                  Open the archive
                </Link>
              </EmptyState>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {data.articles.map((article) => (
                <Link
                  key={article._id}
                  to={articlePath(article)}
                  className="group flex flex-col justify-between rounded-3xl bg-paper p-6 ring-1 ring-rule transition hover:-translate-y-1 hover:ring-signal sm:p-8"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`rounded-full bg-paper-2 px-3.5 py-1.5 text-sm font-semibold ${difficultyTone(article.difficulty)}`}
                      >
                        {article.difficulty || "General"}
                      </span>
                      {article.isSample && <SampleBadge />}
                    </div>

                    <h2 className="balance mt-5 font-serif text-2xl leading-snug font-medium tracking-[-0.015em] text-bone transition-colors group-hover:text-signal md:text-[1.7rem]">
                      {article.title}
                    </h2>

                    <p className="mt-3 line-clamp-3 text-base leading-relaxed text-bone-dim md:text-lg">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="mt-7">
                    {article.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {article.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-rule px-3 py-1 text-sm text-dim"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-5 flex items-center justify-between gap-4 border-t border-rule-soft pt-4 text-base text-dim">
                      <span className="inline-flex items-center gap-2">
                        <Clock size={16} /> {article.readingTime} min
                        {article.category?.name ? ` · ${article.category.name}` : ""}
                      </span>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper-2 text-bone transition group-hover:bg-signal group-hover:text-on-signal">
                        <ArrowUpRight size={18} />
                      </span>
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