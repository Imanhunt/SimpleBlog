
import express from "express";
import uploadPostMedia from "../middleware/uploadPostMedia";

import {
  getPosts,
  getPostsByCategory,
  getAdminPosts,
  createPost,
  getPostById,
  getAdminPostById,
  deletePost,
  updatePost,
  searchPosts,
  getPaginatedPosts
} from "../controllers/postController";

import {
  authenticate,
  requireEditor
} from "../middleware/authMiddleware";

const router = express.Router();

// Admin routes
router.get(
  "/admin/all",
  authenticate,
  requireEditor,
  getAdminPosts
);

router.get(
  "/admin/:id",
  authenticate,
  requireEditor,
  getAdminPostById
);

// Public routes
router.get("/", getPosts);

router.get(
  "/category/:slug",
  getPostsByCategory
);

router.get("/search", searchPosts);

router.get("/paginated", getPaginatedPosts);

router.get("/:id", getPostById);

// Protected editor routes
// Protected editor routes
router.post(
  "/",
  authenticate,
  requireEditor,
  uploadPostMedia,
  createPost
);

router.put(
  "/:id",
  authenticate,
  requireEditor,
  uploadPostMedia,
  updatePost
);

router.delete(
  "/:id",
  authenticate,
  requireEditor,
  deletePost
);

export default router;
