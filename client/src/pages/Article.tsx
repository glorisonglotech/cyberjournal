import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Clock, ExternalLink } from "lucide-react";
import { articlesApi, assetUrl, errorMessage } from "../services/api";
import type { ArticleDetailResponse } from "../types";
import { useCanonical, usePageMeta } from "../hooks/usePageMeta";
import { useActiveHeading, useReadingProgress } from "../hooks/useReadingPosition";
import { extractToc } from "../lib/markdown";
import { articlePath, difficultyTone, formatDate, TYPE_LABELS, TYPE_PATHS } from "../lib/format";
import { MarkdownContent } from "../components/MarkdownContent";
import { TableOfContents } from "../components/TableOfContents";
import { ErrorState, SampleBadge, Spinner } from "../components/ui";

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<ArticleDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!slug) return undefined;

    setLoading(true);
    setError(null);
    articlesApi
      .bySlug(slug)
      .then((response) => {
        if (alive) setData(response);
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
  }, [slug]);

  const article = data?.article;
  const toc = useMemo(() => (article ? extractToc(article.content) : []), [article]);
  const activeId = useActiveHeading(toc.map((entry) => entry.id));
  const progress = useReadingProgress("article-body");

  usePageMeta({
    title: article?.seoTitle || article?.title || "Article",
    description: article?.seoDescription || article?.excerpt,
    image: article?.coverImage,
    type: "article",
    publishedAt: article?.publishedAt,
    author: article?.author?.username,
  });

  useCanonical(article ? articlePath(article) : "/");

  useEffect(() => {
    if (!article) return undefined;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "article-schema";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: article.title,
      description: article.excerpt,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      author: { "@type": "Person", name: "Glorison Ouma" },
      publisher: { "@type": "Organization", name: "Glorison Cyber Journal" },
      image: article.coverImage ? new URL(article.coverImage, window.location.origin).href : undefined,
      keywords: article.tags.join(", "),
      articleSection: article.category?.name,
    });
    document.head.appendChild(script);
    return () => script.remove();
  }, [article]);

  if (loading) {
    return (
      <div className="shell">
        <Spinner label="Opening the report" />
      </div>
    );
  }

  if (error || !article || !data) {
    return (
      <div className="shell py-16">
        <ErrorState message={error || "That article could not be found."} />
        <div className="mt-6">
          <Link to="/writeups" className="btn btn-ghost">
            <ArrowLeft size={18} /> Back to the archive
          </Link>
        </div>
      </div>
    );
  }

  const sectionLabel =
    article.articleType === "ctf-writeup" ? "Writeups" : TYPE_LABELS[article.articleType];

  const facts = [
    { label: "Published", value: formatDate(article.publishedAt) },
    { label: "Reading time", value: `${article.readingTime} minutes` },
    { label: "Section", value: article.category?.name },
    { label: "Author", value: article.author?.username || "Glorison" },
  ].filter((fact) => fact.value);

  return (
    <>
      <div className="progress-rail" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <article>
        {/* Header */}
        <header className="shell pt-8 pb-8 md:pt-12">
          <Link
            to={`/${TYPE_PATHS[article.articleType]}`}
            className="group inline-flex items-center gap-2 rounded-full border border-rule px-4 py-2 text-base text-bone-dim transition hover:border-signal hover:text-signal"
          >
            <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
            Back to {sectionLabel}
          </Link>

          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-signal px-4 py-1.5 text-sm font-semibold text-on-signal">
              {article.platform || TYPE_LABELS[article.articleType]}
            </span>
            <span className="rounded-full bg-paper-2 px-4 py-1.5 text-sm font-medium text-bone-dim ring-1 ring-rule">
              {TYPE_LABELS[article.articleType]}
            </span>
            {article.difficulty && (
              <span
                className={`rounded-full bg-paper-2 px-4 py-1.5 text-sm font-semibold ring-1 ring-rule ${difficultyTone(article.difficulty)}`}
              >
                {article.difficulty}
              </span>
            )}
            {article.isSample && <SampleBadge label="Demonstration" />}
          </div>

          <h1 className="balance mt-6 max-w-4xl font-serif text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.05] font-medium tracking-[-0.03em] text-bone">
            {article.title}
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-bone-dim md:text-xl md:leading-relaxed">
            {article.excerpt}
          </p>

          <dl className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="rounded-2xl bg-paper px-5 py-4 ring-1 ring-rule">
                <dt className="text-sm text-dim">{fact.label}</dt>
                <dd className="mt-1 text-base font-medium text-bone">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </header>

        {article.coverImage && (
          <div className="shell">
            <img
              src={assetUrl(article.coverImage)}
              alt={`Cover for ${article.title}`}
              width={1200}
              height={675}
              className="aspect-[16/8] w-full rounded-3xl border border-rule object-cover"
            />
            <p className="mt-3 text-sm text-dim md:text-base">
              {article.category?.name} · {article.operatingSystem || "Security research"}
            </p>
          </div>
        )}

        {/* Body */}
        <div className="shell mt-10 grid gap-12 pb-16 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-14">
          <div id="article-body" className="min-w-0">
            {article.isSample && (
              <p className="mb-8 rounded-2xl border border-rule border-l-4 border-l-warn bg-paper px-5 py-4 text-base leading-relaxed text-bone-dim">
                <span className="mr-2 font-semibold text-warn">Demonstration.</span>
                This entry is sample content published with the journal to show the format. Flag
                values are redacted and steps are condensed.
              </p>
            )}

            <MarkdownContent content={article.content} />

            {article.source?.url && (
              <p className="mt-10 border-t border-rule pt-6 text-base text-dim">
                Primary source:{" "}
                <a
                  href={article.source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 text-bone underline decoration-signal underline-offset-4 transition-colors hover:text-signal"
                >
                  {article.source.name || article.source.url}
                  <ExternalLink size={14} />
                </a>
              </p>
            )}

            {article.tags.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2.5 border-t border-rule pt-6">
                <span className="mr-1 text-base font-semibold text-bone">Tags</span>
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/writeups?tag=${encodeURIComponent(tag)}`}
                    className="chip"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="hidden lg:block">
              <TableOfContents entries={toc} activeId={activeId} />
            </div>

            {article.skills.length > 0 && (
              <div className="rounded-2xl bg-paper p-5 ring-1 ring-rule">
                <p className="text-base font-semibold text-bone">Skills covered</p>
                <ul className="mt-3 space-y-2">
                  {article.skills.map((skill) => (
                    <li key={skill} className="flex gap-2 text-base leading-snug text-bone-dim">
                      <span className="text-signal" aria-hidden="true">
                        ●
                      </span>
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {article.toolsUsed.length > 0 && (
              <div className="rounded-2xl bg-paper p-5 ring-1 ring-rule">
                <p className="text-base font-semibold text-bone">Tools used</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {article.toolsUsed.map((tool) => (
                    <li
                      key={tool}
                      className="rounded-full bg-paper-2 px-3 py-1 font-mono text-sm text-bone-dim ring-1 ring-rule"
                    >
                      {tool}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl bg-paper p-5 ring-1 ring-rule">
              <p className="text-base font-semibold text-bone">Filed under</p>
              <p className="mt-2 text-base leading-relaxed text-dim">
                {article.category?.name} · {article.operatingSystem || "Cross-platform"}
              </p>
            </div>
          </aside>
        </div>
      </article>

      {/* Prev / next */}
      {(data.previous || data.next) && (
        <nav className="shell" aria-label="Article navigation">
          <div className="grid gap-4 md:grid-cols-2">
            {data.previous ? (
              <Link
                to={articlePath(data.previous)}
                className="group flex flex-col gap-2 rounded-3xl bg-paper p-6 ring-1 ring-rule transition hover:-translate-y-0.5 hover:ring-signal md:p-7"
              >
                <span className="flex items-center gap-2 text-base text-dim">
                  <ArrowLeft size={16} /> Previous
                </span>
                <span className="font-serif text-xl leading-snug text-bone transition-colors group-hover:text-signal md:text-2xl">
                  {data.previous.title}
                </span>
              </Link>
            ) : (
              <div className="hidden md:block" />
            )}

            {data.next ? (
              <Link
                to={articlePath(data.next)}
                className="group flex flex-col items-start gap-2 rounded-3xl bg-paper p-6 ring-1 ring-rule transition hover:-translate-y-0.5 hover:ring-signal md:items-end md:p-7 md:text-right"
              >
                <span className="flex items-center gap-2 text-base text-dim">
                  Next <ArrowRight size={16} />
                </span>
                <span className="font-serif text-xl leading-snug text-bone transition-colors group-hover:text-signal md:text-2xl">
                  {data.next.title}
                </span>
              </Link>
            ) : (
              <div className="hidden md:block" />
            )}
          </div>
        </nav>
      )}

      {/* Related */}
      {data.related.length > 0 && (
        <section className="shell py-16 md:py-20">
          <h2 className="font-serif text-[clamp(1.8rem,3.5vw,2.5rem)] leading-none text-bone">
            Keep reading
          </h2>
          <p className="mt-3 text-lg text-bone-dim">More from the same section or with similar tags.</p>

          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {data.related.map((related) => (
              <Link
                key={related._id}
                to={articlePath(related)}
                className="group flex flex-col justify-between gap-6 rounded-3xl bg-paper p-6 ring-1 ring-rule transition hover:-translate-y-1 hover:ring-signal"
              >
                <div>
                  <span className="text-base font-medium text-signal">
                    {related.platform || TYPE_LABELS[related.articleType]}
                  </span>
                  <h3 className="mt-2 font-serif text-xl leading-snug text-bone transition-colors group-hover:text-signal">
                    {related.title}
                  </h3>
                </div>
                <span className="flex items-center justify-between text-base text-dim">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={16} /> {related.readingTime} min
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper-2 text-bone transition group-hover:bg-signal group-hover:text-on-signal">
                    <ArrowRight size={18} />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}