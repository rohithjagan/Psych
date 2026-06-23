const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1";

let jwtToken = sessionStorage.getItem("adapt_assess_token") || null;

export const setToken = (token) => {
  jwtToken = token;
  if (token) {
    sessionStorage.setItem("adapt_assess_token", token);
  } else {
    sessionStorage.removeItem("adapt_assess_token");
  }
};

export const getToken = () => {
  return jwtToken || sessionStorage.getItem("adapt_assess_token");
};

async function apiCall(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const api = {
  // 1. Authentication
  signup: (email, name, password, role = "candidate") =>
    apiCall("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, name, password, role }),
    }),

  login: (email, password) =>
    apiCall("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  getProfile: () =>
    apiCall("/auth/profile", {
      method: "GET",
    }),

  // 2. Session Logistics
  startSession: async () => {
    const res = await apiCall("/session/start", { method: "POST" });
    if (res.firstQuestion) {
      res.firstQuestion.text = res.firstQuestion.scenario || res.firstQuestion.text;
      if (res.firstQuestion.options) {
        res.firstQuestion.options = res.firstQuestion.options.map(o => ({ ...o, id: o.key || o.id }));
      }
    }
    return res;
  },

  resumeSession: (sessionId) =>
    apiCall("/session/resume", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    }),

  endSession: (sessionId) =>
    apiCall("/session/end", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    }),

  // 3. Question Delivery
  getNextQuestion: async (sessionId) => {
    const res = await apiCall("/question/next", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    });
    if (res.question) {
      res.question.text = res.question.scenario || res.question.text;
      if (res.question.options) {
        res.question.options = res.question.options.map(o => ({ ...o, id: o.key || o.id }));
      }
    }
    return res;
  },

  // 4. Response Submission
  submitResponse: (sessionId, questionId, selectedOption, timeTaken, interactionData = {}) =>
    apiCall("/response", {
      method: "POST",
      body: JSON.stringify({
        sessionId,
        questionId,
        selectedOption: selectedOption.toUpperCase(), // Enforce normalization
        timeTaken,
        interactionData,
      }),
    }),

  // 5. Proctor Event Logging (Non-biometric meta only)
  logProctorEvent: (sessionId, event, timestamp, metadata = {}) => {
    // Strictly strip Base64 images/frames from telemetry payload before upload
    const cleanMeta = { ...metadata };
    Object.keys(cleanMeta).forEach((key) => {
      const keyLower = key.toLowerCase();
      if (
        keyLower.includes("frame") ||
        keyLower.includes("image") ||
        keyLower.includes("embedding") ||
        keyLower.includes("video") ||
        keyLower.includes("audio") ||
        keyLower.includes("biometric")
      ) {
        delete cleanMeta[key];
      } else if (typeof cleanMeta[key] === "string") {
        if (cleanMeta[key].startsWith("data:") || cleanMeta[key].length > 500) {
          delete cleanMeta[key];
        }
      }
    });

    return apiCall("/proctor/event", {
      method: "POST",
      body: JSON.stringify({
        sessionId,
        event,
        timestamp,
        metadata: cleanMeta,
      }),
    });
  },

  // 6. Reports
  getReport: (sessionId) =>
    apiCall(`/report/${sessionId}`, {
      method: "GET",
    }),

  // 7. Recruiter Admin Dashboard Analytics
  getAdminAnalytics: () =>
    apiCall("/admin/analytics", {
      method: "GET",
    }),

  getAdminReports: () =>
    apiCall("/admin/reports", {
      method: "GET",
    }),

  getAdminCandidates: () =>
    apiCall("/admin/candidates", {
      method: "GET",
    }),
};
