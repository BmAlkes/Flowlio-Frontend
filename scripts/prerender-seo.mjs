// Runs after `vite build`. Writes one HTML file per public page with its own title, description,
// canonical, Open Graph tags, structured data and a readable summary, so search engines and link
// previews get the page without running JavaScript. Also writes sitemap.xml with the blog posts.
// The app replaces the summary when it starts (see the [data-seo] cleanup in src/main.tsx).
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const SITE = "https://flowlioapp.com";
const OG_IMAGE = `${SITE}/og-image.png`;
const BLOG_API = (process.env.BLOG_API_URL || "https://api.flowlioapp.com/api").replace(/\/$/, "");

const pages = JSON.parse(await readFile(join(ROOT, "src/seo/pages.json"), "utf8"));
const template = await readFile(join(DIST, "index.html"), "utf8");

// Each page's own code is loaded by the router, so the browser would only find it after running the
// main bundle. Listing it in the HTML lets both download together.
const PAGE_FILES = { "/": "home", "/how-it-works": "howitworks", "/pricing": "pricing", "/blog": "blog", "/agencies": "agency-landing", "/agencias": "agency-landing", "/workflow": "workflow", "/insights": "insights", "/privacy-policy": "privacypolicy", "/terms-of-service": "termsofservice" };
const PAGE_IMAGES = { "/": "/home/blocks2.png", "/workflow": "/workflow/workflow-bg2.png", "/insights": "/workflow/workflow-bg2.png" };
const manifest = JSON.parse(await readFile(join(DIST, ".vite/manifest.json"), "utf8"));
await rm(join(DIST, ".vite"), { recursive: true });
function preloads(path) {
  const page = PAGE_FILES[path] || (path.startsWith("/blog/") && "blogpost");
  const files = new Set();
  const styles = new Set();
  const visit = (key) => {
    const chunk = manifest[key];
    if (!chunk || files.has(chunk.file)) return;
    files.add(chunk.file);
    chunk.css?.forEach((file) => styles.add(file));
    chunk.imports?.forEach(visit);
  };
  if (page) {
    if (!manifest[`src/pages/${page}.page.tsx`]) throw new Error(`prerender-seo: no built file for the page ${path} (src/pages/${page}.page.tsx)`);
    visit(`src/pages/${page}.page.tsx`);
  }
  return [
    PAGE_IMAGES[path] && `<link rel="preload" href="${PAGE_IMAGES[path]}" as="image" />`,
    ...[...files].filter((file) => !template.includes(`/${file}"`)).map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`),
    ...[...styles].filter((file) => !template.includes(`/${file}"`)).map((file) => `<link rel="preload" crossorigin href="/${file}" as="style" />`),
  ].filter(Boolean);
}

const escape = (value = "") =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsonLd = (schema) =>
  `<script type="application/ld+json" data-seo>${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>`;

const NAV = [["/", "Home"], ["/how-it-works", "How it works"], ["/pricing", "Pricing"], ["/blog", "Blog"], ["/agencies", "For agencies"]];

// Shown only until the app starts, and only on the address it was written for: the root index.html
// is also the fallback for every app route, which must not flash the home page's text.
const STYLE = `<style data-seo>
.seo-static{font-family:Outfit,system-ui,sans-serif;color:#0b2530;max-width:760px;margin:0 auto;padding:40px 24px 64px;line-height:1.6}
.seo-static header a{display:inline-flex;gap:10px;align-items:center;font-weight:700;font-size:20px;color:#0b2530;text-decoration:none}
.seo-static h1{font-size:clamp(32px,5vw,46px);line-height:1.1;letter-spacing:-.02em;margin:40px 0 16px}
.seo-static h2{font-size:21px;line-height:1.3;margin:28px 0 6px}
.seo-static p,.seo-static li{color:#46606b;font-size:17px}
.seo-static a{color:#0f6f8a}
.seo-static ul{padding-inline-start:20px}
.seo-static nav{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:44px;font-size:15px}
.seo-miss .seo-static{display:none}
</style>`;
const routeCheck = (path) =>
  `<script data-seo>(function(){var p=location.pathname.replace(/\\/+$/,"")||"/";if(p!==${JSON.stringify(path)})document.documentElement.classList.add("seo-miss")})()</script>`;

function head({ path, title, description, keywords, canonical, lang, ogLocale, ogType = "website", image = OG_IMAGE, alternates, schemas = [] }) {
  const url = canonical || `${SITE}${path}`;
  const tags = [
    `<meta name="description" content="${escape(description)}" data-seo />`,
    keywords && `<meta name="keywords" content="${escape(keywords)}" data-seo />`,
    `<link rel="canonical" href="${escape(url)}" data-seo />`,
    ...Object.entries(alternates || {}).map(([hreflang, href]) => `<link rel="alternate" hreflang="${hreflang}" href="${SITE}${href}" data-seo />`),
    `<meta property="og:type" content="${ogType}" data-seo />`,
    `<meta property="og:site_name" content="Flowlio" data-seo />`,
    `<meta property="og:title" content="${escape(title)}" data-seo />`,
    `<meta property="og:description" content="${escape(description)}" data-seo />`,
    `<meta property="og:url" content="${escape(url)}" data-seo />`,
    `<meta property="og:image" content="${escape(image)}" data-seo />`,
    image === OG_IMAGE && `<meta property="og:image:width" content="1200" data-seo />`,
    image === OG_IMAGE && `<meta property="og:image:height" content="630" data-seo />`,
    `<meta property="og:locale" content="${ogLocale || (lang === "pt-BR" ? "pt_BR" : "en_US")}" data-seo />`,
    `<meta name="twitter:card" content="summary_large_image" data-seo />`,
    `<meta name="twitter:title" content="${escape(title)}" data-seo />`,
    `<meta name="twitter:description" content="${escape(description)}" data-seo />`,
    `<meta name="twitter:image" content="${escape(image)}" data-seo />`,
    ...schemas.map(jsonLd),
    ...preloads(path),
    STYLE,
    routeCheck(path),
  ];
  return tags.filter(Boolean).join("\n    ");
}

