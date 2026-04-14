import { pool } from "../db/pool.js";

/**
 * @param {string} userId
 * @param {"recruiter"|"candidate"} role
 */
export async function getOnboardingForUser(userId, role) {
  if (role === "recruiter") {
    const { rows } = await pool.query(
      `SELECT 1 AS ok FROM organizations WHERE owner_id = $1 LIMIT 1`,
      [userId]
    );
    return { needs_organization: !rows.length };
  }
  if (role === "candidate") {
    const [prof, resCount] = await Promise.all([
      pool.query(`SELECT full_name FROM candidate_profiles WHERE user_id = $1`, [userId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM resumes WHERE user_id = $1`, [userId]),
    ]);
    const full_name = prof.rows[0]?.full_name ?? "";
    const needs_profile = !String(full_name).trim();
    const needs_resume = (resCount.rows[0]?.c ?? 0) === 0;
    return { needs_profile, needs_resume };
  }
  return {};
}

export function attachOnboarding(user, onboarding) {
  return { ...user, onboarding };
}
