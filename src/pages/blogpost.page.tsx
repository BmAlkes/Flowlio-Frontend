import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useParams } from "react-router";
import { format } from "date-fns";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Navbar } from "@/components/user section/navbar/navbar";
import { Footer } from "@/components/footer/footer";
import { AuthorMark, BlogCard } from "@/components/blog/BlogCard";
import { BlogCta } from "@/components/blog/BlogCta";
import { BlogFaqSection } from "@/components/blog/BlogFaqSection";
import { BlogShareButtons } from "@/components/blog/BlogShareButtons";
import { BlogPostSchema } from "@/components/blog/BlogSchema";
import { useBlogPost, getAuthorName } from "@/hooks/useBlog";
import { sanitizeHTML } from "@/utils/sanitize";
import "./blog.css";

const SITE_URL = "https://flowlioapp.com";

/** The address when it is an http(s) page on another site; undefined for anything else. */
function externalUrl(value?: string | null) {
  if (!value || !URL.canParse(value)) return undefined;
  const { protocol, hostname } = new URL(value);
  const ownSite = hostname === "flowlioapp.com" || hostname.endsWith(".flowlioapp.com");
  return /^https?:$/.test(protocol) && !ownSite ? value : undefined;
}

export const BlogPostPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError } = useBlogPost(slug);
  const post = data?.data;

  useEffect(() => {
    scrollTo(0, 0);
  }, [slug]);

  if (isLoading) {
    return (
      <>
        <Navbar />
        <div className="flex justify-center py-32">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
        <Footer />
      </>
    );
  }

  if (isError || !post) {
    return (
      <>
        <Navbar />
        <div className="text-center py-32">
          <h1 className="text-2xl font-bold text-foreground">Post not found</h1>
          <Link to="/blog" className="text-[#0f6f8a] font-medium mt-3 inline-block underline underline-offset-4">
            Back to blog
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  const url = `${SITE_URL}/blog/${post.slug}`;
  // A custom canonical is only for posts first published on another site. On this site the post's own
  // address is the right one: a canonical to a page that does not exist keeps the post out of Google.
  const canonical = externalUrl(post.canonicalUrl) ?? url;
  const pageTitle = post.metaTitle || post.title;
  const pageDescription = post.metaDescription || post.excerpt || "";
  const ogImage = post.ogImage || post.coverImage;
  const dateLabel = post.publishedAt ? format(new Date(post.publishedAt), "MMMM d, yyyy") : "";
  const author = getAuthorName(post.authorName);

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        {post.metaKeywords && <meta name="keywords" content={post.metaKeywords} />}
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        {ogImage && <meta property="og:image" content={ogImage} />}
        <meta property="og:url" content={url} />
        <meta property="og:type" content="article" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
        {ogImage && <meta name="twitter:image" content={ogImage} />}
      </Helmet>

      <BlogPostSchema post={post} />

      <Navbar />

      <main className="blog-page blog-post">
        <header className="blog-post-hero">
          <div className="blog-w blog-post-head">
            <nav className="blog-crumbs" aria-label="Breadcrumb">
              <Link to="/blog"><ArrowLeft size={15} /> Blog</Link>
              {post.category && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link to={`/blog/category/${post.category}`}>{post.category}</Link>
                </>
              )}
            </nav>
            <h1>{post.title}</h1>
            {post.excerpt && <p className="blog-post-lede">{post.excerpt}</p>}
            <div className="blog-byline center">
              <AuthorMark name={author} />
              <span>
                <strong>{author}</strong>
                {[dateLabel, post.readingTimeMin ? `${post.readingTimeMin} min read` : ""].filter(Boolean).join(" · ")}
              </span>
            </div>
          </div>
        </header>

        {post.coverImage && (
          <div className="blog-w">
            <img className="blog-post-cover" src={post.coverImage} alt="" />
          </div>
        )}

        <article className="blog-post-body">
          <div
            className="blog-prose"
            dangerouslySetInnerHTML={{ __html: sanitizeHTML(post.content) }}
          />

          <div className="blog-post-share">
            <BlogShareButtons url={url} title={post.title} />
          </div>

          <BlogFaqSection faq={post.faq || []} />
        </article>

        <div className="blog-w">
          {data?.related && data.related.length > 0 && (
            <section className="blog-related" aria-labelledby="related-heading">
              <h2 id="related-heading" className="blog-section-title">Keep reading</h2>
              <div className="blog-grid">
                {data.related.slice(0, 3).map((related) => (
                  <BlogCard key={related.id} post={related} />
                ))}
              </div>
            </section>
          )}
          <BlogCta />
        </div>
      </main>

      <Footer />
    </>
  );
};

export default BlogPostPage;
