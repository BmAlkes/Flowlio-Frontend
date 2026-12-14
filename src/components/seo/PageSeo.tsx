import type { ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import pages from "@/seo/pages.json";

export const SITE_URL = "https://flowlioapp.com";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;

type PageEntry = {
  title: string;
  description: string;
  keywords?: string;
  lang?: string;
  ogLocale?: string;
  alternates?: Record<string, string>;
  jsonLd?: object[];
};
export type SeoPath = keyof typeof pages;

/**
 * The head tags of a public page. The same text in src/seo/pages.json is written into the
 * static HTML at build time (scripts/prerender-seo.mjs), so crawlers read it without JavaScript.
 */
export function PageSeo({ path, title, description, canonical, children }: {
  path: SeoPath; title?: string; description?: string; canonical?: string; children?: ReactNode;
}) {
  const page = pages[path] as PageEntry;
  const url = canonical ?? `${SITE_URL}${path}`;
  const pageTitle = title ?? page.title;
  const pageDescription = description ?? page.description;
  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      {page.keywords && <meta name="keywords" content={page.keywords} />}
      <link rel="canonical" href={url} />
      {Object.entries(page.alternates ?? {}).map(([lang, href]) => (
        <link key={lang} rel="alternate" hrefLang={lang} href={`${SITE_URL}${href}`} />
      ))}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Flowlio" />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={OG_IMAGE} />
      <meta property="og:locale" content={page.ogLocale ?? "en_US"} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={OG_IMAGE} />
      {page.jsonLd?.map((schema, index) => (
        <script key={index} type="application/ld+json">{JSON.stringify(schema)}</script>
      ))}
      {children}
    </Helmet>
  );
}
