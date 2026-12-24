import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getApiReferenceSections } from "@/lib/landing/api-reference-loader";
import {
  API_REFERENCE_SECTIONS,
  getApiReferenceSymbols,
  renderApiReferenceSection,
} from "@/lib/landing/api-reference-sections";
import { serializeJsonLd } from "@/lib/security/json-ld";
import { SITE_NAME, siteOrigin } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ section: string }> };

function findSection(slug: string) {
  return API_REFERENCE_SECTIONS.find((section) => section.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const section = findSection((await params).section);
  const url = `/docs/api/${section.slug}`;
  const title = `${section.title} API reference`;
  return {
    title,
    description: section.description,
    alternates: { canonical: url },
    openGraph: {
      title: `${SITE_NAME} ${title}`,
      description: section.description,
      url,
      type: "article",
      siteName: SITE_NAME,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: `${SITE_NAME} ${title}`,
      description: section.description,
    },
  };
}

export default async function ApiReferenceSectionPage({ params }: Props) {
  const section = findSection((await params).section);
  const references = await getApiReferenceSections(section.package);
  const reference = references.find((entry) => entry.section.slug === section.slug)!;
  const rendered = renderApiReferenceSection(reference, {
    idPrefix: section.package,
  });
  // A single-kind runtime page already names its kind in the page heading.
  const kindHeading = section.kinds?.length === 1
    ? rendered.headings.find((heading) => heading.level === 2 && heading.text === section.kinds![0])
    : undefined;
  const html = kindHeading
    ? rendered.html.replace(new RegExp(`<h2 id="${kindHeading.id}">.*?</h2>\\n?`), "")
    : rendered.html;
  const symbols = getApiReferenceSymbols(rendered.headings);
  const index = API_REFERENCE_SECTIONS.indexOf(section);
  const previous = API_REFERENCE_SECTIONS[index - 1];
  const next = API_REFERENCE_SECTIONS[index + 1];
  const origin = await siteOrigin();
  const url = `${origin}/docs/api/${section.slug}`;
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "docs", path: "/docs/api" },
    { name: "api", path: "/docs/api" },
    { name: section.title, path: `/docs/api/${section.slug}` },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd({
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: `${section.title} API reference`,
        description: section.description,
        url,
        inLanguage: "en-US",
        proficiencyLevel: "Advanced",
        publisher: { "@type": "Organization", name: SITE_NAME, url: origin },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
      }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((crumb, position) => ({
          "@type": "ListItem", position: position + 1, name: crumb.name, item: `${origin}${crumb.path}`,
        })),
      }) }} />
      <div className="relative isolate">
        <div aria-hidden="true" className="landing-mesh pointer-events-none absolute inset-x-0 top-0 -z-10 h-[24rem] opacity-50 mix-blend-screen" />
        <div className="mx-auto w-full max-w-6xl px-6 py-14 md:pb-24 md:pt-16">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-[var(--color-muted-foreground)]">
              {breadcrumbs.map((crumb, position) => (
                <li key={position} className="flex items-center gap-2">
                  {position > 0 && <span aria-hidden className="select-none opacity-60">/</span>}
                  {position === breadcrumbs.length - 1
                    ? <span aria-current="page" className="text-[var(--color-foreground)]">{crumb.name}</span>
                    : <Link href={crumb.path} className="hover:text-cyan-300 hover:underline">{crumb.name}</Link>}
                </li>
              ))}
            </ol>
          </nav>
          <header className="mt-6 border-b border-[var(--color-border)] pb-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-muted-foreground)]">Reference · API</p>
            <h1 className="mt-2 font-serif text-balance text-3xl font-semibold tracking-tight md:text-4xl">{section.title}</h1>
            <span aria-hidden="true" className="mt-5 block h-px w-24 bg-gradient-to-r from-cyan-400/70 via-violet-400/40 to-transparent" />
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--color-muted-foreground)]">{section.description}</p>
            <Link href="/docs/api" className="mt-6 inline-block font-mono text-xs text-cyan-300 hover:underline">All API symbols</Link>
          </header>
          <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1fr)_15rem]">
            <article className="min-w-0 max-w-3xl">
              <div className="api-reference" dangerouslySetInnerHTML={{ __html: html }} />
              <nav aria-label="API sections" className="mt-12 flex flex-wrap justify-between gap-6 border-t border-[var(--color-border)] pt-6 font-mono text-xs">
                {previous && <Link href={`/docs/api/${previous.slug}`} className="text-cyan-300 hover:underline">← Previous: {previous.title}</Link>}
                {next && <Link href={`/docs/api/${next.slug}`} className="text-cyan-300 hover:underline">Next: {next.title} →</Link>}
              </nav>
            </article>
            <aside className="hidden min-w-0 md:block" aria-label="On this page">
              <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-muted-foreground)]">On this page</p>
                <ol className="mt-3 flex list-none flex-col gap-1 border-l border-[var(--color-border)] pl-4 font-mono text-[11px]">
                  {symbols.map((symbol) => <li key={symbol.id}><a href={`#${symbol.id}`} className="block break-words py-1 text-[var(--color-muted-foreground)] transition hover:text-cyan-300">{symbol.name}</a></li>)}
                </ol>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}
