import type { Request, Response, NextFunction } from "express";
import { verifyToken, type AuthTokenPayload } from "../services/authService.js";
import { AppError } from "../utils/errors.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthTokenPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }
    req.auth = verifyToken(header.slice(7));
    next();
  } catch (err) {
    next(err);
  }
}
