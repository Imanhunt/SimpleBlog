
import sql from "mssql";
import bcrypt from "bcryptjs";
import { getDB } from "./database";

export const bootstrapAdmin = async (): Promise<void> => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "Admin";

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be defined in .env");
  }

  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters long");
  }

  const pool = getDB();

  const result = await pool
    .request()
    .input("email", sql.NVarChar(255), email)
    .query(`
      SELECT Id
      FROM dbo.Users
      WHERE Email = @email
    `);

  if (result.recordset.length > 0) {
    console.log("Admin account already exists.");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await pool
    .request()
    .input("name", sql.NVarChar(100), name)
    .input("email", sql.NVarChar(255), email)
    .input("passwordHash", sql.NVarChar(255), passwordHash)
    .query(`
      INSERT INTO dbo.Users (Name, Email, PasswordHash, Role)
      VALUES (@name, @email, @passwordHash, 'EDITOR')
    `);

  console.log("Initial admin account created successfully.");
};
