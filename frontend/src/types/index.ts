
export interface Post {
  id: number;
  title: string;
  content: string;
  slug: string;
  summary: string;
  categoryId: number | null;
  categoryName: string | null;
  categorySlug: string | null;
  authorId: number | null;
  status: "PUBLISHED" | "DRAFT";
  imageUrl: string | null;
  videoUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
}

export interface PostsResponse {
  count: number;
  sort: string;
  posts: Post[];
}

export interface Comment {
  id: number;
  postId: number;
  name: string;
  content: string;
  createdAt: string;
  status?: "PENDING" | "APPROVED";
}
