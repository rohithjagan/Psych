import { Router } from "express";
import { AuthController, SessionController, QuestionController, ResponseController, TraitsController, ProctorController, ReportController, AdminController } from "../controllers/Controllers";
import { authMiddleware } from "../middleware/auth";
import { sessionValidator } from "../middleware/sessionValidator";
import { standardRateLimiter, proctorRateLimiter } from "../middleware/rateLimiter";
import { withSupabase } from "@supabase/server";
import { adaptFetchHandler } from "../middleware/supabase";
import * as jwt from "jsonwebtoken";
import { ENV } from "../config/env";

const router = Router();

// ==========================================
// 1. PUBLIC AUTH ROUTES
// ==========================================
router.post("/auth/signup", standardRateLimiter, AuthController.signup);
router.post("/auth/login", standardRateLimiter, AuthController.login);
// ==========================================
// 10. SUPABASE SDK DEMO / INTEGRATION ROUTE
// ==========================================
if (ENV.SUPABASE_URL) {
  router.get(
    "/todos",
    adaptFetchHandler(
      withSupabase({
        auth: ENV.NODE_ENV === "production" ? "user" : "none"
      }, async (req, ctx) => {
        let userClaims = ctx.userClaims;
        if (ENV.NODE_ENV !== "production" && !userClaims) {
          const authHeader = req.headers.get("authorization");
          if (authHeader && authHeader.startsWith("Bearer ")) {
            const token = authHeader.split(" ")[1];
            try {
              const decoded = jwt.verify(token, ENV.JWT_SECRET) as any;
              userClaims = {
                id: decoded.id || decoded.sub,
                email: decoded.email,
                role: decoded.role || "candidate",
              };
            } catch {
              // Ignore signature errors for mock local test compatibility
            }
          }
        }

        return Response.json({
          message: "Successfully accessed through withSupabase adapter!",
          userClaims,
          authMode: ctx.authMode,
        });
      })
    )
  );
} else {
  router.get("/todos", (req, res) => {
    const authHeader = req.headers.authorization;
    let userClaims = null;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      try {
        const decoded = jwt.verify(token, ENV.JWT_SECRET) as any;
        userClaims = {
          id: decoded.id || decoded.sub,
          email: decoded.email,
          role: decoded.role || "candidate",
        };
      } catch {}
    }
    res.json({
      message: "Successfully accessed through mock local fallback!",
      userClaims,
      authMode: "none",
    });
  });
}

// All routes below require valid JWT tokens
router.use(authMiddleware);

// ==========================================
// 2. AUTHENTICATED USER ROUTES
// ==========================================
router.get("/auth/profile", AuthController.profile);

// ==========================================
// 3. SESSION LOGISTICS
// ==========================================
router.post("/session/start", standardRateLimiter, SessionController.start);
router.post("/session/resume", standardRateLimiter, SessionController.resume);
router.post("/session/end", sessionValidator, SessionController.end);
router.get("/session/:sessionId", sessionValidator, SessionController.getDetails);

// ==========================================
// 4. QUESTIONS DELIVERY
// ==========================================
router.post("/question/next", standardRateLimiter, sessionValidator, QuestionController.next);
router.get("/question/:questionId", QuestionController.getDetails);

// ==========================================
// 5. RESPONSES PROCESSING
// ==========================================
router.post("/response", standardRateLimiter, sessionValidator, ResponseController.submit);
router.get("/response/:sessionId", sessionValidator, ResponseController.getSessionAnswers);

// ==========================================
// 6. BEHAVIORAL TRAITS SCORES
// ==========================================
router.get("/traits/:sessionId", sessionValidator, TraitsController.getTraits);
router.post("/traits/update", TraitsController.update); // Back-office override for testing

// ==========================================
// 7. BEHAVIORAL PROCTORING EVENTS
// ==========================================
router.post("/proctor/event", proctorRateLimiter, sessionValidator, ProctorController.logEvent);
router.get("/proctor/:sessionId", sessionValidator, ProctorController.getEvents);

// ==========================================
// 8. ASSESSMENT REPORTS
// ==========================================
router.get("/report/:sessionId", sessionValidator, ReportController.getReport);
router.post("/report/generate", sessionValidator, ReportController.forceGenerate);
router.get("/interview-questions/:sessionId", sessionValidator, ReportController.getInterviewQuestions);

// ==========================================
// 9. RECRUITER ANALYTICS (ADMIN)
// ==========================================
router.get("/admin/analytics", standardRateLimiter, AdminController.getAnalytics);
router.get("/admin/reports", standardRateLimiter, AdminController.getReports);
router.get("/admin/candidates", standardRateLimiter, AdminController.getCandidates);



export default router;
