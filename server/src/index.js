import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.js";
import orgRoutes from "./routes/organizations.js";
import { jobsPublicRouter, jobsRecruiterRouter } from "./routes/jobs.js";
import {
  applicationsCandidateRouter,
  applicationsRecruiterRouter,
} from "./routes/applications.js";
import profileRoutes from "./routes/profile.js";
import resumeRoutes from "./routes/resumes.js";
import resumeDownloadRoutes from "./routes/resumeDownload.js";
import candidateAiRoutes from "./routes/candidateAi.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  })
);
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/orgs", orgRoutes);
app.use("/api/jobs/public", jobsPublicRouter);
app.use("/api/jobs", jobsRecruiterRouter);
app.use("/api/applications", applicationsCandidateRouter);
app.use("/api/recruiter/applications", applicationsRecruiterRouter);
app.use("/api/profile", profileRoutes);
app.use("/api/resumes/download", resumeDownloadRoutes);
app.use("/api/resumes", resumeRoutes);
app.use("/api/candidate", candidateAiRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
