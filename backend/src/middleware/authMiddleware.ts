
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: "EDITOR";
  };
}

interface TokenPayload {
  id: number;
  email: string;
  role: "EDITOR";
}

const isValidTokenPayload = (
  payload: unknown
): payload is TokenPayload => {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const data = payload as Record<string, unknown>;

  return (
    Number.isInteger(data.id) &&
    Number(data.id) > 0 &&
    typeof data.email === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) &&
    data.role === "EDITOR"
  );
};

export const authenticate = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  const token = header.slice(7).trim();

  if (!token || token.split(".").length !== 3) {
    return res.status(401).json({
      message: "Invalid token format"
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error("JWT_SECRET is not configured");

    return res.status(500).json({
      message: "Server authentication is not configured"
    });
  }

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"]
    });

    if (!isValidTokenPayload(decoded)) {
      return res.status(401).json({
        message: "Invalid token payload"
      });
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role
    };

    return next();

  } catch {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};

export const requireEditor = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user || req.user.role !== "EDITOR") {
    return res.status(403).json({
      message: "Editor access required"
    });
  }

  return next();
};
