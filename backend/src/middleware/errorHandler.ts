import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { ENV } from "../config/env";

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // If headers already sent, pass to default handler
  if (res.headersSent) {
    return next(err);
  }

  console.error("[ERROR HANDLER] Caught error:", err);

  // 1. Zod Validation Errors
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validation failed",
      details: err.errors.map((e) => ({
        path: e.path.join("."),
        message: e.message,
      })),
    });
  }

  // 2. Custom App Errors (if defined)
  const status = err.status || 500;
  const message = err.message || "An unexpected error occurred.";

  res.status(status).json({
    error: message,
    ...(ENV.NODE_ENV !== "production" ? { stack: err.stack, details: err } : {}),
  });
}