function body({ h1, intro, sections = [], extra = "", lang }) {
  const pt = lang === "pt-BR";
  return `<div class="seo-static" data-seo>
      <header><a href="/"><img src="/logo/logo.png" alt="" width="32" height="32" />Flowlio</a></header>
      <main>
        <h1>${escape(h1)}</h1>
        ${intro ? `<p>${escape(intro)}</p>` : ""}
        ${sections.map((s) => `<section><h2>${escape(s.h2)}</h2><p>${escape(s.text)}</p></section>`).join("\n        ")}
        ${extra}
        <p><a href="/auth/signup">${pt ? "Começar grátis, sem cartão de crédito" : "Start free, no credit card"}</a></p>
      </main>
      <nav aria-label="Flowlio">${NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join(" ")}</nav>
    </div>`;
}

function render(page) {
  const lang = page.lang || "en";
  let html = template
    .replace(/<html lang="[^"]*"/, `<html lang="${lang}"`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title data-seo>${escape(page.title)}</title>`)
    .replace('<div id="root"></div>', `<div id="root">${body({ ...page, lang })}</div>`);
  if (!html.includes("<!--seo-head-->")) throw new Error("index.html lost its <!--seo-head--> marker");
  return html.replace("<!--seo-head-->", head({ ...page, lang }));
}

async function write(path, html) {
  // Cloudflare Pages serves /pricing from pricing.html, and / from index.html.
  const file = path === "/" ? join(DIST, "index.html") : join(DIST, `${path.slice(1)}.html`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

async function fetchPosts() {
  const posts = [];
  try {
    for (let page = 1, total = 1; page <= total && page <= 20; page++) {
      // The list endpoint only: opening a single post counts a view.
      const response = await fetch(`${BLOG_API}/blog/posts?page=${page}&limit=50`, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      posts.push(...(json.data || []));
      total = json.pagination?.totalPages || 1;
    }
  } catch (error) {
    console.warn(`prerender-seo: blog posts not loaded (${error.message}); the blog pages are written without them.`);
  }
  return posts.filter((post) => post.slug && /^[a-z0-9-]+$/i.test(post.slug));
}

// Unknown paths, including the app's own routes, get the bare app shell with a 404 status. It is kept
// out of search results; the app still opens because the shell loads it.
if (!template.includes("<!--seo-head-->")) throw new Error("dist/index.html has no <!--seo-head--> marker: run vite build first");
await writeFile(join(DIST, "404.html"), template
  .replace('<meta name="robots" content="index, follow" />', '<meta name="robots" content="noindex" />')
  .replace("<!--seo-head-->", ""));

const posts = await fetchPosts();
const written = [];

for (const [path, page] of Object.entries(pages)) {
  let extra = "";
  let schemas = page.jsonLd || [];
  if (path === "/blog" && posts.length) {
    extra = `<ul>${posts.map((p) => `<li><a href="/blog/${p.slug}">${escape(p.title)}</a>${p.excerpt ? `: ${escape(p.excerpt)}` : ""}</li>`).join("")}</ul>`;
    schemas = [{ "@context": "https://schema.org", "@type": "Blog", name: "Flowlio Blog", url: `${SITE}/blog`,
      blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE}/blog/${p.slug}`, datePublished: p.publishedAt })) }];
  }
  await write(path, render({ ...page, path, extra, schemas }));
  written.push({ path, lastmod: null });
}

for (const post of posts) {
  const path = `/blog/${post.slug}`;
  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt || pages["/blog"].description;
  const image = post.ogImage || post.coverImage || OG_IMAGE;
  const author = post.authorName && !/^(super\s*admins?|admin|sub\s*admins?)$/i.test(post.authorName.trim()) ? post.authorName : "Flowlio Team";
  await write(path, render({
    path, title, description, image, ogType: "article", lang: "en",
    keywords: Array.isArray(post.tags) ? post.tags.join(", ") : undefined,
    h1: post.title, intro: post.excerpt,
    extra: `<p>${escape(author)}${post.publishedAt ? ` · ${escape(post.publishedAt.slice(0, 10))}` : ""}${post.category ? ` · ${escape(post.category)}` : ""}</p><p><a href="/blog">More articles</a></p>`,
    schemas: [{ "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description,
      image, datePublished: post.publishedAt, author: { "@type": "Organization", name: author },
      publisher: { "@type": "Organization", name: "Flowlio", logo: { "@type": "ImageObject", url: `${SITE}/logo/logo.png` } },
      mainEntityOfPage: `${SITE}${path}` }],
  }));
  written.push({ path, lastmod: post.publishedAt?.slice(0, 10) || null });
}

const priority = (path) => (path === "/" ? "1.0" : path.startsWith("/blog/") ? "0.7" : ["/privacy-policy", "/terms-of-service"].includes(path) ? "0.3" : "0.8");
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${written.map(({ path, lastmod }) => {
  const alternates = Object.entries(pages[path]?.alternates || {})
    .map(([hreflang, href]) => `\n    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${SITE}${href}" />`).join("");
  return `  <url>
    <loc>${SITE}${path}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}
    <priority>${priority(path)}</priority>${alternates}
  </url>`;
}).join("\n")}
</urlset>
`;
await writeFile(join(DIST, "sitemap.xml"), sitemap);
console.log(`prerender-seo: ${written.length} pages written (${posts.length} blog posts) and sitemap.xml.`);
