import fs from "fs";
import path from "path";
import { Router } from "express";
import { UPLOAD_ROOT } from "../config/uploadRoot.js";
import { pool } from "../db/pool.js";
import { authRequired, requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/:resumeId", authRequired, requireRole("recruiter"), async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.stored_path, r.original_name
       FROM resumes r
       JOIN applications a ON a.resume_id = r.id
       JOIN jobs j ON j.id = a.job_id
       JOIN organizations o ON o.id = j.org_id
       WHERE r.id = $1 AND o.owner_id = $2
       LIMIT 1`,
      [req.params.resumeId, req.user.sub]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Resume not found or no access" });
    }
    const filePath = path.join(UPLOAD_ROOT, rows[0].stored_path);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "File missing on server" });
    }
    res.download(filePath, rows[0].original_name);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Download failed" });
  }
});

export default router;
