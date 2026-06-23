process.env.NODE_ENV = "test";
import app from "../app";
import { Server } from "http";
import { SEED_TEMPLATES } from "../services/InMemoryStore";

const PORT = 4050;
let server: Server;
let jwtToken = "";
let sessionId = "";
let currentQuestionId = "";

/**
 * Utility to make HTTP calls to our running server
 */
async function apiCall(method: "GET" | "POST", path: string, body?: any): Promise<any> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (jwtToken) {
    headers["Authorization"] = `Bearer ${jwtToken}`;
  }

  const normalizedPath = path.startsWith("/api/") ? path.replace("/api/", "/api/v1/") : path;
  const response = await fetch(`http://localhost:${PORT}${normalizedPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { text };
  }

  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status} on ${path}: ${JSON.stringify(data)}`);
  }
  return data;
}

/**
 * Main Simulation Flow
 */
async function runSimulation() {
  console.log("\n=======================================================");
  console.log("🎮 ADAPTASSESS SIMULATION & INTEGRATION TEST RUNNER 🎮");
  console.log("=======================================================\n");

  // 1. Start Server on temporary port
  server = app.listen(PORT, () => {
    console.log(`📡 Temporary test server started on http://localhost:${PORT}`);
  });

  try {
    // 2. Auth Flow: Sign up a new candidate
    console.log("\n🔹 Step 1: Candidate Signup via POST /api/auth/signup");
    const testEmail = `candidate-${Date.now()}@adaptassess.com`;
    const signupResult = await apiCall("POST", "/api/auth/signup", {
      email: testEmail,
      name: "Alex Mercer",
      password: "password123",
    });
    console.log(`✅ Signup successful. User ID: ${signupResult.user.id}`);
    jwtToken = signupResult.token;
    // 1.5 Test Supabase integration endpoint
    console.log("\n🔹 Step 1.5: Test Supabase SDK integration via GET /api/todos");
    const todosResult = await apiCall("GET", "/api/todos");
    console.log(`✅ Supabase SDK validation message: "${todosResult.message}". User ID in claims: ${todosResult.userClaims?.id}`);

    // 3. Session Start Flow
    console.log("\n🔹 Step 2: Initialize Assessment via POST /api/session/start");
    const startResult = await apiCall("POST", "/api/session/start");
    sessionId = startResult.session.id;
    console.log(`✅ Session started successfully. ID: ${sessionId}`);
    console.log(`❓ First adaptive question: "${startResult.firstQuestion.scenario}"`);
    currentQuestionId = startResult.firstQuestion.id;

    // 4. Submit Answer to First Question
    console.log("\n🔹 Step 3: Submitting choice 'A' to first question via POST /api/response");
    const firstAnsResult = await apiCall("POST", "/api/response", {
      sessionId,
      questionId: currentQuestionId,
      selectedOption: "A",
      timeTaken: 8200, // 8.2 seconds
      interactionData: { keypresses: 4 },
    });
    console.log(`✅ Response stored. Validity Index: ${firstAnsResult.validityIndex} (${firstAnsResult.validityLevel})`);

    // 5. Adaptive Question Loop (Simulating 4 more questions)
    console.log("\n🔹 Step 4: Simulating Adaptive Assessment Loop (4 Iterations)");
    const optionsArray: Array<"A" | "B" | "C" | "D"> = ["A", "B", "C", "D"];

    for (let i = 2; i <= 5; i++) {
      console.log(`\n--- Question ${i} ---`);
      
      // Request next question dynamically chosen by AdaptiveEngine
      const qResult = await apiCall("POST", "/api/question/next", { sessionId });
      const currentQuestion = qResult.question;
      console.log(`🔍 Intent: Targets "${currentQuestion.targetTrait}" (Category: ${currentQuestion.category})`);
      console.log(`❓ Scenario: "${currentQuestion.scenario}"`);

      // We choose a deterministic option to trigger varying trait scores
      const chosenOptionIndex = (i % 4) as 0 | 1 | 2 | 3;
      const selectedOption = optionsArray[chosenOptionIndex];
      console.log(`✍️ Candidate answers: Option ${selectedOption}`);

      // Submit Response
      const ansResult = await apiCall("POST", "/api/response", {
        sessionId,
        questionId: currentQuestion.id,
        selectedOption,
        timeTaken: 12000 - i * 1000, // Vary response speed (e.g. 10s, 9s, 8s, 7s)
        interactionData: { clicks: i },
      });
      console.log(`✅ Saved. Progress: ${ansResult.attemptedCount} answered. Validity Index: ${ansResult.validityIndex} (${ansResult.validityLevel})`);
    }

    // 6. Proctoring Event Logs (Triggering look away and tab switch)
    console.log("\n🔹 Step 5: Logging Proctor events (non-biometric) via POST /api/proctor/event");
    console.log("⚠️ Simulating Candidate switching browser tabs...");
    const tabSwitchResult = await apiCall("POST", "/api/proctor/event", {
      sessionId,
      event: "TAB_SWITCH",
      timestamp: new Date().toISOString(),
      metadata: { previousTab: "AdaptAssess Candidate Portal", nextTab: "Google Search" },
    });
    console.log(`✅ Logged event. Recalculated Validity Index: ${tabSwitchResult.validityIndex} (${tabSwitchResult.validityLevel})`);

    console.log("⚠️ Simulating Candidate looking away from camera...");
    const lookAwayResult = await apiCall("POST", "/api/proctor/event", {
      sessionId,
      event: "LOOK_AWAY",
      timestamp: new Date().toISOString(),
      metadata: { durationMs: 4500 },
    });
    console.log(`✅ Logged event. Recalculated Validity Index: ${lookAwayResult.validityIndex} (${lookAwayResult.validityLevel})`);

    // 7. End Session & Compile Report
    console.log("\n🔹 Step 6: Concluding Assessment via POST /api/session/end");
    const endResult = await apiCall("POST", "/api/session/end", { sessionId });
    console.log(`✅ Session marked complete. Narrative summary generated:`);
    console.log(`💬 "${endResult.report.narrativeSummary}"`);

    // 8. Fetch Report
    console.log("\n🔹 Step 7: Retrieving final report details via GET /api/report/:sessionId");
    const reportDetails = await apiCall("GET", `/api/report/${sessionId}`);
    console.log("📊 Radar Axes (Trait Scores):", JSON.stringify(reportDetails.report.radarAxes));
    console.log("🌟 Key Strengths:", reportDetails.report.strengths);
    console.log("💡 Development Areas:", reportDetails.report.developmentAreas);
    console.log("❔ Recruiter Interview Questions:", reportDetails.interviewQuestions.map((iq: any) => `${iq.traitName}: ${iq.questionText}`));

    // 9. Admin Recruiter Dashboard API
    console.log("\n🔹 Step 8: Recruiter Signup via POST /api/auth/signup");
    const recruiterEmail = `recruiter-${Date.now()}@adaptassess.com`;
    const recruiterSignup = await apiCall("POST", "/api/auth/signup", {
      email: recruiterEmail,
      name: "Harriet Vance",
      password: "password456",
      role: "recruiter",
    });
    console.log(`✅ Recruiter signup successful. User ID: ${recruiterSignup.user.id}`);

    // Switch the active token to Recruiter
    jwtToken = recruiterSignup.token;

    console.log("\n🔹 Step 9: Simulating Recruiter Portal views via GET /api/admin/analytics");
    const analytics = await apiCall("GET", "/api/admin/analytics");
    console.log("📊 Global Organization Metrics:", JSON.stringify(analytics.analytics));

    console.log("\n🔹 Step 10: Listing Candidate reports via GET /api/admin/candidates");
    const candidates = await apiCall("GET", "/api/admin/candidates");
    console.log(`👥 Total Evaluated Candidates: ${candidates.candidates.length}`);

    console.log("\n=======================================================");
    console.log("🎉 SIMULATION RUN COMPLETED SUCCESSFULLY! ALL PASS 🎉");
    console.log("=======================================================\n");

  } catch (err: any) {
    console.error("\n❌ Simulation Error Encountered:", err.message);
    process.exitCode = 1;
  } finally {
    console.log("🔌 Stopping temporary test server...");
    server.close(() => {
      console.log("📡 Server stopped successfully.");
      process.exit();
    });
  }
}

// Run simulation
runSimulation();
