import { Link } from "react-router";
import { format } from "date-fns";
import { ArrowRight } from "lucide-react";
import { BlogPost, getAuthorName } from "@/hooks/useBlog";

/** Initial of the author's name in a brand-colored circle. */
export const AuthorMark = ({ name }: { name: string }) => (
  <span className="blog-avatar" aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "F"}</span>
);

interface BlogCardProps {
  post: BlogPost;
  featured?: boolean;
}

export const BlogCard = ({ post, featured = false }: BlogCardProps) => {
  const dateLabel = post.publishedAt ? format(new Date(post.publishedAt), "MMM d, yyyy") : "";
  const author = getAuthorName(post.authorName);

  if (featured) {
    return (
      <article className="blog-featured">
        <Link to={`/blog/${post.slug}`} className="blog-featured-link">
          <div className="blog-featured-copy">
            <p className="blog-kicker">
              <span className="blog-featured-tag">Featured</span>
              {post.category && <span>{post.category}</span>}
            </p>
            <h2>{post.title}</h2>
            {post.excerpt && <p className="blog-featured-excerpt">{post.excerpt}</p>}
            <div className="blog-byline">
              <AuthorMark name={author} />
              <span><strong>{author}</strong>{[dateLabel, post.readingTimeMin ? `${post.readingTimeMin} min read` : ""].filter(Boolean).join(" · ")}</span>
            </div>
            <span className="blog-read">Read the article <ArrowRight size={16} /></span>
          </div>
          <div className="blog-featured-media">
            {post.coverImage ? <img src={post.coverImage} alt="" /> : <span className="blog-cover-empty" />}
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className="blog-card">
      <Link to={`/blog/${post.slug}`} className="blog-card-link">
        <div className="blog-card-media">
          {post.coverImage ? <img src={post.coverImage} alt="" loading="lazy" /> : <span className="blog-cover-empty" />}
        </div>
        <p className="blog-kicker">
          {post.category && <span>{post.category}</span>}
          {post.readingTimeMin ? <span className="blog-kicker-muted">{post.readingTimeMin} min read</span> : null}
        </p>
        <h3>{post.title}</h3>
        {post.excerpt && <p className="blog-card-excerpt">{post.excerpt}</p>}
        <div className="blog-byline small">
          <AuthorMark name={author} />
          <span><strong>{author}</strong>{dateLabel}</span>
        </div>
      </Link>
    </article>
  );
};
