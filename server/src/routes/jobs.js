import { Router } from "express";
import { pool } from "../db/pool.js";
import { OPEN_JOBS_VISIBLE_TO_CANDIDATES_CLAUSE } from "../db/openJobsClause.js";
import { authRequired, requireRole } from "../middleware/auth.js";

const router = Router();

async function getOrgIdForRecruiter(userId) {
  const { rows } = await pool.query(
    `SELECT id FROM organizations WHERE owner_id = $1`,
    [userId]
  );
  return rows[0]?.id || null;
}

// Public: list open jobs (for candidates)
const publicRouter = Router();

publicRouter.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT j.*, o.name AS org_name
       FROM jobs j
       JOIN organizations o ON o.id = j.org_id
       WHERE ${OPEN_JOBS_VISIBLE_TO_CANDIDATES_CLAUSE}
       ORDER BY j.created_at DESC`
    );
    res.json({ jobs: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list jobs" });
  }
});

publicRouter.get("/:id", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT j.*, o.name AS org_name, o.description AS org_description
       FROM jobs j
       JOIN organizations o ON o.id = j.org_id
       WHERE j.id = $1 AND ${OPEN_JOBS_VISIBLE_TO_CANDIDATES_CLAUSE}`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Job not found" });
    res.json({ job: rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load job" });
  }
});

// Recruiter: manage own org jobs
const recruiterRouter = Router();
recruiterRouter.use(authRequired, requireRole("recruiter"));

recruiterRouter.get("/", async (req, res) => {
  try {
    const orgId = await getOrgIdForRecruiter(req.user.sub);
    if (!orgId) {
      return res.json({ jobs: [], needsOrganization: true });
    }
    const { rows } = await pool.query(
      `SELECT j.*,
        (SELECT COUNT(*)::int FROM applications a WHERE a.job_id = j.id) AS application_count
       FROM jobs j WHERE j.org_id = $1 ORDER BY j.created_at DESC`,
      [orgId]
    );
    res.json({ jobs: rows, needsOrganization: false });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list jobs" });
  }
});

recruiterRouter.post("/", async (req, res) => {
  const {
    title,
    description,
    location,
    employment_type,
    salary_min,
    salary_max,
    required_skills,
    status,
  } = req.body || {};
  if (!title || !String(title).trim()) {
    return res.status(400).json({ error: "Title is required" });
  }
  try {
    const orgId = await getOrgIdForRecruiter(req.user.sub);
    if (!orgId) {
      return res.status(400).json({ error: "Register your organization first" });
    }
    const st = status && ["draft", "open", "closed"].includes(status) ? status : "open";
    const { rows } = await pool.query(
      `INSERT INTO jobs (org_id, title, description, location, employment_type, salary_min, salary_max, required_skills, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        orgId,
        String(title).trim(),
        description ?? "",
        location ?? "",
        employment_type ?? "full_time",
        salary_min ?? null,
        salary_max ?? null,
        required_skills ?? "",
        st,
      ]
    );
    res.status(201).json({ job: rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create job" });
  }
});

recruiterRouter.patch("/:id", async (req, res) => {
  const allowed = [
    "title",
    "description",
    "location",
    "employment_type",
    "salary_min",
    "salary_max",
    "required_skills",
    "status",
  ];
  const body = req.body || {};
  const orgId = await getOrgIdForRecruiter(req.user.sub);
  if (!orgId) return res.status(400).json({ error: "No organization" });

  const updates = [];
  const vals = [];
  let i = 1;
  for (const key of allowed) {
    if (body[key] !== undefined) {
      updates.push(`${key} = $${i++}`);
      vals.push(body[key]);
    }
  }
  if (!updates.length) {
    return res.status(400).json({ error: "No fields to update" });
  }
  vals.push(req.params.id, orgId);
  try {
    const { rows } = await pool.query(
      `UPDATE jobs SET ${updates.join(", ")}
       WHERE id = $${i++} AND org_id = $${i}
       RETURNING *`,
      vals
    );
    if (!rows.length) return res.status(404).json({ error: "Job not found" });
    res.json({ job: rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to update job" });
  }
});

recruiterRouter.delete("/:id", async (req, res) => {
  const orgId = await getOrgIdForRecruiter(req.user.sub);
  if (!orgId) return res.status(400).json({ error: "No organization" });
  try {
    const { rowCount } = await pool.query(
      `DELETE FROM jobs WHERE id = $1 AND org_id = $2`,
      [req.params.id, orgId]
    );
    if (!rowCount) return res.status(404).json({ error: "Job not found" });
    res.status(204).send();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to delete job" });
  }
});

export { publicRouter as jobsPublicRouter, recruiterRouter as jobsRecruiterRouter };
