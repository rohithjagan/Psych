import { Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";
import { ENV } from "../config/env";
import { Request } from "express";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // 1. Allow health endpoints or explicit public auth endpoints without validation
  if (
    req.path.startsWith("/api/auth/login") ||
    req.path.startsWith("/api/auth/signup") ||
    req.path === "/health" ||
    req.path === "/"
  ) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    // In local development or test mode, if token is "mock-candidate-token" or similar, allow it
    if (ENV.NODE_ENV !== "production" && req.headers["x-mock-user-id"]) {
      req.user = {
        id: String(req.headers["x-mock-user-id"]),
        email: String(req.headers["x-mock-user-email"] || "mock@adaptassess.com"),
        role: String(req.headers["x-mock-user-role"] || "candidate"),
      };
      return next();
    }
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as { id: string; email: string; role: string };
    req.user = decoded;
    next();
  } catch (err: any) {
    // Developer helper bypass for testing when not production
    if (ENV.NODE_ENV !== "production" && (token === "mock-token" || token.startsWith("mock-"))) {
      const isRecruiter = token.includes("recruiter");
      req.user = {
        id: isRecruiter ? "00000000-0000-0000-0000-000000000002" : "00000000-0000-0000-0000-000000000001",
        email: isRecruiter ? "mock-recruiter@adaptassess.com" : "mock-candidate@adaptassess.com",
        role: isRecruiter ? "recruiter" : "candidate",
      };
      return next();
    }
    return res.status(401).json({ error: "Invalid or expired token." });
  }
}
