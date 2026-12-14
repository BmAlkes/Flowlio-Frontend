import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useParams, useSearchParams } from "react-router";
import { Loader2 } from "lucide-react";
import { Navbar } from "@/components/user section/navbar/navbar";
import { Footer } from "@/components/footer/footer";
import { BlogCard } from "@/components/blog/BlogCard";
import { BlogListSchema } from "@/components/blog/BlogSchema";
import { useBlogPosts } from "@/hooks/useBlog";
import "./blog.css";

const SITE_URL = "https://flowlioapp.com";

export const BlogPage = () => {
  const { category } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get("page") || 1);

  const { data, isLoading } = useBlogPosts({ category, page, limit: 9 });

  useEffect(() => {
    scrollTo(0, 0);
  }, [category, page]);

  const posts = data?.data ?? [];
  const featuredPost = !category && page === 1 ? posts.find((p) => p.featured) : undefined;
  const listPosts = featuredPost ? posts.filter((p) => p.id !== featuredPost.id) : posts;

  const canonicalUrl = category ? `${SITE_URL}/blog/category/${category}` : `${SITE_URL}/blog`;
  const title = category
    ? `${category[0].toUpperCase()}${category.slice(1)} Articles — Flowlio Blog`
    : "Blog Flowlio — Project Management, CRM & Client Workflow Insights";
  const description =
    "Practical guides on project management, client relationships, invoicing and automation — from the team building Flowlio.";

  const handlePageChange = (newPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("page", String(newPage));
      return next;
    });
    scrollTo(0, 0);
  };

  return (
    <div className="blog-page">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      {posts.length > 0 && <BlogListSchema posts={posts} />}

      <Navbar />

      <main className="blog-container blog-index">
        <header className="blog-header">
          <h1>{category ? category : "Guides for running a service agency"}</h1>
          <p>
            How to handle clients, projects and billing as your agency grows.
            Written by the team that builds Flowlio.
          </p>
        </header>

        {data?.categories && data.categories.length > 0 && (
          <nav className="blog-topics" aria-label="Blog topics">
            <Link to="/blog" aria-current={!category ? "page" : undefined}>All articles</Link>
            {data.categories.map(({ category: c, count }) => (
              <Link key={c} to={`/blog/category/${c}`} aria-current={category === c ? "page" : undefined}>
                {c} <span>{count}</span>
              </Link>
            ))}
          </nav>
        )}

        {isLoading ? (
          <div className="blog-state" role="status">
            <Loader2 className="h-7 w-7 animate-spin" aria-label="Loading articles" />
          </div>
        ) : posts.length === 0 ? (
          <div className="blog-state">
            <p>No articles here yet.</p>
            <Link to="/blog">See all articles</Link>
          </div>
        ) : (
          <>
            {featuredPost && <BlogCard post={featuredPost} featured />}

            <div className="blog-list">
              {listPosts.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>

            {data && data.totalPages > 1 && (
              <nav className="blog-pages" aria-label="Pages">
                <button onClick={() => handlePageChange(page - 1)} disabled={page <= 1}>Newer articles</button>
                <span>Page {page} of {data.totalPages}</span>
                <button onClick={() => handlePageChange(page + 1)} disabled={page >= data.totalPages}>Older articles</button>
              </nav>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default BlogPage;
