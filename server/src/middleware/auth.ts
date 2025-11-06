import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request {
  userId?: string;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers["authorization"] || "";
  const parts = header.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") return res.status(401).json({ error: "Unauthorized" });
  const token = parts[1]!;
  const secretEnv = process.env.JWT_SECRET;
  if (!secretEnv) {
    return res.status(500).json({ error: "JWT secret not configured" });
  }
  const secret: jwt.Secret = secretEnv;
  try {
    const decoded = jwt.verify(token, secret) as jwt.JwtPayload | string;
    const userId = typeof decoded === "string" ? undefined : (decoded as jwt.JwtPayload)["userId"];
    if (!userId || typeof userId !== "string") {
      return res.status(401).json({ error: "Unauthorized" });
    }
    req.userId = userId;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}
