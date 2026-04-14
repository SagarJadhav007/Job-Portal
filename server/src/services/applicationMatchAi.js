import { chatJsonObject } from "./aiChat.js";
import { getLatestResumeTextForUser } from "./candidateMatchContext.js";

const MAX_JOB_CHARS = 2500;
const MAX_PROFILE_CHARS = 1200;
const MAX_COVER_CHARS = 800;
const MAX_APPLICATIONS = 30;

function clip(value, max) {
  const text = String(value || "").trim();
  return text.length <= max ? text : `${text.slice(0, max).trim()}...`;
}

export async function rankApplicationsWithAi(job, applications) {
  if (!applications?.length) return new Map();

  const trimmed = applications.slice(0, MAX_APPLICATIONS);
  const candidateContexts = await Promise.all(
    trimmed.map(async (app) => {
      const resume = await getLatestResumeTextForUser(app.candidate_id);
      return {
        application_id: app.id,
        profile: [
          `Name: ${app.full_name || app.candidate_email || "—"}`,
          `Headline: ${app.headline || "—"}`,
          `Location: ${app.profile_location || "—"}`,
          `Skills: ${app.skills || "—"}`,
          `Bio: ${clip(app.bio || "—", MAX_PROFILE_CHARS)}`,
          `Cover letter: ${clip(app.cover_letter || "—", MAX_COVER_CHARS)}`,
          `Resume excerpt: ${clip(resume.text || "—", MAX_PROFILE_CHARS)}`,
        ].join("\n"),
      };
    })
  );

  const jobSummary = [
    `Title: ${job.title || "—"}`,
    `Required skills: ${job.required_skills || "—"}`,
    `Location: ${job.location || "—"}`,
    `Employment type: ${job.employment_type || "—"}`,
    `Description: ${clip(job.description || "", MAX_JOB_CHARS)}`,
  ].join("\n");

  const systemPrompt = `You are an expert recruiter assistant.
For each application, score how well the candidate fits this job posting from 0 to 100.
Return ONLY JSON with this shape:
{"matches":[{"application_id":"<uuid>","score":<number 0-100>,"reason":"<brief reason>"}]}.
Include every application exactly once. Keep reasons concise.
Use job required skills, candidate skills, resume content, cover letter, headline, and location.`;

  const userPrompt = `Job information:\n${jobSummary}\n\nApplications:\n${JSON.stringify(
    candidateContexts,
    null,
    2
  )}`;

  const out = await chatJsonObject({
    systemPrompt,
    userPrompt,
    maxTokens: 2200,
  });

  const matches = Array.isArray(out.matches) ? out.matches : [];
  const map = new Map();
  for (const match of matches) {
    if (!match?.application_id) continue;
    let score = Number(match.score);
    if (Number.isNaN(score)) score = 0;
    score = Math.max(0, Math.min(100, Math.round(score)));
    map.set(String(match.application_id), {
      score,
      reason: clip(match.reason || "AI-ranked application fit.", 400),
    });
  }
  return map;
}
