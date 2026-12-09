
import express from "express";

import {
  getCategories,
  getCategory,
  addCategory,
  editCategory,
  removeCategory
} from "../controllers/categoryController";

import {
  authenticate,
  requireEditor
} from "../middleware/authMiddleware";

const router = express.Router();

// Public
router.get("/", getCategories);
router.get("/:id", getCategory);

// Editor only
router.post("/", authenticate, requireEditor, addCategory);
router.put("/:id", authenticate, requireEditor, editCategory);
router.delete("/:id", authenticate, requireEditor, removeCategory);

export default router;
