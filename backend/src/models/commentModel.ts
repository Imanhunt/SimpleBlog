
import sql from "mssql";
import { getDB } from "../config/database";

export type CommentStatus = "PENDING" | "APPROVED";

export interface Comment {
  id: number;
  postId: number;
  name: string;
  email: string;
  content: string;
  status: CommentStatus;
  createdAt: Date;
}

export interface CommentInput {
  postId: number;
  name: string;
  email: string;
  content: string;
}

const adminCommentFields = `
  Id AS id,
  PostId AS postId,
  Name AS name,
  Email AS email,
  Content AS content,
  Status AS status,
  CreatedAt AS createdAt
`;

const publicCommentFields = `
  Id AS id,
  PostId AS postId,
  Name AS name,
  Content AS content,
  CreatedAt AS createdAt
`;

export const getApprovedCommentsByPostId = async (
  postId: number
): Promise<Omit<Comment, "email" | "status">[]> => {
  const pool = getDB();

  const result = await pool.request()
    .input("postId", sql.Int, postId)
    .query(`
      SELECT ${publicCommentFields}
      FROM dbo.Comments
      WHERE PostId = @postId
        AND Status = 'APPROVED'
      ORDER BY CreatedAt DESC
    `);

  return result.recordset;
};

export const getAllComments = async (): Promise<Comment[]> => {
  const pool = getDB();

  const result = await pool.request().query(`
    SELECT ${adminCommentFields}
    FROM dbo.Comments
    ORDER BY CreatedAt DESC
  `);

  return result.recordset;
};

export const createComment = async (
  data: CommentInput
): Promise<Comment | null> => {
  const pool = getDB();

  const result = await pool.request()
    .input("postId", sql.Int, data.postId)
    .input("name", sql.NVarChar(150), data.name)
    .input("email", sql.NVarChar(255), data.email)
    .input("content", sql.NVarChar(2000), data.content)
    .query(`
      INSERT INTO dbo.Comments
        (PostId, Name, Email, Content, Status, CreatedAt)
      OUTPUT
        inserted.Id AS id,
        inserted.PostId AS postId,
        inserted.Name AS name,
        inserted.Email AS email,
        inserted.Content AS content,
        inserted.Status AS status,
        inserted.CreatedAt AS createdAt
      VALUES
        (@postId, @name, @email, @content, 'PENDING', SYSDATETIME())
    `);

  return result.recordset[0] || null;
};

export const approveComment = async (
  id: number
): Promise<Comment | null> => {
  const pool = getDB();

  const result = await pool.request()
    .input("id", sql.Int, id)
    .query(`
      UPDATE dbo.Comments
      SET Status = 'APPROVED'
      OUTPUT
        inserted.Id AS id,
        inserted.PostId AS postId,
        inserted.Name AS name,
        inserted.Email AS email,
        inserted.Content AS content,
        inserted.Status AS status,
        inserted.CreatedAt AS createdAt
      WHERE Id = @id
    `);

  return result.recordset[0] || null;
};

export const deleteComment = async (
  id: number
): Promise<boolean> => {
  const pool = getDB();

  const result = await pool.request()
    .input("id", sql.Int, id)
    .query(`
      DELETE FROM dbo.Comments
      WHERE Id = @id
    `);

  return result.rowsAffected[0] > 0;
};
