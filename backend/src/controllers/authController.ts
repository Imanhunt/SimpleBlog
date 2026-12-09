
import { Request, Response } from "express";
import sql from "mssql";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getDB } from "../config/database";

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const db = getDB();

    const result = await db.request()
      .input("email", sql.NVarChar(255), email.trim().toLowerCase())
      .query(`
        SELECT Id, Name, Email, PasswordHash, Role
        FROM dbo.Users
        WHERE Email = @email
      `);

    const user = result.recordset[0];

    if (!user || !(await bcrypt.compare(password, user.PasswordHash))) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    if (user.Role !== "EDITOR") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      {
        id: user.Id,
        email: user.Email,
        role: user.Role
      },
      secret,
      { expiresIn: "8h" }
    );

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user.Id,
        name: user.Name,
        email: user.Email,
        role: user.Role
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed"
    });
  }
};

export const getCurrentUser = (req: Request, res: Response) => {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      message: "Authentication is not configured"
    });
  }

  try {
    const decoded = jwt.verify(
      header.slice(7),
      secret
    ) as {
      id: number;
      email: string;
      role: string;
    };

    return res.json({
      user: decoded
    });

  } catch {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};
