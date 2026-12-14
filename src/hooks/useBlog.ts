import { useQuery } from "@tanstack/react-query";
import { axios } from "@/configs/axios.config";

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export type BlogPostStatus = "draft" | "published" | "archived";

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  coverImage?: string;
  category?: string;
  tags?: string[];
  featured?: boolean;
  status: BlogPostStatus;
  authorName?: string;
  publishedAt?: string;
  updatedAt?: string;
  createdAt?: string;
  viewCount?: number;
  readingTimeMin?: number;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  canonicalUrl?: string;
  ogImage?: string;
  schemaMarkup?: Record<string, any> | string;
  faq?: BlogFaqItem[];
}

// Posts written from the platform's admin account carry its account name, not a person's.
const SYSTEM_AUTHORS = /^(super\s*admins?|admin|sub\s*admins?)$/i;
export const getAuthorName = (authorName?: string): string =>
  authorName && !SYSTEM_AUTHORS.test(authorName.trim()) ? authorName : "Flowlio Team";

export interface BlogCategoryCount {
  category: string;
  count: number;
}

/** Slim shape returned for the "most viewed" sidebar list — top 5 by
 * viewCount, not a full BlogPost (no content/status/excerpt/etc). */
export interface BlogMostViewedPost {
  id: string;
  slug: string;
  title: string;
  coverImage?: string;
  viewCount?: number;
  publishedAt?: string;
  readingTimeMin?: number;
}

export interface BlogListResponse {
  success: boolean;
  data: BlogPost[];
  categories?: BlogCategoryCount[];
  mostViewed?: BlogMostViewedPost[];
  total: number;
  page: number;
  totalPages: number;
}

export interface BlogPostResponse {
  success: boolean;
  data: BlogPost;
  related?: BlogPost[];
}

interface UseBlogPostsParams {
  category?: string;
  page?: number;
  limit?: number;
}

export const useBlogPosts = (params: UseBlogPostsParams = {}) => {
  return useQuery<BlogListResponse>({
    queryKey: ["blog-posts", params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params.category) searchParams.append("category", params.category);
      searchParams.append("page", String(params.page ?? 1));
      searchParams.append("limit", String(params.limit ?? 9));
      const response = await axios.get(`/blog/posts?${searchParams.toString()}`);
      return response.data;
    },
    staleTime: 60 * 1000,
  });
};

export const useBlogPost = (slug: string | undefined) => {
  return useQuery<BlogPostResponse>({
    queryKey: ["blog-post", slug],
    queryFn: async () => {
      const response = await axios.get(`/blog/posts/${slug}`);
      return response.data;
    },
    enabled: !!slug,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
