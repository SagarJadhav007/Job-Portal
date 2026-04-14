import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import client from "../../api/client";
import { Button } from "@/components/ui/button.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { Label } from "@/components/ui/label.jsx";
import { SelectNative } from "@/components/ui/select-native.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import { LoadingLine, PageShell } from "@/components/PageShell.jsx";

export default function JobDetailPage() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [jobRes, resRes, appRes] = await Promise.all([
          client.get(`/jobs/public/${id}`),
          client.get("/resumes"),
          client.get("/applications/mine").catch(() => ({ data: { applications: [] } })),
        ]);
        setJob(jobRes.data.job);
        const list = resRes.data.resumes || [];
        setResumes(list);
        setResumeId((prev) => prev || (list[0]?.id ?? ""));
        const already = (appRes.data.applications || []).some((a) => a.job_id === id);
        setApplied(already);
      } catch (e) {
        setError(e.response?.data?.error || "Failed to load job");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function onApply(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await client.post("/applications", {
        job_id: id,
        resume_id: resumeId || null,
        cover_letter: coverLetter,
      });
      setApplied(true);
    } catch (e) {
      setError(e.response?.data?.error || "Could not apply");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <PageShell title="Job" backTo="/c/jobs" backLabel="All jobs">
        <LoadingLine />
      </PageShell>
    );
  }

  if (!job) {
    return (
      <PageShell title="Job not found" backTo="/c/jobs" backLabel="All jobs">
        <p className="text-sm text-destructive">{error || "This listing is unavailable."}</p>
        <p className="text-sm text-muted-foreground">
          It may have been filled, closed, or removed.
        </p>
      </PageShell>
    );
  }

  return (
    <PageShell backTo="/c/jobs" backLabel="All jobs">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <Badge variant="secondary" className="mb-3 capitalize">
              {String(job.employment_type || "").replace(/_/g, " ")}
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">{job.title}</h1>
            <p className="mt-2 text-muted-foreground">
              {job.org_name} · {job.location || "Location TBD"}
            </p>
            {(job.salary_min != null || job.salary_max != null) && (
              <p className="mt-1 text-sm text-muted-foreground">
                Compensation:{" "}
                {job.salary_min != null && job.salary_max != null
                  ? `${job.salary_min} – ${job.salary_max}`
                  : job.salary_min ?? job.salary_max}
              </p>
            )}
          </div>

          <Card className="border-border/80">
            <CardHeader>
              <CardTitle className="text-lg">About the company</CardTitle>
            </CardHeader>
            <CardContent>
              {job.org_description ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {job.org_description}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">No company description provided.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/80">
            <CardHeader>
              <CardTitle className="text-lg">Role description</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {job.description || "No description provided."}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-6 border-teal-500/25 bg-card/90">
            <CardHeader>
              <CardTitle className="text-lg">Apply</CardTitle>
              <CardDescription>
                {applied
                  ? "You’ve already submitted an application for this role."
                  : "Choose a resume and optional cover letter."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {applied ? (
                <Button variant="secondary" className="w-full" asChild>
                  <Link to="/c/applications" className="no-underline hover:no-underline">
                    View my applications
                  </Link>
                </Button>
              ) : (
                <form className="space-y-4" onSubmit={onApply}>
                  {error && (
                    <p className="text-sm text-destructive" role="alert">
                      {error}
                    </p>
                  )}
                  {!resumes.length ? (
                    <p className="text-sm text-muted-foreground">
                      Upload a resume on your{" "}
                      <Link to="/c/profile" className="text-primary underline">
                        profile
                      </Link>{" "}
                      before applying.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="resume">Resume</Label>
                      <SelectNative
                        id="resume"
                        value={resumeId}
                        onChange={(e) => setResumeId(e.target.value)}
                      >
                        {resumes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.original_name}
                          </option>
                        ))}
                      </SelectNative>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="cl">Cover letter (optional)</Label>
                    <Textarea
                      id="cl"
                      rows={5}
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Why you’re a fit, availability, links…"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={!resumes.length || submitting}
                  >
                    {submitting ? "Submitting…" : "Submit application"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
