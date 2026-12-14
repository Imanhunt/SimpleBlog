
import { Request, Response } from "express";
import {
  getAllPosts,
  getAllPostsForEditor,
  getPublishedPostsByCategorySlug,
  createNewPost,
  findPublishedPost,
  findPostById,
  deletePostById,
  updatePostById,
  PostInput,
  PostStatus,
  searchPublishedPosts,
  getPaginatedPublishedPosts,
  PostSortOption
} from "../models/postModel";

type AuthenticatedRequest = Request & {
  user?: {
    id: number;
    email: string;
    role: string;
  };
};

// Public: get published posts

export const getPosts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const allowedSortOptions = ["newest", "oldest", "title"];

    const requestedSort =
      typeof req.query.sort === "string"
        ? req.query.sort
        : "newest";

    if (!allowedSortOptions.includes(requestedSort)) {
      res.status(400).json({
        message: "Invalid sort option",
        allowedOptions: allowedSortOptions
      });
      return;
    }

    const posts = await getAllPosts(requestedSort as PostSortOption);

    res.status(200).json({
      count: posts.length,
      sort: requestedSort,
      posts
    });
  } catch (error) {
    console.error("Get posts error:", error);

    res.status(500).json({
      message: "Failed to get posts"
    });
  }
};


// Public: get published posts by category
export const getPostsByCategory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const slug = String(req.params.slug);

    if (!slug.trim()) {
      res.status(400).json({ message: "Invalid category slug" });
      return;
    }

    const posts = await getPublishedPostsByCategorySlug(slug);
    res.json(posts);
  } catch (error) {
    console.error("Get posts by category error:", error);
    res.status(500).json({
      message: "Failed to get posts by category"
    });
  }
};

// Admin: get all posts
export const getAdminPosts = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const posts = await getAllPostsForEditor();
    res.json(posts);
  } catch (error) {
    console.error("Get admin posts error:", error);
    res.status(500).json({ message: "Failed to get posts" });
  }
};

// Create post
export const createPost = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      title,
      content,
      summary,
      categoryId,
      status
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 200 ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      res.status(400).json({
        message: "A valid title and content are required"
      });
      return;
    }

    if (
      summary !== undefined &&
      (typeof summary !== "string" || summary.length > 500)
    ) {
      res.status(400).json({
        message: "Summary must be at most 500 characters"
      });
      return;
    }

    if (
      status !== undefined &&
      !["DRAFT", "PUBLISHED"].includes(status)
    ) {
      res.status(400).json({ message: "Invalid post status" });
      return;
    }

    if (
      categoryId !== undefined &&
      categoryId !== null &&
      (!Number.isInteger(Number(categoryId)) || Number(categoryId) <= 0)
    ) {
      res.status(400).json({ message: "Invalid category ID" });
      return;
    }

    const data: PostInput = {
      title: title.trim(),
      content,
      summary: summary?.trim() || "",
      categoryId:
        categoryId === null || categoryId === undefined
          ? null
          : Number(categoryId),
      authorId: req.user?.id ?? null,
      status: (status || "DRAFT") as PostStatus
    };

    const post = await createNewPost(data);

    if (!post) {
      res.status(500).json({ message: "Failed to create post" });
      return;
    }

    res.status(201).json({
      message: "Post created successfully",
      post
    });
  } catch (error) {
    console.error("Create post error:", error);
    res.status(500).json({ message: "Failed to create post" });
  }
};

// Public: get published post by ID or slug
export const getPostById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const identifier = String(req.params.id);

    const postIdentifier: number | string = /^\d+$/.test(identifier)
      ? Number(identifier)
      : identifier;

    const post = await findPublishedPost(postIdentifier);

    if (!post) {
      res.status(404).json({ message: "Post not found" });
      return;
    }

    res.json(post);
  } catch (error) {
    console.error("Get post error:", error);
    res.status(500).json({ message: "Failed to get post" });
  }
};

// Admin: get post by ID, including drafts
export const getAdminPostById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "Invalid post ID" });
      return;
    }

    const post = await findPostById(id);

    if (!post) {
      res.status(404).json({ message: "Post not found" });
      return;
    }

    res.json(post);
  } catch (error) {
    console.error("Get admin post error:", error);
    res.status(500).json({ message: "Failed to get post" });
  }
};

