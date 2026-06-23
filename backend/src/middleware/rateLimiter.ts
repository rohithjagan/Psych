import rateLimit from "express-rate-limit";

// Standard rate limiter for main API routes
export const standardRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 150, // Limit each IP to 150 requests per window
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    error: "Too many requests from this client, please try again after 15 minutes.",
  },
});

// Relaxed rate limiter specifically for proctor events to accommodate rapid event bursts
export const proctorRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 1000, // Allow up to 1000 events (e.g., fast look-aways/tab switches)
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Proctor event rate limit exceeded. Please ensure client-side event buffering is active.",
  },
});
