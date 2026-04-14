import { chatJsonObject } from "./aiChat.js";

const MAX_INPUT_CHARS = 20_000;

function clip(s, max) {
  const t = String(s || "").trim();
  return t.length <= max ? t : t.slice(0, max);
}

/**
 * @param {string} resumePlainText
 */
export async function analyzeResumeForAts(resumePlainText) {
  const text = clip(resumePlainText, MAX_INPUT_CHARS);
  if (text.length < 100) {
    const err = new Error("Not enough text could be read from this file.");
    err.code = "RESUME_TEXT_TOO_SHORT";
    throw err;
  }

  const systemPrompt = `You are an expert ATS (Applicant Tracking System) analyzer for resumes. Analyze the provided resume text and return a JSON object with ATS score and improvement suggestions.

Return ONLY a JSON object with these keys:
- ats_score: integer 0-100 representing how well the resume would perform in ATS systems
- strengths: array of strings, 3-5 key strengths of the resume for ATS
- weaknesses: array of strings, 3-5 key weaknesses or areas for improvement
- suggestions: array of strings, specific actionable suggestions to improve ATS score

Consider ATS factors like:
- Keyword optimization for job descriptions
- Clear formatting and structure
- Quantifiable achievements
- Relevant skills and experience
- Contact information completeness
- File format compatibility (but focus on content since we have text)
- Length and conciseness
- Use of standard section headers`;

  const userPrompt = `Resume text:\n${text}`;

  const parsed = await chatJsonObject({
    systemPrompt,
    userPrompt,
    maxTokens: 2000,
  });

  // Validate and sanitize
  const score = Math.max(0, Math.min(100, parseInt(parsed.ats_score) || 0));
  const strengths = Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 5) : [];
  const weaknesses = Array.isArray(parsed.weaknesses) ? parsed.weaknesses.slice(0, 5) : [];
  const suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 10) : [];

  return {
    ats_score: score,
    strengths,
    weaknesses,
    suggestions,
  };
}