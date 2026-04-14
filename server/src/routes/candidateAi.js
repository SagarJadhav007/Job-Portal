import { Router } from "express";
import { pool } from "../db/pool.js";
import { OPEN_JOBS_VISIBLE_TO_CANDIDATES_CLAUSE } from "../db/openJobsClause.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { isAiConfigured } from "../services/aiChat.js";
import { buildCandidateSummaryForMatching } from "../services/candidateMatchContext.js";
import { matchJobsWithAi } from "../services/jobMatchAi.js";

const router = Router();
router.use(authRequired, requireRole("candidate"));

function attachEmptyMatchFields(jobs) {
  return jobs.map((j) => ({
    ...j,
    match_score: null,
    match_reason: null,
  }));
}

router.get("/match-jobs", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT j.*, o.name AS org_name
       FROM jobs j
       JOIN organizations o ON o.id = j.org_id
       WHERE ${OPEN_JOBS_VISIBLE_TO_CANDIDATES_CLAUSE}
       ORDER BY j.created_at DESC
       LIMIT 45`
    );

    if (!isAiConfigured()) {
      return res.json({
        jobs: attachEmptyMatchFields(rows),
        ai_matching: false,
        ai_message:
          "Set OPENROUTER_API_KEY (or OPENAI_API_KEY) on the server to enable AI job matching from your resume and profile.",
      });
    }

    const summary = await buildCandidateSummaryForMatching(req.user.sub);
    if (summary.trim().length < 40) {
      return res.json({
        jobs: attachEmptyMatchFields(rows),
        ai_matching: true,
        ai_message:
          "Add more profile details or upload a resume (and run Analyze) so we can score job fit.",
      });
    }

    const scoreMap = await matchJobsWithAi(summary, rows);
    const enriched = rows.map((j) => {
      const m = scoreMap.get(String(j.id));
      return {
        ...j,
        match_score: m?.score ?? null,
        match_reason: m?.reason ?? null,
      };
    });

    enriched.sort((a, b) => {
      const sa = a.match_score;
      const sb = b.match_score;
      if (sa == null && sb == null) return 0;
      if (sa == null) return 1;
      if (sb == null) return -1;
      return sb - sa;
    });

    res.json({
      jobs: enriched,
      ai_matching: true,
    });
  } catch (e) {
    console.error(e);
    if (e.code === "AI_NOT_CONFIGURED") {
      return res.status(503).json({ error: e.message });
    }
    try {
      const { rows } = await pool.query(
        `SELECT j.*, o.name AS org_name
         FROM jobs j
         JOIN organizations o ON o.id = j.org_id
         WHERE ${OPEN_JOBS_VISIBLE_TO_CANDIDATES_CLAUSE}
         ORDER BY j.created_at DESC
         LIMIT 45`
      );
      return res.json({
        jobs: attachEmptyMatchFields(rows),
        ai_matching: false,
        ai_message: "AI matching failed; showing jobs without scores.",
      });
    } catch (e2) {
      console.error(e2);
      res.status(500).json({ error: "Failed to load jobs" });
    }
  }
});

export default router;
