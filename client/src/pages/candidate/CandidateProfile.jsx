import { useEffect, useMemo, useState } from "react";
import client from "../../api/client";
import { useAuth } from "../../context/AuthContext.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";
import { cn } from "@/lib/utils";

function initials(name) {
  const p = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!p.length) return "?";
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function skillPills(skills) {
  return String(skills || "")
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function CandidateProfile() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [full_name, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [location, setLocation] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [aiNotice, setAiNotice] = useState("");

  async function loadProfile() {
    const { data } = await client.get("/profile");
    setProfile(data.profile);
    setFullName(data.profile.full_name || "");
    setHeadline(data.profile.headline || "");
    setPhone(data.profile.phone || "");
    setBio(data.profile.bio || "");
    setSkills(data.profile.skills || "");
    setLocation(data.profile.location || "");
  }

  async function loadResumes() {
    const { data } = await client.get("/resumes");
    setResumes(data.resumes || []);
  }

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        await loadProfile();
        await loadResumes();
      } catch (e) {
        setError(e.response?.data?.error || "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const pills = useMemo(() => skillPills(profile?.skills), [profile?.skills]);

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
      await loadProfile();
      await refreshUser();
      setEditOpen(false);
    } catch (e) {
      setError(e.response?.data?.error || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function runResumeAnalyze(resumeId) {
    setError("");
    setAiNotice("");
    setAnalyzingId(resumeId);
    try {
      const { data } = await client.post(`/resumes/${resumeId}/analyze`);
      await loadProfile();
      await loadResumes();
      await refreshUser();
      setAiNotice(data.ai?.message || "");
    } catch (e) {
      setError(e.response?.data?.error || "AI analysis failed");
    } finally {
      setAnalyzingId(null);
    }
  }

  async function onUpload(e) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setAiNotice("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await client.post("/resumes", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const rid = data.resume?.id;
      setFile(null);
      e.target.reset();
      await loadResumes();
      if (rid) {
        await runResumeAnalyze(rid);
      } else {
        await refreshUser();
      }
    } catch (e) {
      setError(e.response?.data?.error || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function removeResume(id) {
    if (!confirm("Delete this resume?")) return;
    try {
      await client.delete(`/resumes/${id}`);
      await loadResumes();
      await refreshUser();
    } catch (e) {
      setError(e.response?.data?.error || "Delete failed");
    }
  }

  if (loading) {
    return (
      <PageShell title="Profile">
        <LoadingLine message="Loading profile…" />
      </PageShell>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12 animate-fade-in">
      {error && (
        <p
          className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}
      {aiNotice && (
        <p
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200"
          role="status"
        >
          {aiNotice}
        </p>
      )}

      {/* Cover + identity (LinkedIn-style) */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div
          className="h-36 bg-gradient-to-br from-teal-600/40 via-primary/30 to-violet-600/35 sm:h-44"
          aria-hidden
        />
        <div className="relative px-4 pb-6 sm:px-8">
          <div className="-mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
              <div
                className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-4 border-card bg-secondary text-2xl font-bold text-foreground shadow-md sm:h-32 sm:w-32 sm:text-3xl"
                aria-hidden
              >
                {initials(profile?.full_name)}
              </div>
              <div className="space-y-1 pb-1">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {profile?.full_name?.trim() || "Your name"}
                </h1>
                <p className="text-base text-muted-foreground sm:text-lg">
                  {profile?.headline?.trim() || "Add a headline — e.g. Full-stack engineer · Open to roles"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {[profile?.location, profile?.phone].filter(Boolean).join(" · ") ||
                    "Location and phone appear here"}
                </p>
                <p className="text-xs text-muted-foreground/80">{profile?.email}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="shrink-0 self-start sm:self-auto"
              onClick={() => {
                setEditOpen((v) => !v);
                setError("");
              }}
            >
              {editOpen ? "Close editor" : "Edit profile"}
            </Button>
          </div>
        </div>
      </div>

      {editOpen && (
        <Card className="border-border/80">
          <CardHeader>
            <CardTitle>Edit profile</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onSaveProfile}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="full_name">Full name</Label>
                  <Input
                    id="full_name"
                    value={full_name}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="headline">Headline</Label>
                  <Input
                    id="headline"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Role or tagline visible to recruiters"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City, region, or Remote"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="skills">Skills</Label>
                  <Textarea
                    id="skills"
                    rows={2}
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="Separate with commas: React, PostgreSQL, Leadership"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="bio">About</Label>
                  <Textarea
                    id="bio"
                    rows={5}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Summary of your experience, goals, and what you're looking for."
                  />
                </div>
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border/80">
            <CardHeader>
              <CardTitle className="text-lg">About</CardTitle>
            </CardHeader>
            <CardContent>
              {profile?.bio?.trim() ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                  {profile.bio}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Tell recruiters who you are. Open the editor to add your story.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/80">
            <CardHeader>
              <CardTitle className="text-lg">Skills</CardTitle>
            </CardHeader>
            <CardContent>
              {pills.length ? (
                <div className="flex flex-wrap gap-2">
                  {pills.map((s) => (
                    <span
                      key={s}
                      className={cn(
                        "rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium text-foreground"
                      )}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Add skills in your profile — they show up as tags here.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-teal-500/20 bg-card/80">
            <CardHeader>
              <CardTitle className="text-lg">Resumes</CardTitle>
              <p className="text-xs text-muted-foreground">
                PDF or .docx, max 5MB. After upload we extract text and, when{" "}
                <code className="text-[0.7rem]">OPENROUTER_API_KEY</code> (or OpenAI) is set on
                the server, auto-fill your profile. Use &quot;Analyze&quot; to re-run on any
                file.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <form className="space-y-3" onSubmit={onUpload}>
                <div className="space-y-2">
                  <Label htmlFor="file">Upload file</Label>
                  <Input
                    id="file"
                    type="file"
                    className="cursor-pointer"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={!file || uploading || analyzingId}>
                  {uploading || analyzingId
                    ? "Uploading & analyzing…"
                    : "Upload & analyze resume"}
                </Button>
              </form>
              {!resumes.length ? (
                <p className="text-sm text-muted-foreground">No resumes yet.</p>
              ) : (
                <ul className="space-y-2">
                  {resumes.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-col gap-2 rounded-lg border border-border/60 bg-background/50 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="truncate text-foreground">{r.original_name}</span>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                        <span className="text-xs text-muted-foreground">
                          {new Date(r.created_at).toLocaleDateString()}
                        </span>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={!!analyzingId}
                          onClick={() => runResumeAnalyze(r.id)}
                        >
                          {analyzingId === r.id ? "Analyzing…" : "Analyze"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removeResume(r.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
