const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: options.body instanceof FormData
      ? options.headers
      : { "Content-Type": "application/json", ...(options.headers || {}) },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    const error = new Error(data.message || "Request failed");
    error.status = response.status;
    error.details = data.details;
    throw error;
  }
  return data;
}

export const api = {
  health: () => request("/api/health"),

  getProfile: () => request("/api/profile"),
  saveProfile: (profile) => request("/api/profile", {
    method: "POST",
    body: JSON.stringify(profile),
  }),
  updateProfile: (profile) => request("/api/profile", {
    method: "PUT",
    body: JSON.stringify(profile),
  }),
  deleteProfile: () => request("/api/profile", { method: "DELETE" }),

  uploadResume: (file, targetRole) => {
    const formData = new FormData();
    formData.append("resume", file);
    if (targetRole) formData.append("target_role", targetRole);
    return request("/api/resume/upload", {
      method: "POST",
      body: formData,
    });
  },
  getLatestResume: () => request("/api/resume/latest"),

  generateRoadmap: (payload) => request("/api/roadmap/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  getLatestRoadmap: () => request("/api/roadmap/latest"),

  getTasks: () => request("/api/tasks"),
  addTask: (payload) => request("/api/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  generateTasks: () => request("/api/tasks/generate", { method: "POST" }),
  completeTask: (taskId, completed = true) => request("/api/tasks/complete", {
    method: "POST",
    body: JSON.stringify({ task_id: taskId, completed }),
  }),

  startInterview: (questionType) => request("/api/interview/start", {
    method: "POST",
    body: JSON.stringify({ question_type: questionType }),
  }),
  saveInterviewAnswer: (payload) => request("/api/interview/answer", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  getInterviewHistory: () => request("/api/interview/history"),

  getApplications: () => request("/api/applications"),
  getApplicationAnalytics: () => request("/api/applications/analytics"),
  addApplication: (payload) => request("/api/applications", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  updateApplication: (id, payload) => request(`/api/applications/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  }),
  deleteApplication: (id) => request(`/api/applications/${id}`, {
    method: "DELETE",
  }),

  getDashboard: () => request("/api/dashboard"),
};

export { API_BASE_URL };
