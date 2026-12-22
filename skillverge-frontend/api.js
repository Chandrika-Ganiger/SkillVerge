// SkillVerge API Client
function normalizeApiBaseUrl(rawUrl) {
  const trimmed = (rawUrl || "http://localhost:8080/api").trim().replace(/\/+$/, "");
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname === "" || parsed.pathname === "/") {
      return `${trimmed}/api`;
    }
  } catch (e) {
    // Keep relative paths (e.g. "/api") untouched
  }
  return trimmed;
}

const BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);
const AI_BASE_URL = (import.meta.env.VITE_AI_BASE_URL || (import.meta.env.DEV ? "http://127.0.0.1:8000" : "")).trim().replace(/\/+$/, "");

async function parseJsonOrThrow(res, fallbackMessage) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.detail || fallbackMessage);
  }
  return data;
}

// 1. Student Registration
export async function registerStudent(userData) {
  const res = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData)
  });
  return parseJsonOrThrow(res, "Registration failed.");
}

// 2. Student Login (Accepts USN or Email)
export async function loginStudent(identifier, password) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usn: identifier, email: identifier, password: password })
  });
  return parseJsonOrThrow(res, "Invalid credentials.");
}

// 3. Password Reset Workflow
export async function requestPasswordReset(email) {
  const res = await fetch(`${BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email })
  });
  return parseJsonOrThrow(res, "Account not found. Please check your email.");
}

export async function resetPassword(usn, email, newPassword) {
  const res = await fetch(`${BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usn, email, newPassword })
  });
  return parseJsonOrThrow(res, "Failed to reset password.");
}

// 4. Fetch Student Demonstrated Skills
export async function fetchStudentSkills(studentId) {
  const res = await fetch(`${BASE_URL}/student/${studentId}/skills`);
  return parseJsonOrThrow(res, "Failed to fetch student skills.");
}

// 5. Upload Resume (PDF)
export async function uploadResumePdf(studentId, file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${BASE_URL}/resumes/upload/${studentId}`, {
    method: "POST",
    body: formData
  });
  return parseJsonOrThrow(res, "Resume processing failed.");
}

// 6. Dual-Mode Resume & Job Description Analysis
export async function analyzeResumeAndJob(studentId, { resumeFile, resumeText, jdFile, jdText, companyName, jobTitle }) {
  const formData = new FormData();
  if (resumeFile) formData.append("resumeFile", resumeFile);
  if (resumeText) formData.append("resumeText", resumeText);
  if (jdFile) formData.append("jdFile", jdFile);
  if (jdText) formData.append("jdText", jdText);
  formData.append("companyName", companyName || "Target Company");
  formData.append("jobTitle", jobTitle || "Target Technical Role");

  let backendResponse = null;
  try {
    backendResponse = await fetch(`${BASE_URL}/jobs/analyze-gap/${studentId}`, {
      method: "POST",
      body: formData
    });
  } catch (err) {
    console.warn("Backend gap endpoint unreachable:", err);
  }

  if (backendResponse) {
    return parseJsonOrThrow(backendResponse, "Skill gap analysis failed.");
  }

  if (AI_BASE_URL) {
    const aiRes = await fetch(`${AI_BASE_URL}/api/nlp/compare-resume-job`, {
      method: "POST",
      body: formData
    });
    return parseJsonOrThrow(aiRes, "AI analysis service failed.");
  }

  throw new Error("Backend API is unreachable. Check your VITE_API_BASE_URL configuration and server status.");
}

// 7. Assessments & Questions with Difficulty
export async function fetchAssessments() {
  const res = await fetch(`${BASE_URL}/assessments`);
  return parseJsonOrThrow(res, "Failed to load assessments.");
}

export async function fetchQuestions(assessmentId, difficulty) {
  const url = difficulty ? `${BASE_URL}/assessments/${assessmentId}/questions?difficulty=${difficulty}` : `${BASE_URL}/assessments/${assessmentId}/questions`;
  const res = await fetch(url);
  return parseJsonOrThrow(res, "Failed to load assessment questions.");
}

export async function submitAssessmentAnswers(assessmentId, studentId, answers, questionOrder = []) {
  const res = await fetch(`${BASE_URL}/assessments/${assessmentId}/submit/${studentId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers, questionOrder })
  });
  return parseJsonOrThrow(res, "Assessment submission failed.");
}

// 8. Job Recommendations (with dynamic current roles, skill match, eligibility & contact info)
export async function fetchJobRecommendations(studentId, targetRole = "", preferredLocation = "") {
  const params = new URLSearchParams();
  if (targetRole && targetRole.trim()) params.set("targetRole", targetRole.trim());
  if (preferredLocation && preferredLocation.trim()) params.set("preferredLocation", preferredLocation.trim());
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${BASE_URL}/jobs/recommendations/${studentId}${qs}`);
  return parseJsonOrThrow(res, "Failed to load job recommendations.");
}

// 8b. Fetch Latest Recalculated Skill Gap Analysis
export async function fetchLatestGapAnalysis(studentId) {
  try {
    const res = await fetch(`${BASE_URL}/jobs/gap-analysis/${studentId}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.hasAnalysis ? data : null;
  } catch (e) {
    return null;
  }
}

// 9. Personalized Learning Roadmap
export async function fetchLearningRoadmap(studentId) {
  const res = await fetch(`${BASE_URL}/learning/roadmap/${studentId}`);
  return parseJsonOrThrow(res, "Failed to load learning roadmap.");
}

// 10. Update Learning Topic Status
export async function updateLearningTopicStatus(studentId, topicId, status) {
  try {
    const res = await fetch(`${BASE_URL}/learning/status/${studentId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId, status })
    });
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn("Learning status update fallback...", err);
  }
  return { success: true, topicId, status };
}

// 11. Profile & Settings
export async function updateStudentProfile(studentId, profileData) {
  const res = await fetch(`${BASE_URL}/student/${studentId}/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profileData)
  });
  const data = await res.json();
  if (!res.ok) return { error: data.error || "Failed to update profile." };
  return data;
}