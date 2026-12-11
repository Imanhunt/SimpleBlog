
import { Request, Response } from "express";

import {
  getApprovedCommentsByPostId,
  getAllComments,
  createComment,
  approveComment,
  deleteComment
} from "../models/commentModel";

import { findPublishedPost } from "../models/postModel";

const isValidBody = (
  body: unknown
): body is Record<string, unknown> => {
  return (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body)
  );
};

export const getPostComments = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const postId = Number(req.params.postId);

    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ message: "Invalid post ID" });
      return;
    }

    const post = await findPublishedPost(postId);

    if (!post) {
      res.status(404).json({ message: "Post not found" });
      return;
    }

    const comments = await getApprovedCommentsByPostId(postId);

    res.status(200).json(comments);
  } catch (error) {
    console.error("Get post comments error:", error);
    res.status(500).json({ message: "Failed to get comments" });
  }
};

export const submitComment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!isValidBody(req.body)) {
      res.status(400).json({ message: "Invalid request body" });
      return;
    }

    const postId = Number(req.body.postId);
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
    const content = typeof req.body.content === "string" ? req.body.content.trim() : "";

    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ message: "Invalid post ID" });
      return;
    }

    if (!name || name.length > 150) {
      res.status(400).json({
        message: "Name is required (max 150 characters)"
      });
      return;
    }

    if (
      !email ||
      email.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      res.status(400).json({ message: "A valid email is required" });
      return;
    }

    if (!content || content.length > 2000) {
      res.status(400).json({
        message: "Comment is required (max 2000 characters)"
      });
      return;
    }

    const post = await findPublishedPost(postId);

    if (!post) {
      res.status(404).json({ message: "Post not found" });
      return;
    }

    const comment = await createComment({
      postId,
      name,
      email,
      content
    });

    if (!comment) {
      res.status(500).json({ message: "Failed to submit comment" });
      return;
    }

    res.status(201).json({
      message: "Comment submitted and waiting for approval",
      comment: {
        id: comment.id,
        postId: comment.postId,
        name: comment.name,
        content: comment.content,
        status: comment.status,
        createdAt: comment.createdAt
      }
    });
  } catch (error) {
    console.error("Submit comment error:", error);
    res.status(500).json({ message: "Failed to submit comment" });
  }
};

export const getAdminComments = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const comments = await getAllComments();
    res.status(200).json(comments);
  } catch (error) {
    console.error("Get admin comments error:", error);
    res.status(500).json({ message: "Failed to get comments" });
  }
};

export const approveCommentById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "Invalid comment ID" });
      return;
    }

    const comment = await approveComment(id);

    if (!comment) {
      res.status(404).json({ message: "Comment not found" });
      return;
    }

    res.status(200).json({
      message: "Comment approved successfully",
      comment
    });
  } catch (error) {
    console.error("Approve comment error:", error);
    res.status(500).json({ message: "Failed to approve comment" });
  }
};

export const deleteCommentById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "Invalid comment ID" });
      return;
    }

    const deleted = await deleteComment(id);

    if (!deleted) {
      res.status(404).json({ message: "Comment not found" });
      return;
    }

    res.status(200).json({
      message: "Comment deleted successfully"
    });
  } catch (error) {
    console.error("Delete comment error:", error);
    res.status(500).json({ message: "Failed to delete comment" });
  }
};
