import { Request as ExpressRequest, Response as ExpressResponse, NextFunction } from "express";
import { createSupabaseContext } from "@supabase/server";

export interface SupabaseRequest extends ExpressRequest {
  supabase?: any;
  supabaseAdmin?: any;
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * Express middleware that wraps @supabase/server's createSupabaseContext.
 * Binds `req.supabase` (RLS-scoped) and `req.supabaseAdmin` (bypasses RLS) client instances.
 */
export function supabaseSdkMiddleware(authMode: "user" | "publishable" | "secret" | "none" = "user") {
  return async (req: SupabaseRequest, res: ExpressResponse, next: NextFunction) => {
    try {
      // 1. Map Express request attributes to standard Web Request
      const protocol = req.protocol;
      const host = req.get("host") || "localhost";
      const url = `${protocol}://${host}${req.originalUrl}`;
      
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) {
          value.forEach((v) => headers.append(key, v));
        } else if (value) {
          headers.set(key, value);
        }
      }

      const body = ["POST", "PUT", "PATCH"].includes(req.method) && req.body
        ? JSON.stringify(req.body)
        : undefined;

      const webRequest = new Request(url, {
        method: req.method,
        headers,
        body,
      });

      // 2. Instantiate Supabase Context via SDK
      const { data, error } = await createSupabaseContext(webRequest, { auth: authMode });

      if (error || !data) {
        throw error || new Error("Failed to initialize Supabase context.");
      }

      // 3. Attach variables to Express Request context
      req.supabase = data.supabase;
      req.supabaseAdmin = data.supabaseAdmin;

      // Extract user if auth mode evaluates a candidate user identity
      if (authMode === "user" && data.userClaims) {
        req.user = {
          id: data.userClaims.id,
          email: data.userClaims.email || "",
          role: data.userClaims.role || "candidate",
        };
      }

      next();
    } catch (err: any) {
      console.error("[SUPABASE SDK ERROR]", err.message);
      return res.status(401).json({
        error: err.message || "Unauthorized access verified via Supabase SDK.",
      });
    }
  };
}

/**
 * Adapts a standard Web API fetch handler (like the one returned by `withSupabase`)
 * to be used as an Express route handler.
 */
export function adaptFetchHandler(fetchHandler: (req: Request) => Promise<Response>) {
  return async (req: ExpressRequest, res: ExpressResponse) => {
    try {
      const protocol = req.protocol;
      const host = req.get("host") || "localhost";
      const url = `${protocol}://${host}${req.originalUrl}`;
      
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) {
          value.forEach((v) => headers.append(key, v));
        } else if (value) {
          headers.set(key, value);
        }
      }

      const body = ["POST", "PUT", "PATCH"].includes(req.method) && req.body
        ? JSON.stringify(req.body)
        : undefined;

      const webRequest = new Request(url, {
        method: req.method,
        headers,
        body,
      });

      const webResponse = await fetchHandler(webRequest);

      // Set headers on Express response
      res.status(webResponse.status);
      webResponse.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });

      const responseText = await webResponse.text();
      res.send(responseText);
    } catch (err: any) {
      console.error("[EXPRESS ADAPTER ERROR]", err);
      res.status(500).json({ error: err.message || "Internal server error in adapter." });
    }
  };
}
