import express from "express";
import cors from "cors";
import helmet from "helmet";
import { ENV } from "./config/env";
import { requestLogger } from "./middleware/logger";
import { errorHandler } from "./middleware/errorHandler";
import router from "./routes";

const app = express();

// 1. Security Headers & CORS
app.use(helmet());
app.use(
  cors({
    origin: "*", // Adjust origins in production as needed
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-mock-user-id", "x-mock-user-email"],
  })
);

// 2. Request Parsing & Morgan Request Logger
app.use(express.json());
app.use(requestLogger);

// 3. Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({ status: "healthy", timestamp: new Date() });
});

app.get("/", (req, res) => {
  res.status(200).send("AdaptAssess Adaptive Psychometric Engine Backend - Operational.");
});

// 4. API routes mounting
app.use("/api/v1", router);

// 5. Global Error Handler (Must be registered last)
app.use(errorHandler);

// Start server (only if not running in test or simulation mode)
const isSimulationMode = process.argv.some((arg) => arg.includes("simulate"));
if (process.env.NODE_ENV !== "test" && !isSimulationMode) {
  const PORT = ENV.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 AdaptAssess Server running at http://localhost:${PORT}`);
    console.log(`⚡ Mode: ${ENV.NODE_ENV}`);
    console.log(`=======================================================`);
  });
}

export default app;
