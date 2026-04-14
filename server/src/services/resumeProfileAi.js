import { chatJsonObject } from "./aiChat.js";

const MAX_INPUT_CHARS = 14_000;

function clip(s, max) {
  const t = String(s || "").trim();
  return t.length <= max ? t : t.slice(0, max);
}

function sanitizeProfilePatch(raw) {
  const str = (v, max) => {
    if (v == null) return "";
    const x = String(v).trim();
    return max ? x.slice(0, max) : x;
  };
  return {
    full_name: str(raw.full_name, 200),
    headline: str(raw.headline, 220),
    phone: str(raw.phone, 80),
    bio: str(raw.bio, 6000),
    skills: str(raw.skills, 2000),
    location: str(raw.location, 200),
  };
}

/**
 * @param {string} resumePlainText
 */
export async function extractProfileFromResumeText(resumePlainText) {
  const text = clip(resumePlainText, MAX_INPUT_CHARS);
  if (text.length < 40) {
    const err = new Error("Not enough text could be read from this file.");
    err.code = "RESUME_TEXT_TOO_SHORT";
    throw err;
  }

  const systemPrompt = `You extract structured candidate profile fields from resume text.
Return ONLY a JSON object with these string keys (use empty string "" if unknown):
full_name, headline, phone, bio, skills, location.
Rules:
- headline: one professional line (job title + focus), max ~120 characters of meaning.
- skills: comma-separated technical and professional skills, no JSON array.
- bio: 2–6 sentences summarizing experience and strengths for recruiters.
- phone: digits/spaces/plus/parens only when clearly a phone number.
- location: city/region/country or "Remote" if stated.`;

  const userPrompt = `Resume text:\n${text}`;

  const parsed = await chatJsonObject({
    systemPrompt,
    userPrompt,
    maxTokens: 1800,
  });

  return sanitizeProfilePatch(parsed);
}

/**
 * Merge AI patch with existing row: non-empty AI values win.
 */
export function mergeProfileWithAi(existing, patch) {
  const pick = (aiVal, cur) => {
    const a = aiVal != null ? String(aiVal).trim() : "";
    return a ? a : (cur ?? "");
  };
  return {
    full_name: pick(patch.full_name, existing?.full_name),
    headline: pick(patch.headline, existing?.headline),
    phone: pick(patch.phone, existing?.phone),
    bio: pick(patch.bio, existing?.bio),
    skills: pick(patch.skills, existing?.skills),
    location: pick(patch.location, existing?.location),
  };
}
