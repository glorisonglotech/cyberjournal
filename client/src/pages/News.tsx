import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Clock, ExternalLink } from "lucide-react";
import { useArticles } from "../hooks/useArticles";
import { usePageMeta } from "../hooks/usePageMeta";
import { EmptyState, ErrorState, PageHeader, Pagination, SampleBadge, Spinner } from "../components/ui";
import { articlePath, formatDate } from "../lib/format";

const LIMIT = 8;

export default function News() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);

  const { data, loading, error, refetch } = useArticles({
    category: "cybersecurity-news",
    page,
    limit: LIMIT,
  });

  usePageMeta({
    title: "Cyber News",
    description:
      "Vulnerability analysis, advisories and industry developments — with technical commentary and links to primary sources.",
  });

  const setPage = (value: number) => {
    const next = new URLSearchParams(params);
    if (value <= 1) next.delete("page");
    else next.set("page", String(value));
    setParams(next);
    window.scrollTo({ top: 200, behavior: "smooth" });
  };

  return (
    <div className="shell pb-16 md:pb-24">
      <PageHeader
        eyebrow="What's happening"
        title="Cyber News"
        intro="Advisories, vulnerability analysis and industry developments. Every externally sourced item links to its primary source, and samples are labelled as samples."
        meta={
          <p className="text-base leading-relaxed text-dim md:text-lg">
            No made-up incidents, no invented CVEs, and my analysis is kept separate from the reporting.
          </p>
        }
      />

      <div className="mt-10 rounded-3xl bg-paper-2 p-6 ring-1 ring-rule md:p-8">
        <h2 className="font-serif text-xl font-medium text-bone md:text-2xl">A quick note on what you&apos;ll find</h2>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-bone-dim md:text-lg">
          There are two kinds of entry here. <strong className="font-semibold text-bone">Analysis</strong>{" "}
          is my own technical commentary on a documented event, with a link to the primary advisory.{" "}
          <strong className="font-semibold text-bone">Sample</strong> marks placeholder content that
          shows the format. It is never a claim about a real incident.
        </p>
      </div>

      {loading && <Spinner label="Loading the news" />}
      {error && !loading && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <>
          {data.articles.length === 0 ? (
            <div className="py-10">
              <EmptyState
                title="It's quiet for now"
                description="No news or analysis entries have been published yet."
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {data.articles.map((article) => {
                const sourced = Boolean(article.source?.url);
                return (
                  <article
                    key={article._id}
                    className="group flex flex-col justify-between rounded-3xl bg-paper p-5 ring-1 ring-rule transition hover:-translate-y-1 hover:ring-signal md:p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-signal px-3 py-1 text-sm font-semibold text-on-signal">
                          {sourced ? "Sourced analysis" : "Original"}
                        </span>
                        {article.isSample && <SampleBadge label="Sample content" />}
                        <time dateTime={article.publishedAt} className="text-sm text-dim">
                          {formatDate(article.publishedAt, "short")}
                        </time>
                      </div>

                      <h2 className="balance mt-4 font-serif text-xl leading-snug font-medium tracking-[-0.01em] text-bone transition-colors group-hover:text-signal md:text-2xl">
                        <Link to={articlePath(article)}>{article.title}</Link>
                      </h2>

                      <p className="mt-2 line-clamp-3 text-base leading-relaxed text-bone-dim">
                        {article.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-rule-soft pt-4 text-sm text-dim md:text-base">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} /> {article.readingTime} min read
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        {article.source?.url && (
                          <a
                            href={article.source.url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3.5 py-1.5 text-bone-dim transition hover:border-signal hover:text-signal"
                          >
                            <ExternalLink size={14} />
                            {article.source.name || "Primary source"}
                          </a>
                        )}
                        <Link
                          to={articlePath(article)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-paper-2 px-3.5 py-1.5 font-medium text-bone transition hover:bg-signal hover:text-on-signal"
                        >
                          Read <ArrowUpRight size={14} />
                        </Link>
                      </span>
                    </div>
                  </article>
                );
              })}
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