// Update post
export const updatePost = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    const {
      title,
      content,
      summary,
      categoryId,
      status
    } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "Invalid post ID" });
      return;
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 200 ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      res.status(400).json({
        message: "A valid title and content are required"
      });
      return;
    }

    if (
      summary !== undefined &&
      (typeof summary !== "string" || summary.length > 500)
    ) {
      res.status(400).json({
        message: "Summary must be at most 500 characters"
      });
      return;
    }

    if (
      status !== undefined &&
      !["DRAFT", "PUBLISHED"].includes(status)
    ) {
      res.status(400).json({ message: "Invalid post status" });
      return;
    }

    if (
      categoryId !== undefined &&
      categoryId !== null &&
      (!Number.isInteger(Number(categoryId)) || Number(categoryId) <= 0)
    ) {
      res.status(400).json({ message: "Invalid category ID" });
      return;
    }

    const existingPost = await findPostById(id);

    if (!existingPost) {
      res.status(404).json({ message: "Post not found" });
      return;
    }

    const data: PostInput = {
      title: title.trim(),
      content,
      summary:
        summary === undefined
          ? existingPost.summary
          : summary.trim(),
      categoryId:
        categoryId === undefined
          ? existingPost.categoryId
          : categoryId === null
            ? null
            : Number(categoryId),
      authorId: existingPost.authorId ?? req.user?.id ?? null,
      status: (status || existingPost.status) as PostStatus
    };

    const post = await updatePostById(id, data);

    if (!post) {
      res.status(404).json({ message: "Post not found" });
      return;
    }

    res.json({
      message: "Post updated successfully",
      post
    });
  } catch (error) {
    console.error("Update post error:", error);
    res.status(500).json({ message: "Failed to update post" });
  }
};

// Delete post
export const deletePost = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "Invalid post ID" });
      return;
    }

    const post = await deletePostById(id);

    if (!post) {
      res.status(404).json({ message: "Post not found" });
      return;
    }

    res.json({
      message: "Post deleted successfully",
      post
    });
  } catch (error) {
    console.error("Delete post error:", error);
    res.status(500).json({
      message: "Failed to delete post. It may have related comments."
    });
  }
};


export const searchPosts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const query =
      typeof req.query.q === "string"
        ? req.query.q.trim()
        : "";

    if (!query) {
      res.status(400).json({
        message: "Search query is required"
      });
      return;
    }

    if (query.length > 200) {
      res.status(400).json({
        message: "Search query must not exceed 200 characters"
      });
      return;
    }

    const posts = await searchPublishedPosts(query);

    res.status(200).json({
      count: posts.length,
      posts
    });
  } catch (error) {
    console.error("Search posts error:", error);

    res.status(500).json({
      message: "Failed to search posts"
    });
  }
};


export const getPaginatedPosts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const allowedSortOptions: PostSortOption[] = [
      "newest",
      "oldest",
      "title"
    ];

    const categorySlug =
      typeof req.query.category === "string"
      ? req.query.category.trim()
      : "";

    const requestedSort =
      typeof req.query.sort === "string"
        ? req.query.sort
        : "newest";

    if (!allowedSortOptions.includes(requestedSort as PostSortOption)) {
      res.status(400).json({
        message: "Invalid sort option",
        allowedOptions: allowedSortOptions
      });
      return;
    }

    const sort = requestedSort as PostSortOption;

    const searchTerm =
      typeof req.query.q === "string"
        ? req.query.q.trim()
        : "";

    if (searchTerm.length > 200) {
      res.status(400).json({
        message: "Search query must not exceed 200 characters"
      });
      return;
    }

    const result = await getPaginatedPublishedPosts(
      page,
      limit,
      sort,
      searchTerm,
      categorySlug
    );

    res.status(200).json({
      count: result.count,
      page,
      limit,
      totalPages: Math.ceil(result.count / limit),
      sort,
      search: searchTerm,
      posts: result.posts
    });
  } catch (error) {
    console.error("Get paginated posts error:", error);

    res.status(500).json({
      message: "Failed to get paginated posts"
    });
  }
};


