
import sql from "mssql";
import { getDB } from "../config/database";

export type PostStatus = "DRAFT" | "PUBLISHED";

export interface PostInput {
  title: string;
  content: string;
  summary?: string;
  categoryId?: number | null;
  authorId?: number | null;
  status?: PostStatus;
}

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
  status: PostStatus;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const postFields = `
  p.Id AS id,
  p.Title AS title,
  p.Content AS content,
  p.Slug AS slug,
  p.Summary AS summary,
  p.CategoryId AS categoryId,
  c.Name AS categoryName,
  c.Slug AS categorySlug,
  p.AuthorId AS authorId,
  p.Status AS status,
  p.PublishedAt AS publishedAt,
  p.CreatedAt AS createdAt,
  p.UpdatedAt AS updatedAt
`;

const createSlug = (value: string): string => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200) || `post-${Date.now()}`;
};

const getUniqueSlug = async (
  value: string,
  excludeId?: number
): Promise<string> => {
  const pool = getDB();
  const baseSlug = createSlug(value);
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const request = pool.request()
      .input("slug", sql.NVarChar(220), candidate);

    let query = `
      SELECT Id
      FROM dbo.Posts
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
    candidate = `${baseSlug}-${counter}`;
  }
};

// Public: published posts only
export const getAllPosts = async (): Promise<Post[]> => {
  const pool = getDB();

  const result = await pool.request().query(`
    SELECT ${postFields}
    FROM dbo.Posts p
    LEFT JOIN dbo.Categories c
      ON p.CategoryId = c.Id
    WHERE p.Status = 'PUBLISHED'
    ORDER BY p.PublishedAt DESC, p.CreatedAt DESC
  `);

  return result.recordset;
};

// Public: published posts by category slug
export const getPublishedPostsByCategorySlug = async (
  categorySlug: string
): Promise<Post[]> => {
  const pool = getDB();

  const result = await pool.request()
    .input("categorySlug", sql.NVarChar(120), categorySlug)
    .query(`
      SELECT ${postFields}
      FROM dbo.Posts p
      INNER JOIN dbo.Categories c
        ON p.CategoryId = c.Id
      WHERE
        p.Status = 'PUBLISHED'
        AND c.Slug = @categorySlug
      ORDER BY p.PublishedAt DESC, p.CreatedAt DESC
    `);

  return result.recordset;
};

// Admin: all posts, including drafts
export const getAllPostsForEditor = async (): Promise<Post[]> => {
  const pool = getDB();

  const result = await pool.request().query(`
    SELECT ${postFields}
    FROM dbo.Posts p
    LEFT JOIN dbo.Categories c
      ON p.CategoryId = c.Id
    ORDER BY p.UpdatedAt DESC
  `);

  return result.recordset;
};

// Create post
export const createNewPost = async (
  data: PostInput
): Promise<Post | null> => {
  const pool = getDB();
  const slug = await getUniqueSlug(data.title);
  const status = data.status || "DRAFT";

  const result = await pool.request()
    .input("title", sql.NVarChar(200), data.title)
    .input("content", sql.NVarChar(sql.MAX), data.content)
    .input("slug", sql.NVarChar(220), slug)
    .input("summary", sql.NVarChar(500), data.summary || "")
    .input("categoryId", sql.Int, data.categoryId ?? null)
    .input("authorId", sql.Int, data.authorId ?? null)
    .input("status", sql.NVarChar(20), status)
    .query(`
      INSERT INTO dbo.Posts
        (Title, Content, Slug, Summary, CategoryId, AuthorId, Status, PublishedAt)
      OUTPUT inserted.Id AS id
      VALUES (
        @title,
        @content,
        @slug,
        @summary,
        @categoryId,
        @authorId,
        @status,
        CASE WHEN @status = 'PUBLISHED' THEN SYSDATETIME() ELSE NULL END
      )
    `);

  const insertedId = result.recordset[0]?.id;

  if (!insertedId) {
    return null;
  }

  return findPostById(insertedId);
};

// Find a published post by ID or slug
export const findPublishedPost = async (
  identifier: string | number
): Promise<Post | null> => {
  const pool = getDB();
  const request = pool.request();

  let condition: string;

  if (typeof identifier === "number") {
    request.input("id", sql.Int, identifier);
    condition = "p.Id = @id";
  } else {
    request.input("slug", sql.NVarChar(220), identifier);
    condition = "p.Slug = @slug";
  }

  const result = await request.query(`
    SELECT ${postFields}
    FROM dbo.Posts p
    LEFT JOIN dbo.Categories c
      ON p.CategoryId = c.Id
    WHERE ${condition}
      AND p.Status = 'PUBLISHED'
  `);

  return result.recordset[0] || null;
};

// Find any post by ID (admin)
export const findPostById = async (
  id: number
): Promise<Post | null> => {
  const pool = getDB();

  const result = await pool.request()
    .input("id", sql.Int, id)
    .query(`
      SELECT ${postFields}
      FROM dbo.Posts p
      LEFT JOIN dbo.Categories c
        ON p.CategoryId = c.Id
      WHERE p.Id = @id
    `);

  return result.recordset[0] || null;
};

// Update post
export const updatePostById = async (
  id: number,
  data: PostInput
): Promise<Post | null> => {
  const pool = getDB();
  const slug = await getUniqueSlug(data.title, id);
  const status = data.status || "DRAFT";

  const result = await pool.request()
    .input("id", sql.Int, id)
    .input("title", sql.NVarChar(200), data.title)
    .input("content", sql.NVarChar(sql.MAX), data.content)
    .input("slug", sql.NVarChar(220), slug)
    .input("summary", sql.NVarChar(500), data.summary || "")
    .input("categoryId", sql.Int, data.categoryId ?? null)
    .input("authorId", sql.Int, data.authorId ?? null)
    .input("status", sql.NVarChar(20), status)
    .query(`
      UPDATE dbo.Posts
      SET
        Title = @title,
        Content = @content,
        Slug = @slug,
        Summary = @summary,
        CategoryId = @categoryId,
        AuthorId = @authorId,
        Status = @status,
        PublishedAt = CASE
          WHEN @status = 'PUBLISHED' AND PublishedAt IS NULL
            THEN SYSDATETIME()
          WHEN @status = 'DRAFT'
            THEN NULL
          ELSE PublishedAt
        END,
        UpdatedAt = SYSDATETIME()
      OUTPUT inserted.Id AS id
      WHERE Id = @id
    `);

  const updatedId = result.recordset[0]?.id;

  if (!updatedId) {
    return null;
  }

  return findPostById(updatedId);
};

// Delete post
export const deletePostById = async (
  id: number
): Promise<Post | null> => {
  const pool = getDB();

  const existingPost = await findPostById(id);

  if (!existingPost) {
    return null;
  }

  const result = await pool.request()
    .input("id", sql.Int, id)
    .query(`
      DELETE FROM dbo.Posts
      OUTPUT deleted.Id AS id
      WHERE Id = @id
    `);

  if (result.recordset.length === 0) {
    return null;
  }

  return existingPost;
};
