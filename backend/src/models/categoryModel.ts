
import sql from "mssql";
import { getDB } from "../config/database";

export interface Category {
  id: number;
  name: string;
  slug: string;
  createdAt: Date;
}

const createSlug = (value: string): string => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
};

const getUniqueSlug = async (
  value: string,
  excludeId?: number
): Promise<string> => {
  const pool = getDB();
  const baseSlug = createSlug(value) || `category-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const request = pool.request()
      .input("slug", sql.NVarChar(120), candidate);

    let query = `
      SELECT Id
      FROM dbo.Categories
      WHERE Slug = @slug
    `;

    if (excludeId !== undefined) {
      request.input("excludeId", sql.Int, excludeId);
      query += " AND Id <> @excludeId";
    }

    const result = await request.query(query);

    if (result.recordset.length === 0) {
      return candidate;
    }

    counter++;
    candidate = `${baseSlug.slice(0, 110)}-${counter}`;
  }
};

export const getAllCategories = async (): Promise<Category[]> => {
  const pool = getDB();

  const result = await pool.request().query(`
    SELECT
      Id AS id,
      Name AS name,
      Slug AS slug,
      CreatedAt AS createdAt
    FROM dbo.Categories
    ORDER BY Name ASC
  `);

  return result.recordset;
};

export const getCategoryById = async (
  id: number
): Promise<Category | null> => {
  const pool = getDB();

  const result = await pool.request()
    .input("id", sql.Int, id)
    .query(`
      SELECT
        Id AS id,
        Name AS name,
        Slug AS slug,
        CreatedAt AS createdAt
      FROM dbo.Categories
      WHERE Id = @id
    `);

  return result.recordset[0] || null;
};

export const createCategory = async (
  name: string
): Promise<Category> => {
  const pool = getDB();
  const slug = await getUniqueSlug(name);

  const result = await pool.request()
    .input("name", sql.NVarChar(100), name.trim())
    .input("slug", sql.NVarChar(120), slug)
    .query(`
      INSERT INTO dbo.Categories (Name, Slug)
      OUTPUT
        inserted.Id AS id,
        inserted.Name AS name,
        inserted.Slug AS slug,
        inserted.CreatedAt AS createdAt
      VALUES (@name, @slug)
    `);

  return result.recordset[0];
};

export const updateCategory = async (
  id: number,
  name: string
): Promise<Category | null> => {
  const pool = getDB();
  const slug = await getUniqueSlug(name, id);

  const result = await pool.request()
    .input("id", sql.Int, id)
    .input("name", sql.NVarChar(100), name.trim())
    .input("slug", sql.NVarChar(120), slug)
    .query(`
      UPDATE dbo.Categories
      SET Name = @name, Slug = @slug
      OUTPUT
        inserted.Id AS id,
        inserted.Name AS name,
        inserted.Slug AS slug,
        inserted.CreatedAt AS createdAt
      WHERE Id = @id
    `);

  return result.recordset[0] || null;
};

export const deleteCategory = async (
  id: number
): Promise<Category | null> => {
  const pool = getDB();

  const result = await pool.request()
    .input("id", sql.Int, id)
    .query(`
      DELETE FROM dbo.Categories
      OUTPUT
        deleted.Id AS id,
        deleted.Name AS name,
        deleted.Slug AS slug,
        deleted.CreatedAt AS createdAt
      WHERE Id = @id
    `);

  return result.recordset[0] || null;
};
