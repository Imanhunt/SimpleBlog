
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
  imageUrl?: string | null;
  videoUrl?: string | null;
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
  imageUrl: string | null;
  videoUrl: string | null;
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
  p.ImageUrl AS imageUrl,
  p.VideoUrl AS videoUrl,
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

export type PostSortOption = "newest" | "oldest" | "title";

export const getAllPosts = async (
  sort: PostSortOption = "newest"
): Promise<Post[]> => {
  const pool = getDB();

  const orderBy =
    sort === "oldest"
      ? "p.PublishedAt ASC, p.CreatedAt ASC"
      : sort === "title"
        ? "p.Title ASC"
        : "p.PublishedAt DESC, p.CreatedAt DESC";

  const result = await pool.request().query(`
    SELECT ${postFields}
    FROM dbo.Posts p
    LEFT JOIN dbo.Categories c
      ON p.CategoryId = c.Id
    WHERE p.Status = 'PUBLISHED'
    ORDER BY ${orderBy}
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
    .input("imageUrl", sql.NVarChar(500), data.imageUrl ?? null)
    .input("videoUrl", sql.NVarChar(500), data.videoUrl ?? null)
    .input("summary", sql.NVarChar(500), data.summary || "")
    .input("categoryId", sql.Int, data.categoryId ?? null)
    .input("authorId", sql.Int, data.authorId ?? null)
    .input("status", sql.NVarChar(20), status)
    .query(`
        INSERT INTO dbo.Posts
          (Title, Content, Slug, Summary, CategoryId, AuthorId, Status, PublishedAt, ImageUrl, VideoUrl)
        OUTPUT inserted.Id AS id
        VALUES (
          @title,
          @content,
          @slug,
          @summary,
          @categoryId,
          @authorId,
          @status,
          CASE WHEN @status = 'PUBLISHED' THEN SYSDATETIME() ELSE NULL END,
          @imageUrl,
          @videoUrl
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
    .input("imageUrl", sql.NVarChar(500), data.imageUrl ?? null)
    .input("videoUrl", sql.NVarChar(500), data.videoUrl ?? null)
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
        ImageUrl = COALESCE(@imageUrl, ImageUrl),
        VideoUrl = COALESCE(@videoUrl, VideoUrl),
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


export const searchPublishedPosts = async (
  searchTerm: string
): Promise<Post[]> => {
  const pool = getDB();

  const result = await pool.request()
    .input("searchTerm", sql.NVarChar(200), `%${searchTerm}%`)
    .query(`
      SELECT ${postFields}
      FROM dbo.Posts p
      LEFT JOIN dbo.Categories c
        ON p.CategoryId = c.Id
      WHERE
        p.Status = 'PUBLISHED'
        AND (
          p.Title LIKE @searchTerm
          OR p.Content LIKE @searchTerm
          OR p.Summary LIKE @searchTerm
        )
      ORDER BY p.PublishedAt DESC, p.CreatedAt DESC
    `);

  return result.recordset;
};


export interface PaginatedPosts {
  posts: Post[];
  count: number;
}


export const getPaginatedPublishedPosts = async (
  page: number,
  limit: number,
  sort: PostSortOption = "newest",
  searchTerm: string = "",
  categorySlug: string = ""
): Promise<PaginatedPosts> => {
  const pool = getDB();
  const offset = (page - 1) * limit;

  const orderBy =
    sort === "oldest"
      ? "p.PublishedAt ASC, p.CreatedAt ASC"
      : sort === "title"
        ? "p.Title ASC"
        : "p.PublishedAt DESC, p.CreatedAt DESC";

  let whereClause = "p.Status = 'PUBLISHED'";

  if (searchTerm.trim()) {
    whereClause += `
      AND (
        p.Title LIKE @searchTerm
        OR p.Content LIKE @searchTerm
        OR p.Summary LIKE @searchTerm
      )
    `;
  }

  if (categorySlug.trim()) {
    whereClause += `
      AND EXISTS (
        SELECT 1
        FROM dbo.Categories cat
        WHERE cat.Id = p.CategoryId
          AND cat.Slug = @categorySlug
      )
    `;
  }

  // Count query
  const countRequest = pool.request();

  if (searchTerm.trim()) {
    countRequest.input(
      "searchTerm",
      sql.NVarChar(200),
      `%${searchTerm.trim()}%`
    );
  }

  if (categorySlug.trim()) {
    countRequest.input(
      "categorySlug",
      sql.NVarChar(120),
      categorySlug.trim()
    );
  }

  const countResult = await countRequest.query(`
    SELECT COUNT(*) AS count
    FROM dbo.Posts p
    WHERE ${whereClause}
  `);

  // Paginated posts query
  const postsRequest = pool.request()
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit);

  if (searchTerm.trim()) {
    postsRequest.input(
      "searchTerm",
      sql.NVarChar(200),
      `%${searchTerm.trim()}%`
    );
  }

  if (categorySlug.trim()) {
    postsRequest.input(
      "categorySlug",
      sql.NVarChar(120),
      categorySlug.trim()
    );
  }

  const result = await postsRequest.query(`
    SELECT ${postFields}
    FROM dbo.Posts p
    LEFT JOIN dbo.Categories c
      ON p.CategoryId = c.Id
    WHERE ${whereClause}
    ORDER BY ${orderBy}
    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY
  `);

  return {
    posts: result.recordset,
    count: countResult.recordset[0].count
  };
};

