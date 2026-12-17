
import { Request, Response } from "express";
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
} from "../models/categoryModel";

const isValidBody = (body: unknown): body is Record<string, unknown> => {
  return (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body)
  );
};

const getSqlErrorNumber = (error: unknown): number | undefined => {
  if (
    typeof error === "object" &&
    error !== null &&
    "number" in error &&
    typeof error.number === "number"
  ) {
    return error.number;
  }

  return undefined;
};

const isValidCategoryName = (name: unknown): name is string => {
  return (
    typeof name === "string" &&
    name.trim().length > 0 &&
    name.trim().length <= 100
  );
};

export const getCategories = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const categories = await getAllCategories();
    res.json(categories);
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({
      message: "Failed to get categories"
    });
  }
};

export const getCategory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        message: "Invalid category ID"
      });
      return;
    }

    const category = await getCategoryById(id);

    if (!category) {
      res.status(404).json({
        message: "Category not found"
      });
      return;
    }

    res.json(category);
  } catch (error) {
    console.error("Get category error:", error);
    res.status(500).json({
      message: "Failed to get category"
    });
  }
};

export const addCategory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!isValidBody(req.body)) {
      res.status(400).json({
        message: "Invalid request body"
      });
      return;
    }

    const { name } = req.body;

    if (!isValidCategoryName(name)) {
      res.status(400).json({
        message: "Category name is required and must be at most 100 characters"
      });
      return;
    }

    const category = await createCategory(name.trim());

    res.status(201).json({
      message: "Category created successfully",
      category
    });
  } catch (error) {
    console.error("Create category error:", error);

    const errorNumber = getSqlErrorNumber(error);

    if (errorNumber === 2601 || errorNumber === 2627) {
      res.status(409).json({
        message: "A category with this slug already exists"
      });
      return;
    }

    res.status(500).json({
      message: "Failed to create category"
    });
  }
};

export const editCategory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        message: "Invalid category ID"
      });
      return;
    }

    if (!isValidBody(req.body)) {
      res.status(400).json({
        message: "Invalid request body"
      });
      return;
    }

    const { name } = req.body;

    if (!isValidCategoryName(name)) {
      res.status(400).json({
        message: "Category name is required and must be at most 100 characters"
      });
      return;
    }

    const category = await updateCategory(id, name.trim());

    if (!category) {
      res.status(404).json({
        message: "Category not found"
      });
      return;
    }

    res.json({
      message: "Category updated successfully",
      category
    });
  } catch (error) {
    console.error("Update category error:", error);

    const errorNumber = getSqlErrorNumber(error);

    if (errorNumber === 2601 || errorNumber === 2627) {
      res.status(409).json({
        message: "A category with this slug already exists"
      });
      return;
    }

    res.status(500).json({
      message: "Failed to update category"
    });
  }
};

export const removeCategory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        message: "Invalid category ID"
      });
      return;
    }

    const category = await deleteCategory(id);

    if (!category) {
      res.status(404).json({
        message: "Category not found"
      });
      return;
    }

    res.json({
      message: "Category deleted successfully",
      category
    });
  } catch (error) {
    console.error("Delete category error:", error);

    if (getSqlErrorNumber(error) === 547) {
      res.status(409).json({
        message: "Category cannot be deleted because it contains posts"
      });
      return;
    }

    res.status(500).json({
      message: "Failed to delete category"
    });
  }
};
