import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import client from "../../api/client";
import { useAuth } from "../../context/AuthContext.jsx";
import { needsOnboarding } from "../../lib/authRedirect.js";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { Progress } from "@/components/ui/progress.jsx";

export default function CandidateOnboarding() {
  const { user, refreshUser } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [full_name, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [location, setLocation] = useState("");
  const [file, setFile] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (user && !needsOnboarding(user)) {
      nav("/c", { replace: true });
    }
  }, [user, nav]);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await client.get("/profile");
        const p = data.profile;
        setFullName(p.full_name || "");
        setHeadline(p.headline || "");
        setPhone(p.phone || "");
        setBio(p.bio || "");
        setSkills(p.skills || "");
        setLocation(p.location || "");
        if (String(p.full_name || "").trim()) setStep(2);
      } catch {
        setError("Could not load profile");
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const progressPct = step === 1 ? 42 : 84;

  async function onSaveProfile(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await client.put("/profile", {
        full_name,
        headline,
        phone,
        bio,
        skills,
        location,
      });
      await refreshUser();
      setStep(2);
    } catch (e) {
      setError(e.response?.data?.error || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function onUpload(e) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await client.post("/resumes", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const rid = data.resume?.id;
      if (rid) {
        try {
          await client.post(`/resumes/${rid}/analyze`);
        } catch {
          /* resume saved; AI optional */
        }
      }
      setFile(null);
      e.target.reset();
      await refreshUser();
      nav("/c", { replace: true });
    } catch (e) {
      setError(e.response?.data?.error || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  if (!loaded) {
    return (
      <p className="text-sm text-muted-foreground">Loading your setup…</p>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 animate-fade-in">
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-primary">
          Welcome
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Let&apos;s finish your candidate profile
        </h1>
        <p className="text-sm text-muted-foreground">
          Recruiters see this when you apply. It only takes a minute.
        </p>
        <Progress value={progressPct} className="mt-4" />
        <p className="text-xs text-muted-foreground">
          Step {step} of 2 —{" "}
          {step === 1 ? "Basics & skills" : "Upload a resume"}
        </p>
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {step === 1 && (
        <Card className="border-border/80 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>About you</CardTitle>
            <CardDescription>
              Signed in as {user?.email}. Add your name and a few details.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onSaveProfile}>
              <div className="space-y-2">
                <Label htmlFor="full_name">Full name</Label>
                <Input
                  id="full_name"
                  value={full_name}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="headline">Headline (optional)</Label>
                <Input
                  id="headline"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Software engineer · Open to remote"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="skills">Skills</Label>
                <Textarea
                  id="skills"
                  rows={2}
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. React, Node.js, PostgreSQL"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Saving…" : "Continue to resume"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card className="border-border/80 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Resume</CardTitle>
            <CardDescription>
              PDF or .docx, max 5MB. We run AI analysis when the server has
              OPENROUTER_API_KEY (or OpenAI) to pre-fill your profile. You can
              edit everything later.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form className="space-y-4" onSubmit={onUpload}>
              <div className="space-y-2">
                <Label htmlFor="file">File</Label>
                <Input
                  id="file"
                  type="file"
                  className="cursor-pointer"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={!file || uploading}
              >
                {uploading ? "Uploading & analyzing…" : "Upload & go to dashboard"}
              </Button>
            </form>
            <Button variant="ghost" className="w-full" asChild>
              <Link to="/c/profile">Open full profile editor instead</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
