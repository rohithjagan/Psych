import * as dotenv from "dotenv";
dotenv.config();

export const ENV = {
  PORT: parseInt(process.env.PORT || "4000", 10),
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL: process.env.DATABASE_URL || "",
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || "",
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY || "",
  SUPABASE_JWKS_URL: process.env.SUPABASE_JWKS_URL || "",
  JWT_SECRET: process.env.JWT_SECRET || "super-secret-key-for-local-development",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
  BREVO_API_KEY: process.env.BREVO_API_KEY || "",
  REDIS_URL: process.env.REDIS_URL || "",
};

export const IS_PRODUCTION = ENV.NODE_ENV === "production";
export const IS_TEST = ENV.NODE_ENV === "test";
