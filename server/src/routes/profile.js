import { Router } from "express";
import { pool } from "../db/pool.js";
import { authRequired, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(authRequired, requireRole("candidate"));

async function loadProfile(userId) {
  const { rows } = await pool.query(
    `SELECT p.*, u.email FROM candidate_profiles p
     JOIN users u ON u.id = p.user_id
     WHERE p.user_id = $1`,
    [userId]
  );
  return rows[0] || null;
}

router.get("/", async (req, res) => {
  try {
    let profile = await loadProfile(req.user.sub);
    if (!profile) {
      await pool.query(
        `INSERT INTO candidate_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`,
        [req.user.sub]
      );
      profile = await loadProfile(req.user.sub);
    }
    res.json({ profile });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load profile" });
  }
});

router.put("/", async (req, res) => {
  const { full_name, headline, phone, bio, skills, location } = req.body || {};
  try {
    await pool.query(
      `INSERT INTO candidate_profiles (user_id, full_name, headline, phone, bio, skills, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id) DO UPDATE SET
         full_name = $2,
         headline = $3,
         phone = $4,
         bio = $5,
         skills = $6,
         location = $7,
         updated_at = now()`,
      [
        req.user.sub,
        full_name ?? "",
        headline ?? "",
        phone ?? "",
        bio ?? "",
        skills ?? "",
        location ?? "",
      ]
    );
    const profile = await loadProfile(req.user.sub);
    res.json({ profile });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to save profile" });
  }
});

export default router;
