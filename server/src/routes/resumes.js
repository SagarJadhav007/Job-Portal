import fs from "fs";
import path from "path";
import { Router } from "express";
import multer from "multer";
import { pool } from "../db/pool.js";
import { UPLOAD_ROOT } from "../config/uploadRoot.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { isAiConfigured } from "../services/aiChat.js";
import {
  extractProfileFromResumeText,
  mergeProfileWithAi,
} from "../services/resumeProfileAi.js";
import { extractResumeTextFromFile } from "../services/resumeTextExtract.js";
import { analyzeResumeForAts } from "../services/resumeAtsAnalysis.js";

if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_ROOT),
  filename: (_req, file, cb) => {
    const safe = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    cb(null, safe);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = Router();
router.use(authRequired, requireRole("candidate"));

async function loadProfileRow(userId) {
  const { rows } = await pool.query(
    `SELECT p.* FROM candidate_profiles p WHERE p.user_id = $1`,
    [userId]
  );
  return rows[0] || null;
}

async function loadProfileWithEmail(userId) {
  const { rows } = await pool.query(
    `SELECT p.*, u.email FROM candidate_profiles p
     JOIN users u ON u.id = p.user_id
     WHERE p.user_id = $1`,
    [userId]
  );
  return rows[0] || null;
}

async function persistProfile(userId, fields) {
  await pool.query(
    `INSERT INTO candidate_profiles (user_id, full_name, headline, phone, bio, skills, location)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id) DO UPDATE SET
       full_name = EXCLUDED.full_name,
       headline = EXCLUDED.headline,
       phone = EXCLUDED.phone,
       bio = EXCLUDED.bio,
       skills = EXCLUDED.skills,
       location = EXCLUDED.location,
       updated_at = now()`,
    [
      userId,
      fields.full_name ?? "",
      fields.headline ?? "",
      fields.phone ?? "",
      fields.bio ?? "",
      fields.skills ?? "",
      fields.location ?? "",
    ]
  );
}

router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, original_name, created_at FROM resumes WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.sub]
    );
    res.json({ resumes: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list resumes" });
  }
});

router.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "file is required (multipart field: file)" });
  }
  const storedPath = req.file.filename;
  try {
    const { rows } = await pool.query(
      `INSERT INTO resumes (user_id, original_name, stored_path)
       VALUES ($1, $2, $3)
       RETURNING id, original_name, stored_path, created_at`,
      [req.user.sub, req.file.originalname, storedPath]
    );
    res.status(201).json({ resume: rows[0] });
  } catch (e) {
    fs.unlink(path.join(UPLOAD_ROOT, storedPath), () => {});
    console.error(e);
    res.status(500).json({ error: "Failed to save resume" });
  }
});

router.post("/:id/analyze", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, stored_path, original_name FROM resumes WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.sub]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Resume not found" });
    }
    const r = rows[0];
    const filePath = path.join(UPLOAD_ROOT, r.stored_path);

    const text = await extractResumeTextFromFile(filePath, r.original_name);
    await pool.query(`UPDATE resumes SET extracted_text = $1 WHERE id = $2`, [
      text.slice(0, 200_000),
      r.id,
    ]);

    if (!isAiConfigured()) {
      const profile = await loadProfileWithEmail(req.user.sub);
      return res.json({
        profile,
        resume: { id: r.id, text_length: text.length },
        ai: {
          applied: false,
          message:
            "Resume text was saved. Set OPENROUTER_API_KEY (or OPENAI_API_KEY) on the server to auto-fill your profile with AI.",
        },
      });
    }

    const patch = await extractProfileFromResumeText(text);
    const existing = await loadProfileRow(req.user.sub);
    const merged = mergeProfileWithAi(existing, patch);
    await persistProfile(req.user.sub, merged);
    const profile = await loadProfileWithEmail(req.user.sub);

    res.json({
      profile,
      resume: { id: r.id, text_length: text.length },
      ai: { applied: true, message: "Profile updated from your resume." },
    });
  } catch (e) {
    console.error(e);
    if (e.code === "UNSUPPORTED_RESUME_FORMAT") {
      return res.status(400).json({ error: e.message });
    }
    if (e.code === "RESUME_TEXT_TOO_SHORT") {
      return res.status(400).json({ error: e.message });
    }
    if (e.code === "AI_NOT_CONFIGURED") {
      return res.status(503).json({ error: e.message });
    }
    res.status(500).json({ error: "Resume analysis failed" });
  }
});

router.get("/:id/ats-analyze", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, stored_path, original_name, extracted_text FROM resumes WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.sub]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Resume not found" });
    }
    const r = rows[0];

    let text = r.extracted_text;
    if (!text) {
      const filePath = path.join(UPLOAD_ROOT, r.stored_path);
      text = await extractResumeTextFromFile(filePath, r.original_name);
      await pool.query(`UPDATE resumes SET extracted_text = $1 WHERE id = $2`, [
        text.slice(0, 200_000),
        r.id,
      ]);
    }

    if (!isAiConfigured()) {
      return res.status(503).json({
        error: "AI is not configured. Set OPENROUTER_API_KEY (or OPENAI_API_KEY) on the server to analyze resumes.",
      });
    }

    const analysis = await analyzeResumeForAts(text);

    res.json({
      resume_id: r.id,
      analysis,
    });
  } catch (e) {
    console.error(e);
    if (e.code === "UNSUPPORTED_RESUME_FORMAT") {
      return res.status(400).json({ error: e.message });
    }
    if (e.code === "RESUME_TEXT_TOO_SHORT") {
      return res.status(400).json({ error: e.message });
    }
    if (e.code === "AI_NOT_CONFIGURED") {
      return res.status(503).json({ error: e.message });
    }
    res.status(500).json({ error: "ATS analysis failed" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `DELETE FROM resumes WHERE id = $1 AND user_id = $2 RETURNING stored_path`,
      [req.params.id, req.user.sub]
    );
    if (!rows.length) return res.status(404).json({ error: "Resume not found" });
    const p = path.join(UPLOAD_ROOT, rows[0].stored_path);
    fs.unlink(p, () => {});
    res.status(204).send();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to delete resume" });
  }
});

export default router;
