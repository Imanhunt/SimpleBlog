
import express from "express";

import {
  getPostComments,
  submitComment,
  getAdminComments,
  approveCommentById,
  deleteCommentById
} from "../controllers/commentController";

import {
  authenticate,
  requireEditor
} from "../middleware/authMiddleware";

const router = express.Router();

// Public routes
router.get("/post/:postId", getPostComments);
router.post("/", submitComment);

// Admin routes
router.get(
  "/admin/all",
  authenticate,
  requireEditor,
  getAdminComments
);

router.patch(
  "/admin/:id/approve",
  authenticate,
  requireEditor,
  approveCommentById
);

router.delete(
  "/admin/:id",
  authenticate,
  requireEditor,
  deleteCommentById
);

export default router;
