import { Router } from "express";
import { pool } from "../db/pool.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { isAiConfigured } from "../services/aiChat.js";
import { rankApplicationsWithAi } from "../services/applicationMatchAi.js";

const router = Router();

async function recruiterOwnsJob(userId, jobId) {
  const { rows } = await pool.query(
    `SELECT j.id FROM jobs j
     JOIN organizations o ON o.id = j.org_id
     WHERE j.id = $1 AND o.owner_id = $2`,
    [jobId, userId]
  );
  return rows.length > 0;
}

// Candidate: apply + my applications
const candidateRouter = Router();
candidateRouter.use(authRequired, requireRole("candidate"));

candidateRouter.post("/", async (req, res) => {
  const { job_id, resume_id, cover_letter } = req.body || {};
  if (!job_id) {
    return res.status(400).json({ error: "job_id is required" });
  }
  try {
    const job = await pool.query(
      `SELECT j.id FROM jobs j
       WHERE j.id = $1 AND j.status = 'open'
       AND NOT EXISTS (
         SELECT 1 FROM applications a
         WHERE a.job_id = j.id AND a.status = 'accepted'
       )`,
      [job_id]
    );
    if (!job.rows.length) {
      return res.status(404).json({ error: "Job not available" });
    }
    if (resume_id) {
      const r = await pool.query(
        `SELECT id FROM resumes WHERE id = $1 AND user_id = $2`,
        [resume_id, req.user.sub]
      );
      if (!r.rows.length) {
        return res.status(400).json({ error: "Invalid resume" });
      }
    }
    const { rows } = await pool.query(
      `INSERT INTO applications (job_id, candidate_id, resume_id, cover_letter)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [job_id, req.user.sub, resume_id || null, cover_letter ?? ""]
    );
    res.status(201).json({ application: rows[0] });
  } catch (e) {
    if (e.code === "23505") {
      return res.status(409).json({ error: "You already applied to this job" });
    }
    console.error(e);
    res.status(500).json({ error: "Failed to submit application" });
  }
});

candidateRouter.get("/mine", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*, j.title AS job_title, j.location AS job_location,
              o.name AS org_name, j.status AS job_status
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN organizations o ON o.id = j.org_id
       WHERE a.candidate_id = $1
       ORDER BY a.applied_at DESC`,
      [req.user.sub]
    );
    res.json({ applications: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load applications" });
  }
});

// Recruiter: applications for a job or all jobs
const recruiterRouter = Router();
recruiterRouter.use(authRequired, requireRole("recruiter"));

recruiterRouter.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*,
        u.email AS candidate_email,
        p.full_name, p.headline, p.phone, p.bio, p.skills, p.location AS profile_location,
        r.original_name AS resume_name, r.id AS resume_id,
        j.title AS job_title, j.location AS job_location
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN organizations o ON o.id = j.org_id
       JOIN users u ON u.id = a.candidate_id
       LEFT JOIN candidate_profiles p ON p.user_id = a.candidate_id
       LEFT JOIN resumes r ON r.id = a.resume_id
       WHERE o.owner_id = $1
       ORDER BY a.applied_at DESC`,
      [req.user.sub]
    );
    res.json({ applications: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load applications" });
  }
});

recruiterRouter.get("/job/:jobId", async (req, res) => {
  const { jobId } = req.params;
  try {
    const ok = await recruiterOwnsJob(req.user.sub, jobId);
    if (!ok) return res.status(404).json({ error: "Job not found" });

    const { rows: jobRows } = await pool.query(
      `SELECT * FROM jobs WHERE id = $1`,
      [jobId]
    );
    const job = jobRows[0];
    if (!job) return res.status(404).json({ error: "Job not found" });

    const { rows } = await pool.query(
      `SELECT a.*,
        u.email AS candidate_email,
        p.full_name, p.headline, p.phone, p.bio, p.skills, p.location AS profile_location,
        r.original_name AS resume_name, r.stored_path AS resume_path, r.id AS resume_id
       FROM applications a
       JOIN users u ON u.id = a.candidate_id
       LEFT JOIN candidate_profiles p ON p.user_id = a.candidate_id
       LEFT JOIN resumes r ON r.id = a.resume_id
       WHERE a.job_id = $1`,
      [jobId]
    );

    let applications = rows;
    if (isAiConfigured() && applications.length) {
      try {
        const scoreMap = await rankApplicationsWithAi(job, applications);
        applications = applications.map((a) => {
          const score = scoreMap.get(String(a.id))?.score ?? null;
          return {
            ...a,
            match_score: score,
            match_reason: scoreMap.get(String(a.id))?.reason || null,
          };
        });
        applications.sort((a, b) => {
          if (a.match_score == null && b.match_score == null) {
            return new Date(b.applied_at) - new Date(a.applied_at);
          }
          if (a.match_score == null) return 1;
          if (b.match_score == null) return -1;
          return b.match_score - a.match_score;
        });
      } catch (aiError) {
        console.error(aiError);
        applications.sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at));
      }
    } else {
      applications.sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at));
    }

    res.json({ applications });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load applications" });
  }
});

recruiterRouter.patch("/:applicationId", async (req, res) => {
  const { status } = req.body || {};
  if (!["pending", "shortlisted", "rejected", "accepted"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  try {
    const app = await pool.query(
      `SELECT a.id, a.job_id, a.status FROM applications a WHERE a.id = $1`,
      [req.params.applicationId]
    );
    if (!app.rows.length) return res.status(404).json({ error: "Application not found" });
    const row = app.rows[0];
    const ok = await recruiterOwnsJob(req.user.sub, row.job_id);
    if (!ok) return res.status(404).json({ error: "Application not found" });

    if (row.status === "accepted" || row.status === "rejected") {
      return res.status(400).json({
        error: "This application is final. Accepted and rejected decisions cannot be changed.",
      });
    }

    const { rows } = await pool.query(
      `UPDATE applications SET status = $1 WHERE id = $2 RETURNING *`,
      [status, req.params.applicationId]
    );
    res.json({ application: rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to update application" });
  }
});

export { candidateRouter as applicationsCandidateRouter, recruiterRouter as applicationsRecruiterRouter };
