import path from "path";
import { pool } from "../db/pool.js";
import { UPLOAD_ROOT } from "../config/uploadRoot.js";
import { extractResumeTextFromFile } from "./resumeTextExtract.js";

/**
 * Load latest resume text: use DB cache or parse file and cache.
 * @param {string} userId
 * @returns {Promise<{ text: string; resumeId: string | null }>}
 */
export async function getLatestResumeTextForUser(userId) {
  const { rows } = await pool.query(
    `SELECT id, stored_path, original_name, extracted_text
     FROM resumes WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId]
  );
  const r = rows[0];
  if (!r) return { text: "", resumeId: null };

  if (r.extracted_text && String(r.extracted_text).trim().length > 30) {
    return { text: String(r.extracted_text).trim(), resumeId: r.id };
  }

  const filePath = path.join(UPLOAD_ROOT, r.stored_path);
  let text = "";
  try {
    text = await extractResumeTextFromFile(filePath, r.original_name);
  } catch {
    return { text: "", resumeId: r.id };
  }

  if (text.length > 20) {
    await pool.query(`UPDATE resumes SET extracted_text = $1 WHERE id = $2`, [
      text.slice(0, 200_000),
      r.id,
    ]);
  }

  return { text, resumeId: r.id };
}

/**
 * Build a single string for job-matching prompts.
 */
export async function buildCandidateSummaryForMatching(userId) {
  const { rows: profRows } = await pool.query(
    `SELECT p.full_name, p.headline, p.phone, p.bio, p.skills, p.location, u.email
     FROM candidate_profiles p
     JOIN users u ON u.id = p.user_id
     WHERE p.user_id = $1`,
    [userId]
  );
  const p = profRows[0];
  const parts = [];

  if (p) {
    parts.push(
      [
        `Name: ${p.full_name || "—"}`,
        `Headline: ${p.headline || "—"}`,
        `Location: ${p.location || "—"}`,
        `Email: ${p.email || "—"}`,
        `Phone: ${p.phone || "—"}`,
        `Skills: ${p.skills || "—"}`,
        `Bio: ${p.bio || "—"}`,
      ].join("\n")
    );
  }

  const { text: resumeText } = await getLatestResumeTextForUser(userId);
  if (resumeText.length > 40) {
    parts.push(`Resume excerpt:\n${resumeText.slice(0, 8000)}`);
  }

  return parts.join("\n\n");
}
