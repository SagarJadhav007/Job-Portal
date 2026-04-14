import { Router } from "express";
import { pool } from "../db/pool.js";
import { authRequired, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(authRequired, requireRole("recruiter"));

router.get("/mine", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM organizations WHERE owner_id = $1`,
      [req.user.sub]
    );
    res.json({ organization: rows[0] || null });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load organization" });
  }
});

router.post("/", async (req, res) => {
  const { name, description, website } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: "Organization name is required" });
  }
  try {
    const existing = await pool.query(
      `SELECT id FROM organizations WHERE owner_id = $1`,
      [req.user.sub]
    );
    if (existing.rows.length) {
      return res.status(409).json({ error: "You already registered an organization" });
    }
    const { rows } = await pool.query(
      `INSERT INTO organizations (owner_id, name, description, website)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        req.user.sub,
        String(name).trim(),
        description ?? "",
        website ?? "",
      ]
    );
    res.status(201).json({ organization: rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create organization" });
  }
});

router.patch("/mine", async (req, res) => {
  const { name, description, website } = req.body || {};
  try {
    const { rows: orgs } = await pool.query(
      `SELECT id FROM organizations WHERE owner_id = $1`,
      [req.user.sub]
    );
    if (!orgs.length) {
      return res.status(404).json({ error: "No organization found" });
    }
    const updates = [];
    const vals = [];
    let i = 1;
    if (name !== undefined) {
      updates.push(`name = $${i++}`);
      vals.push(String(name).trim());
    }
    if (description !== undefined) {
      updates.push(`description = $${i++}`);
      vals.push(description);
    }
    if (website !== undefined) {
      updates.push(`website = $${i++}`);
      vals.push(website);
    }
    if (!updates.length) {
      return res.status(400).json({ error: "No fields to update" });
    }
    vals.push(req.user.sub);
    const { rows } = await pool.query(
      `UPDATE organizations SET ${updates.join(", ")}
       WHERE owner_id = $${i} RETURNING *`,
      vals
    );
    res.json({ organization: rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to update organization" });
  }
});

export default router;
