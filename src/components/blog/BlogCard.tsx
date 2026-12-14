import { Link } from "react-router";
import { format } from "date-fns";
import { BlogPost, getAuthorName } from "@/hooks/useBlog";

// The bar shows how long a read is next to the others: 20 minutes fills it.
export const ReadingLength = ({ minutes }: { minutes?: number | null }) => {
  if (!minutes) return null;
  return (
    <span className="blog-length">
      <span className="blog-length-bar" aria-hidden="true">
        <span style={{ width: `${Math.min(minutes / 20, 1) * 100}%` }} />
      </span>
      {minutes} min read
    </span>
  );
};

interface BlogCardProps {
  post: BlogPost;
  featured?: boolean;
}

export const BlogCard = ({ post, featured = false }: BlogCardProps) => {
  const dateLabel = post.publishedAt ? format(new Date(post.publishedAt), "MMM d, yyyy") : "";
  const Heading = featured ? "h2" : "h3";

  return (
    <article className={featured ? "blog-item is-featured" : "blog-item"}>
      <Link to={`/blog/${post.slug}`} className="blog-item-link">
        {post.coverImage && (
          <img className="blog-item-cover" src={post.coverImage} alt="" loading={featured ? "eager" : "lazy"} />
        )}
        <div className="blog-item-body">
          <p className="blog-item-meta">
            {post.category && <span className="blog-item-category">{post.category}</span>}
            {dateLabel && <time dateTime={post.publishedAt ?? undefined}>{dateLabel}</time>}
          </p>
          <Heading className="blog-item-title">{post.title}</Heading>
          {post.excerpt && <p className="blog-item-excerpt">{post.excerpt}</p>}
          <p className="blog-item-footer">
            <span>{getAuthorName(post.authorName)}</span>
            <ReadingLength minutes={post.readingTimeMin} />
          </p>
        </div>
      </Link>
    </article>
  );
};
