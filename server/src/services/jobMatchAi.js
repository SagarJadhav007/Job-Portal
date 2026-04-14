import { chatJsonObject } from "./aiChat.js";

const MAX_CANDIDATE_CHARS = 10_000;
const MAX_DESC_PER_JOB = 1000;
const MAX_JOBS = 35;

function clip(s, max) {
  const t = String(s || "").trim();
  return t.length <= max ? t : t.slice(0, max);
}

/**
 * @param {string} candidateSummary
 * @param {Array<{id: string, title: string, description: string, location: string, org_name: string, employment_type: string}>} jobs
 * @returns {Promise<Map<string, { score: number, reason: string }>>}
 */
export async function matchJobsWithAi(candidateSummary, jobs) {
  const summary = clip(candidateSummary, MAX_CANDIDATE_CHARS);
  if (!summary || summary.length < 20) {
    return new Map();
  }

  const slim = jobs.slice(0, MAX_JOBS).map((j) => ({
    id: j.id,
    title: j.title,
    description: clip(j.description, MAX_DESC_PER_JOB),
    location: j.location || "",
    org_name: j.org_name || "",
    employment_type: j.employment_type || "",
  }));

  const systemPrompt = `You score how well open job postings fit a candidate.
Return ONLY JSON: {"matches":[{"job_id":"<uuid>","score":<number 0-100>,"reason":"<one short sentence>"}]}.
Include every job exactly once. job_id must match the input id strings exactly.
Score using skills, seniority, domain, location/remote fit, and role title alignment.
Be slightly conservative: 80+ only for strong fit.`;

  const userPrompt = `Candidate profile and resume context:\n${summary}\n\nJobs JSON:\n${JSON.stringify(slim)}`;

  const out = await chatJsonObject({
    systemPrompt,
    userPrompt,
    maxTokens: 3000,
  });

  const matches = Array.isArray(out.matches) ? out.matches : [];
  const map = new Map();
  for (const m of matches) {
    const id = m.job_id;
    if (!id) continue;
    let score = Number(m.score);
    if (Number.isNaN(score)) score = 0;
    score = Math.min(100, Math.max(0, Math.round(score)));
    map.set(String(id), {
      score,
      reason: clip(m.reason, 400) || "Match score from AI.",
    });
  }
  return map;
}
