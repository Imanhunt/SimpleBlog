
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
  PostStatus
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
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const posts = await getAllPosts();
    res.json(posts);
  } catch (error) {
    console.error("Get posts error:", error);
    res.status(500).json({ message: "Failed to get posts" });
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
