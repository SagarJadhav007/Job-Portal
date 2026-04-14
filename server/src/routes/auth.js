import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../db/pool.js";
import { signToken, authRequired } from "../middleware/auth.js";
import {
  attachOnboarding,
  getOnboardingForUser,
} from "../services/onboarding.js";

const router = Router();

router.post("/signup", async (req, res) => {
  const { email, password, role } = req.body || {};
  if (!email || !password || !role) {
    return res.status(400).json({ error: "email, password, and role are required" });
  }
  if (!["recruiter", "candidate"].includes(role)) {
    return res.status(400).json({ error: "role must be recruiter or candidate" });
  }
  const normalized = String(email).trim().toLowerCase();
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING id, email, role, created_at`,
      [normalized, hash, role]
    );
    const user = rows[0];
    if (role === "candidate") {
      await pool.query(
        `INSERT INTO candidate_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`,
        [user.id]
      );
    }
    const onboarding = await getOnboardingForUser(user.id, user.role);
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.status(201).json({ user: attachOnboarding(user, onboarding), token });
  } catch (e) {
    if (e.code === "23505") {
      return res.status(409).json({ error: "Email already registered" });
    }
    console.error(e);
    res.status(500).json({ error: "Signup failed" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "email and password required" });
  }
  const normalized = String(email).trim().toLowerCase();
  try {
    const { rows } = await pool.query(
      `SELECT id, email, password_hash, role FROM users WHERE email = $1`,
      [normalized]
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    const onboarding = await getOnboardingForUser(user.id, user.role);
    res.json({
      user: attachOnboarding(
        { id: user.id, email: user.email, role: user.role },
        onboarding
      ),
      token,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/me", authRequired, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, email, role, created_at FROM users WHERE id = $1`,
      [req.user.sub]
    );
    const user = rows[0];
    if (!user) return res.status(404).json({ error: "User not found" });
    const onboarding = await getOnboardingForUser(user.id, user.role);
    res.json({ user: attachOnboarding(user, onboarding) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load user" });
  }
});

export default router;
